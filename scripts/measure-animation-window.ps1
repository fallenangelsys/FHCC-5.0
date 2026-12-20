#requires -Version 5.1
<#
.SYNOPSIS
  Liest CPU, Arbeitsspeicher und GPU des Prozessbaums eines eigenen
  FHCC-5.0-Release-Fensters über ein Messfenster aus (nur lesende Abfragen).

.DESCRIPTION
  Erfasst den angegebenen Prozess und alle Nachfahren (Tauri-UI und
  WebView2-Prozesse). CPU wird als Prozent eines logischen Kerns ausgegeben.
  GPU-Speicher und GPU-Auslastung werden parallel über einen kontinuierlichen
  Get-Counter-Lauf (1-s-Proben) für die PIDs des Baums summiert. Keine
  Systemänderung, keine Eingabe in fremde Fenster.
#>
param(
  [Parameter(Mandatory = $true)][int]$RootPid,
  [int]$DurationMs = 60000,
  [int]$IntervalMs = 1000,
  [switch]$NoGpu
)

$ErrorActionPreference = 'Stop'

function Get-ProcessTree {
  param([int]$Root)
  $all = @(Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Select-Object ProcessId, ParentProcessId, Name, WorkingSetSize, PrivatePageCount, UserModeTime, KernelModeTime)
  $ids = @{}
  $ids[$Root] = $true
  $changed = $true
  while ($changed) {
    $changed = $false
    foreach ($p in $all) {
      $ppid = [int]$p.ParentProcessId
      $procId = [int]$p.ProcessId
      if ($ids.ContainsKey($ppid) -and -not $ids.ContainsKey($procId)) {
        $ids[$procId] = $true
        $changed = $true
      }
    }
  }
  return @($all | Where-Object { $ids.ContainsKey([int]$_.ProcessId) })
}

$logicalProcessors = [int][Environment]::ProcessorCount
if ($logicalProcessors -lt 1) { $logicalProcessors = 1 }
$sw = [System.Diagnostics.Stopwatch]::StartNew()
$samples = New-Object System.Collections.ArrayList
$processNames = @()
$processCount = 0

$prevTree = Get-ProcessTree -Root $RootPid
if ($prevTree.Count -eq 0) {
  [ordered]@{ error = 'Prozess nicht gefunden'; rootPid = $RootPid } | ConvertTo-Json -Compress
  exit 0
}
$treePids = @($prevTree | ForEach-Object { [int]$_.ProcessId })

# GPU parallel als eigener Hintergrundjob: kontinuierliche 1-s-Proben über
# Get-Counter, damit die CPU-/RAM-Proben des Hauptfensters nicht ausgebremst werden.
$gpuJob = $null
$gpuMode = 'not_measured'
if (-not $NoGpu) {
  $gpuMode = 'pending'
  $gpuArg = @{
    pids = [int[]]$treePids
    samples = [math]::Max(1, [int][math]::Ceiling($DurationMs / [double]$IntervalMs))
    intervalSec = [math]::Max(1, [int][math]::Round($IntervalMs / 1000.0))
  }
  $gpuJob = Start-Job -ArgumentList $gpuArg -ScriptBlock {
    param($cfg)
    try {
      $readings = Get-Counter -Counter @('\GPU Process Memory(*)\Dedicated Usage', '\GPU Engine(*)\Utilization Percentage') -SampleInterval $cfg.intervalSec -MaxSamples $cfg.samples -ErrorAction Stop
      $out = @()
      foreach ($reading in $readings) {
        $mem = 0.0; $eng = 0.0; $foundM = $false; $foundE = $false
        foreach ($s in $reading.CounterSamples) {
          if ($s.Path -like '*GPU Process Memory*') {
            if ($s.InstanceName -match '^pid_(\d+)_' -and ($cfg.pids -contains [int]$Matches[1])) { $mem += [double]$s.CookedValue; $foundM = $true }
          } elseif ($s.Path -like '*GPU Engine*') {
            if ($s.InstanceName -match '^pid_(\d+)_' -and ($cfg.pids -contains [int]$Matches[1])) { $eng += [double]$s.CookedValue; $foundE = $true }
          }
        }
        $ded = $null; $util = $null
        if ($foundM) { $ded = [math]::Round($mem / 1MB, 2) }
        if ($foundE) { $util = [math]::Round($eng, 2) }
        $out += [ordered]@{
          timestamp = $reading.Timestamp.ToString('o')
          dedicatedMB = $ded
          utilizationPercent = $util
          found = ($foundM -or $foundE)
        }
      }
      if ($out.Count -eq 0) { return [ordered]@{ error = 'keine GPU-Proben'; samples = @() } }
      return [ordered]@{ error = $null; samples = $out }
    } catch {
      return [ordered]@{ error = $_.Exception.Message; samples = @() }
    }
  }
}

$prevCpu = @{}
foreach ($p in $prevTree) { $prevCpu[[int]$p.ProcessId] = [double]$p.UserModeTime + [double]$p.KernelModeTime }
$prevTime = $sw.Elapsed.TotalSeconds

while ($sw.ElapsedMilliseconds -lt $DurationMs) {
  Start-Sleep -Milliseconds $IntervalMs
  $tree = Get-ProcessTree -Root $RootPid
  if ($tree.Count -eq 0) { break }
  $now = $sw.Elapsed.TotalSeconds
  $dt = $now - $prevTime
  if ($dt -le 0) { $dt = 0.001 }
  $ws = 0.0; $priv = 0.0; $cpuDelta = 0.0
  foreach ($p in $tree) {
    $procId = [int]$p.ProcessId
    $ws += [double]$p.WorkingSetSize
    $priv += [double]$p.PrivatePageCount
    $t = [double]$p.UserModeTime + [double]$p.KernelModeTime
    if ($prevCpu.ContainsKey($procId)) { $cpuDelta += [math]::Max(0.0, ($t - $prevCpu[$procId])) }
  }
  $cpuPercent = [math]::Round(($cpuDelta / 10000000.0) / $dt * 100.0, 3)
  $prevCpu = @{}
  foreach ($p in $tree) { $prevCpu[[int]$p.ProcessId] = [double]$p.UserModeTime + [double]$p.KernelModeTime }
  $prevTime = $now
  $processNames = @($tree | ForEach-Object { $_.Name } | Sort-Object -Unique)
  $processCount = @($tree).Count
  [void]$samples.Add([ordered]@{
    tMs = [int]$sw.ElapsedMilliseconds
    processes = $processCount
    workingSetMB = [math]::Round($ws / 1MB, 2)
    privateMB = [math]::Round($priv / 1MB, 2)
    cpuPercentOneCore = $cpuPercent
    cpuPercentTotal = [math]::Round($cpuPercent / $logicalProcessors, 3)
  })
}

$gpuSeries = @()
$gpuNote = ''
if ($gpuJob) {
  try {
    [void](Wait-Job -Job $gpuJob -Timeout 20)
    $gpuResult = Receive-Job -Job $gpuJob -ErrorAction SilentlyContinue
    Remove-Job -Job $gpuJob -Force -ErrorAction SilentlyContinue
    if ($gpuResult -is [array]) { $gpuResult = $gpuResult[0] }
    if ($gpuResult -and $gpuResult.error) {
      $gpuNote = [string]$gpuResult.error
      $gpuMode = 'measurement_failed'
    } elseif ($gpuResult -and $gpuResult.samples) {
      $gpuSeries = @($gpuResult.samples)
      $foundAny = @($gpuSeries | Where-Object { $_.found }).Count -gt 0
      if ($foundAny) { $gpuMode = 'available' } else { $gpuMode = 'measurement_failed'; $gpuNote = 'GPU-Zähler gelesen, aber keine passende PID-Instanz gefunden.' }
    } else {
      $gpuMode = 'measurement_failed'
      $gpuNote = 'keine GPU-Proben'
    }
  } catch {
    $gpuMode = 'measurement_failed'
    $gpuNote = $_.Exception.Message
  }
}

[ordered]@{
  rootPid = $RootPid
  elapsedMs = [int]$sw.ElapsedMilliseconds
  samples = $samples.Count
  processCount = $processCount
  processNames = $processNames
  logicalProcessors = $logicalProcessors
  intervalMs = $IntervalMs
  durationMs = $DurationMs
  gpuStatus = $gpuMode
  gpuNote = $gpuNote
  gpuSeries = $gpuSeries
  series = $samples
} | ConvertTo-Json -Depth 6 -Compress

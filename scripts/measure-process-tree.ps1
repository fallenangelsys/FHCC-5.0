#requires -Version 5.1
<#
.SYNOPSIS
  Misst den gesamten Prozessbaum eines Prototyp-Prozesses (Working Set, Private
  Bytes, CPU-Zeit, optional GPU-Speicher und GPU-Auslastung) über ein Zeitfenster.

.DESCRIPTION
  Nur lesende Messung über CIM/Win32_Process und Windows-Leistungsindikatoren.
  Es werden ausschließlich der angegebene Prozess und seine Nachfahren erfasst.
  CPU wird als Prozent eines logischen Kerns ausgegeben (100 = ein Kern voll)
  und zusaetzlich als normierte Auslastung der gesamten CPU-Kapazitaet
  (cpuPercentTotal = cpuPercentOneCore / Anzahl logischer Prozessoren).
  Die GPU-Auslastung ist die Summe der Engine-Auslastungen aller Prozesse des
  Baums (kann ueber 100 % liegen, wenn mehrere Engines arbeiten).
  GPU-Status: not_measured (nicht angefordert), not_measurable (Indikatoren
  technisch nicht verfuegbar), measurement_failed (Abfrage ohne verwertbares
  Ergebnis) oder available (Wert vorhanden). Fehlende Werte bleiben null.
#>
param(
  [Parameter(Mandatory = $true)][int]$RootPid,
  [int]$DurationMs = 6000,
  [int]$IntervalMs = 800,
  [switch]$IncludeGpu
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

function Get-GpuSample {
  param([int[]]$Pids)
  $result = [ordered]@{ dedicatedBytes = $null; utilizationPercent = $null; status = 'measurement_failed'; note = '' }
  $memOk = $false; $engOk = $false; $foundAny = $false
  $memErr = ''; $engErr = ''
  try {
    $mem = (Get-Counter '\GPU Process Memory(*)\Dedicated Usage' -ErrorAction Stop).CounterSamples
    $sum = 0.0
    $found = $false
    foreach ($s in $mem) {
      if ($s.InstanceName -match '^pid_(\d+)_') {
        $procId = [int]$Matches[1]
        if ($Pids -contains $procId) { $sum += [double]$s.CookedValue; $found = $true; $foundAny = $true }
      }
    }
    if ($found) { $result.dedicatedBytes = [math]::Round($sum, 0) }
    $memOk = $true
  } catch {
    $memErr = $_.Exception.Message
  }
  try {
    $eng = (Get-Counter '\GPU Engine(*)\Utilization Percentage' -ErrorAction Stop).CounterSamples
    $sum = 0.0
    $found = $false
    foreach ($s in $eng) {
      if ($s.InstanceName -match '^pid_(\d+)_') {
        $procId = [int]$Matches[1]
        if ($Pids -contains $procId) { $sum += [double]$s.CookedValue; $found = $true; $foundAny = $true }
      }
    }
    if ($found) { $result.utilizationPercent = [math]::Round($sum, 2) }
    $engOk = $true
  } catch {
    $engErr = $_.Exception.Message
  }
  if ($memOk -or $engOk) {
    if ($foundAny) {
      $result.status = 'available'
      $result.note = 'Summe ueber alle Engines/Prozesse des Baums; ein Sample am Ende des Fensters.'
      if (-not $memOk) { $result.note += ' GPU-Speicherindikator nicht verfuegbar: ' + $memErr }
      if (-not $engOk) { $result.note += ' GPU-Auslastungsindikator nicht verfuegbar: ' + $engErr }
    } else {
      $result.status = 'measurement_failed'
      $result.note = 'GPU-Indikatoren abgefragt, aber keine passende Instanz fuer den Prozessbaum gefunden (kein Wert vorhanden).'
    }
  } else {
    $result.status = 'not_measurable'
    $result.note = 'GPU-Indikatoren technisch nicht verfuegbar: Speicher: ' + $memErr + ' Auslastung: ' + $engErr
  }
  return $result
}

$logicalProcessors = [int][Environment]::ProcessorCount
if ($logicalProcessors -lt 1) { $logicalProcessors = 1 }
$sw = [System.Diagnostics.Stopwatch]::StartNew()
$samples = New-Object System.Collections.ArrayList
$processNames = @()
$processCount = 0
$gpu = [ordered]@{ dedicatedBytes = $null; utilizationPercent = $null; status = 'not_measured'; note = 'nicht angefordert' }

$prevTree = Get-ProcessTree -Root $RootPid
if ($prevTree.Count -eq 0) {
  [ordered]@{ error = 'Prozess nicht gefunden'; rootPid = $RootPid } | ConvertTo-Json -Compress
  exit 0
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
  $ws = 0.0; $priv = 0.0; $cpuDelta = 0.0; $cpuSeen = $false
  foreach ($p in $tree) {
    $procId = [int]$p.ProcessId
    $ws += [double]$p.WorkingSetSize
    $priv += [double]$p.PrivatePageCount
    $t = [double]$p.UserModeTime + [double]$p.KernelModeTime
    if ($prevCpu.ContainsKey($procId)) {
      $cpuDelta += [math]::Max(0.0, ($t - $prevCpu[$procId]))
    }
    $cpuSeen = $true
  }
  $cpuPercent = 0.0
  if ($cpuSeen) { $cpuPercent = [math]::Round(($cpuDelta / 10000000.0) / $dt * 100.0, 3) }
  $prevCpu = @{}
  foreach ($p in $tree) { $prevCpu[[int]$p.ProcessId] = [double]$p.UserModeTime + [double]$p.KernelModeTime }
  $prevTime = $now
  $processNames = @($tree | ForEach-Object { $_.Name } | Sort-Object -Unique)
  $treeCount = @($tree).Count
  $processCount = $treeCount
  [void]$samples.Add([ordered]@{
    tMs = [int]$sw.ElapsedMilliseconds
    processes = $treeCount
    workingSetMB = [math]::Round($ws / 1MB, 2)
    privateMB = [math]::Round($priv / 1MB, 2)
    cpuPercentOneCore = $cpuPercent
    cpuPercentTotal = [math]::Round($cpuPercent / $logicalProcessors, 3)
  })
}

if ($IncludeGpu) {
  $tree = Get-ProcessTree -Root $RootPid
  $pids = @($tree | ForEach-Object { [int]$_.ProcessId })
  if ($pids.Count -gt 0) { $gpu = Get-GpuSample -Pids $pids }
}

$wsList = @($samples | ForEach-Object { $_.workingSetMB })
$privList = @($samples | ForEach-Object { $_.privateMB })
$cpuList = @($samples | ForEach-Object { $_.cpuPercentOneCore })
$cpuTotalList = @($samples | ForEach-Object { $_.cpuPercentTotal })

function Get-Stat {
  param($List, [string]$Kind)
  if ($List.Count -eq 0) { return $null }
  switch ($Kind) {
    'avg' { return [math]::Round((($List | Measure-Object -Average).Average), 2) }
    'max' { return [math]::Round((($List | Measure-Object -Maximum).Maximum), 2) }
    'min' { return [math]::Round((($List | Measure-Object -Minimum).Minimum), 2) }
    'last' { return [math]::Round($List[$List.Count - 1], 2) }
  }
}

$out = [ordered]@{
  rootPid = $RootPid
  elapsedMs = [int]$sw.ElapsedMilliseconds
  samples = $samples.Count
  processCount = $processCount
  processNames = $processNames
  logicalProcessors = $logicalProcessors
  workingSetMB = [ordered]@{ avg = (Get-Stat $wsList 'avg'); max = (Get-Stat $wsList 'max'); min = (Get-Stat $wsList 'min'); last = (Get-Stat $wsList 'last') }
  privateMB = [ordered]@{ avg = (Get-Stat $privList 'avg'); max = (Get-Stat $privList 'max') }
  cpuPercentOneCore = [ordered]@{ avg = (Get-Stat $cpuList 'avg'); max = (Get-Stat $cpuList 'max') }
  cpuPercentTotal = [ordered]@{ avg = (Get-Stat $cpuTotalList 'avg'); max = (Get-Stat $cpuTotalList 'max') }
  gpuStatus = $gpu.status
  gpuDedicatedMB = if ($gpu.dedicatedBytes -ne $null) { [math]::Round($gpu.dedicatedBytes / 1MB, 2) } else { $null }
  gpuUtilizationPercent = $gpu.utilizationPercent
  gpuNote = $gpu.note
  series = $samples
}
$out | ConvertTo-Json -Depth 6 -Compress

#requires -Version 5.1
<#
.SYNOPSIS
  Erfasst Prozess- und Ressourcenproben ausschließlich für die eigenen
  Phase-03-Testprozesse (UI-Baum ab RootPid sowie separate Test-Engine-PID).
  Liefert JSON auf stdout; keine Systemänderung, keine fremden Prozesse.
#>
param(
  [Parameter(Mandatory = $true)][int]$RootPid,
  [int]$EnginePid = 0,
  [int]$Count = 1,
  [int]$IntervalMs = 1000,
  [int]$WarmupMs = 0
)

$ErrorActionPreference = 'Stop'
$logical = [Environment]::ProcessorCount
if ($WarmupMs -gt 0) { Start-Sleep -Milliseconds $WarmupMs }

function Get-DescendantIds([int]$root, $procs) {
  $set = New-Object 'System.Collections.Generic.HashSet[int]'
  [void]$set.Add($root)
  $changed = $true
  while ($changed) {
    $changed = $false
    foreach ($p in $procs) {
      if ($set.Contains([int]$p.ParentProcessId) -and -not $set.Contains([int]$p.ProcessId)) {
        [void]$set.Add([int]$p.ProcessId); $changed = $true
      }
    }
  }
  return ,$set
}

$samples = @()
for ($i = 0; $i -lt $Count; $i++) {
  if ($i -gt 0) { Start-Sleep -Milliseconds $IntervalMs }
  $ts = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
  $procs = @(Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Select-Object ProcessId, ParentProcessId, Name)
  $tree = Get-DescendantIds $RootPid $procs
  $rows = @()
  $ids = New-Object 'System.Collections.Generic.List[int]'
  foreach ($member in $tree) { [void]$ids.Add([int]$member) }
  if ($EnginePid -gt 0 -and -not $tree.Contains([int]$EnginePid)) { [void]$ids.Add([int]$EnginePid) }
  foreach ($id in $ids) {
    $gp = Get-Process -Id $id -ErrorAction SilentlyContinue
    if ($null -eq $gp) { continue }
    $role = 'other'
    if ($id -eq $RootPid) { $role = 'ui' }
    elseif ($id -eq $EnginePid) { $role = 'engine' }
    elseif ($gp.ProcessName -eq 'msedgewebview2') { $role = 'webview' }
    $ws = 0; $priv = 0; $cpu = 0.0
    try { $ws = [int64]$gp.WorkingSet64 } catch {}
    try { $priv = [int64]$gp.PrivateMemorySize64 } catch {}
    try { $cpu = [double]$gp.CPU } catch {}
    $rows += [ordered]@{
      pid = $id
      name = $gp.ProcessName
      role = $role
      workingSetMB = [math]::Round($ws / 1MB, 2)
      privateMB = [math]::Round($priv / 1MB, 2)
      cpuSeconds = [math]::Round($cpu, 3)
    }
  }
  $samples += [ordered]@{ ts = $ts; processes = $rows }
}
[ordered]@{ ok = $true; logicalProcessors = $logical; rootPid = $RootPid; enginePid = $EnginePid; intervalMs = $IntervalMs; samples = $samples } | ConvertTo-Json -Compress -Depth 8

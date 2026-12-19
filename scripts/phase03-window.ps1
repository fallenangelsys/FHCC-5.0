#requires -Version 5.1
<#
.SYNOPSIS
  Steuert und inspiziert ausschließlich das eigene FHCC-5.0-Testfenster
  (PID-Baum des von Phase 03 gestarteten Release-Prozesses).
  Aktionen: state, minimize, maximize, restore, show, close (WM_CLOSE), place, tray.
  Keine fremden Fenster, keine Systemänderungen, keine Eingabe in andere Prozesse.
#>
param(
  [Parameter(Mandatory = $true)][int]$RootPid,
  [string]$Action = 'state',
  [int]$X = 0,
  [int]$Y = 0,
  [int]$W = 0,
  [int]$H = 0
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms

Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class FhccWin {
  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr hWnd, uint msg, IntPtr wParam, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr hWnd, out RECT lpRect);
  [DllImport("user32.dll")] public static extern IntPtr FindWindow(string lpClassName, string lpWindowName);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }
  public static string WindowTitle(IntPtr hWnd) {
    var sb = new StringBuilder(512);
    GetWindowText(hWnd, sb, sb.Capacity);
    return sb.ToString();
  }
  public static IntPtr FindAppWindow(uint rootPid, System.Collections.Generic.HashSet<uint> pids) {
    IntPtr found = IntPtr.Zero;
    EnumWindows((h, l) => {
      uint wp; GetWindowThreadProcessId(h, out wp);
      if (!pids.Contains(wp)) return true;
      var title = WindowTitle(h);
      if (title.StartsWith("FHCC 5.0")) { found = h; return false; }
      return true;
    }, IntPtr.Zero);
    return found;
  }
}
"@

$pids = New-Object 'System.Collections.Generic.HashSet[uint32]'
[void]$pids.Add([uint32]$RootPid)
$all = @(Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Select-Object ProcessId, ParentProcessId)
$changed = $true
while ($changed) {
  $changed = $false
  foreach ($p in $all) {
    if ($pids.Contains([uint32]$p.ParentProcessId) -and -not $pids.Contains([uint32]$p.ProcessId)) {
      [void]$pids.Add([uint32]$p.ProcessId); $changed = $true
    }
  }
}

$hwnd = [FhccWin]::FindAppWindow([uint32]$RootPid, $pids)
if ($hwnd -eq [IntPtr]::Zero) {
  throw "Kein eigenes FHCC-5.0-Fenster für PID-Baum $RootPid gefunden."
}

function Get-State {
  $r = New-Object FhccWin+RECT
  $c = New-Object FhccWin+RECT
  [void][FhccWin]::GetWindowRect($hwnd, [ref]$r)
  [void][FhccWin]::GetClientRect($hwnd, [ref]$c)
  [ordered]@{
    ok = $true
    hwnd = $hwnd.ToInt64()
    rootPid = $RootPid
    title = [FhccWin]::WindowTitle($hwnd)
    visible = [FhccWin]::IsWindowVisible($hwnd)
    iconic = [FhccWin]::IsIconic($hwnd)
    zoomed = [FhccWin]::IsZoomed($hwnd)
    rect = [ordered]@{ left = $r.Left; top = $r.Top; width = $r.Right - $r.Left; height = $r.Bottom - $r.Top }
    client = [ordered]@{ width = $c.Right - $c.Left; height = $c.Bottom - $c.Top }
  }
}

switch ($Action) {
  'state' { Get-State | ConvertTo-Json -Compress -Depth 5 }
  'minimize' { [void][FhccWin]::ShowWindow($hwnd, 6); Start-Sleep -Milliseconds 350; Get-State | ConvertTo-Json -Compress -Depth 5 }
  'maximize' { [void][FhccWin]::ShowWindow($hwnd, 3); Start-Sleep -Milliseconds 350; Get-State | ConvertTo-Json -Compress -Depth 5 }
  'restore' { [void][FhccWin]::ShowWindow($hwnd, 9); Start-Sleep -Milliseconds 350; Get-State | ConvertTo-Json -Compress -Depth 5 }
  'show' { [void][FhccWin]::ShowWindow($hwnd, 5); [void][FhccWin]::SetForegroundWindow($hwnd); Start-Sleep -Milliseconds 450; Get-State | ConvertTo-Json -Compress -Depth 5 }
  'close' { [void][FhccWin]::PostMessage($hwnd, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero); Start-Sleep -Milliseconds 800; Get-State | ConvertTo-Json -Compress -Depth 5 }
  'place' {
    [void][FhccWin]::ShowWindow($hwnd, 9)
    [void][FhccWin]::SetWindowPos($hwnd, [IntPtr]::Zero, $X, $Y, $W, $H, 0x0004 -bor 0x0010)
    Start-Sleep -Milliseconds 600
    Get-State | ConvertTo-Json -Compress -Depth 5
  }
  'tray' {
    Add-Type -AssemblyName UIAutomationClient
    Add-Type -AssemblyName UIAutomationTypes
    $needle = 'FHCC 5.0 – Technische Vorschau'
    $matches = New-Object System.Collections.Generic.List[string]
    $classes = @('Shell_TrayWnd', 'NotifyIconOverflowWindow', 'TopLevelWindowForOverflowXamlIsland')
    $hits = New-Object System.Collections.Generic.List[string]
    foreach ($cls in $classes) {
      try {
        $h = [FhccWin]::FindWindow($cls, $null)
        if ($h -eq [IntPtr]::Zero) { continue }
        $el = [System.Windows.Automation.AutomationElement]::FromHandle($h)
        if ($null -eq $el) { continue }
        $cond = [System.Windows.Automation.Condition]::TrueCondition
        $allEls = $el.FindAll([System.Windows.Automation.TreeScope]::Descendants, $cond)
        foreach ($e in $allEls) {
          try {
            $n = $e.Current.Name
            if ($n -and $n.StartsWith($needle)) { $hits.Add("$cls::$n") }
          } catch {}
        }
      } catch {}
    }
    [ordered]@{ ok = $true; found = ($hits.Count -gt 0); hits = @($hits) } | ConvertTo-Json -Compress -Depth 5
  }
  default { throw "Unbekannte Aktion: $Action" }
}

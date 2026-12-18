#requires -Version 5.1
<#
.SYNOPSIS
  Erfasst den Clientbereich eines sichtbaren Prototyp-Fensters als PNG.
  Nur für die eigenen Prototyp-Prozesse (PID wird übergeben). Keine
  Systemänderung, keine Eingabe in fremde Fenster.
#>
param(
  [Parameter(Mandatory = $true)][int]$RootPid,
  [Parameter(Mandatory = $true)][string]$OutFile,
  [switch]$NoForeground
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms

Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class FhccCapture {
  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr hWnd, out RECT lpRect);
  [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr hWnd, ref POINT lpPoint);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X; public int Y; }
  public static IntPtr FindMainWindow(uint pid, System.Collections.Generic.HashSet<uint> pids) {
    IntPtr best = IntPtr.Zero;
    long bestArea = 0;
    EnumWindows((h, l) => {
      uint wp; GetWindowThreadProcessId(h, out wp);
      if (!pids.Contains(wp)) return true;
      if (!IsWindowVisible(h)) return true;
      RECT r; if (!GetWindowRect(h, out r)) return true;
      long area = (long)(r.Right - r.Left) * (long)(r.Bottom - r.Top);
      if (area > bestArea) { bestArea = area; best = h; }
      return true;
    }, IntPtr.Zero);
    return best;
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

$hwnd = [FhccCapture]::FindMainWindow([uint32]$RootPid, $pids)
if ($hwnd -eq [IntPtr]::Zero) {
  # Zweiter Versuch: Fenster kann einem WebView2-Kindprozess gehören.
  foreach ($id in $pids) {
    $hwnd = [FhccCapture]::FindMainWindow($id, $pids)
    if ($hwnd -ne [IntPtr]::Zero) { break }
  }
}
if ($hwnd -eq [IntPtr]::Zero) { throw "Kein sichtbares Fenster für PID $RootPid gefunden." }

if (-not $NoForeground) {
  [void][FhccCapture]::ShowWindow($hwnd, 5)
  [void][FhccCapture]::SetForegroundWindow($hwnd)
  Start-Sleep -Milliseconds 350
}

$client = New-Object FhccCapture+RECT
[void][FhccCapture]::GetClientRect($hwnd, [ref]$client)
$origin = New-Object FhccCapture+POINT
$origin.X = 0; $origin.Y = 0
[void][FhccCapture]::ClientToScreen($hwnd, [ref]$origin)
$w = $client.Right - $client.Left
$h = $client.Bottom - $client.Top
if ($w -lt 10 -or $h -lt 10) { throw "Ungültige Clientgröße ${w}x${h}." }

$bmp = New-Object System.Drawing.Bitmap $w, $h
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.CopyFromScreen($origin.X, $origin.Y, 0, 0, (New-Object System.Drawing.Size $w, $h), [System.Drawing.CopyPixelOperation]::SourceCopy)
$dir = Split-Path -Parent $OutFile
if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
$bmp.Save($OutFile, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()

[ordered]@{ ok = $true; outFile = $OutFile; width = $w; height = $h; hwnd = $hwnd.ToInt64(); screenX = $origin.X; screenY = $origin.Y } | ConvertTo-Json -Compress

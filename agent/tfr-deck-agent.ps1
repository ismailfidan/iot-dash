<#
.SYNOPSIS
  TEK FIKIR - IOT Stream Deck Windows PC Ajani (Sifir Ek Kurulum - PowerShell 5.1+)
.DESCRIPTION
  Giden WebSocket (/ws/agent) ile tfr-iot sunucusuna baglanir, Baslat Menusu uygulamalarini
  bildirir ve /admin uzerinden tanimlanan guvenli aksiyonlari masaustu oturumunda calistirir.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\tfr-deck-agent.ps1
  powershell -ExecutionPolicy Bypass -File .\tfr-deck-agent.ps1 -InstallStartup
#>

param(
  [string]$ServerUrl = "{{SERVER_URL}}",
  [string]$AgentToken = "{{AGENT_TOKEN}}",
  [string]$PcId = "{{PC_ID}}",
  [string]$PcName = "{{PC_NAME}}",
  [switch]$InstallStartup,
  [switch]$UninstallStartup
)

$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

# --- Baslangica Otomatik Ekleme / Kaldirma ---
$AppDir = Join-Path $env:APPDATA "TEKFIKIR-IOT"
$SafeId = ($PcId -replace '[^a-zA-Z0-9_-]', '_')
if (-not $SafeId) { $SafeId = "default" }
$InstalledScript = Join-Path $AppDir "tfr-deck-agent-$SafeId.ps1"
$StartupDir = [Environment]::GetFolderPath('Startup')
$StartupVbs = Join-Path $StartupDir "TEKFIKIR-Deck-$SafeId.vbs"

if ($UninstallStartup) {
  Remove-Item -Path $StartupVbs -Force -ErrorAction SilentlyContinue
  Remove-Item -Path $InstalledScript -Force -ErrorAction SilentlyContinue
  Write-Host "[TFR-DECK] Otomatik baslangic kaydi kaldirildi." -ForegroundColor Yellow
  exit 0
}

if ($InstallStartup) {
  New-Item -ItemType Directory -Force -Path $AppDir | Out-Null
  if ($PSCommandPath -and (Test-Path $PSCommandPath)) {
    Copy-Item -Path $PSCommandPath -Destination $InstalledScript -Force
  }
  $vbsContent = @(
    'Set WshShell = CreateObject("WScript.Shell")',
    "WshShell.Run ""powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File """"$InstalledScript"""""", 0, False"
  ) -join "`r`n"
  Set-Content -Path $StartupVbs -Value $vbsContent -Encoding ASCII
  Write-Host "[TFR-DECK] Windows baslangicina sessiz ajan olarak eklendi: $StartupVbs" -ForegroundColor Green
  Write-Host "[TFR-DECK] Ajan simdi arka planda baslatiliyor..." -ForegroundColor Cyan
  Start-Process -FilePath "wscript.exe" -ArgumentList "`"$StartupVbs`""
  exit 0
}

# --- Win32 Yardimci API (Medya Tuslari & Ekran Kilitleme) ---
$Win32Code = @"
using System;
using System.Runtime.InteropServices;

public static class TfrWin32 {
    [DllImport("user32.dll")]
    public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);

    [DllImport("user32.dll")]
    public static extern bool LockWorkStation();

    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);

    [DllImport("user32.dll")]
    public static extern bool BringWindowToTop(IntPtr hWnd);

    [DllImport("user32.dll")]
    public static extern void SwitchToThisWindow(IntPtr hWnd, bool fAltTab);

    [DllImport("user32.dll")]
    public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

    [DllImport("user32.dll")]
    public static extern bool ShowWindowAsync(IntPtr hWnd, int nCmdShow);

    [DllImport("user32.dll")]
    public static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);

    [DllImport("kernel32.dll")]
    public static extern uint GetCurrentThreadId();

    [DllImport("user32.dll")]
    public static extern bool AttachThreadInput(uint idAttach, uint idAttachTo, bool fAttach);

    [DllImport("user32.dll")]
    public static extern bool IsIconic(IntPtr hWnd);

    [DllImport("user32.dll")]
    public static extern bool IsZoomed(IntPtr hWnd);

    [DllImport("user32.dll")]
    public static extern bool PostMessage(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam);

    [DllImport("user32.dll")]
    public static extern bool AllowSetForegroundWindow(int dwProcessId);

    [DllImport("user32.dll")]
    public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);

    [DllImport("user32.dll")]
    public static extern IntPtr GetLastActivePopup(IntPtr hWnd);

    [DllImport("user32.dll")]
    public static extern bool FlashWindowEx(ref FLASHWINFO pwfi);

    [StructLayout(LayoutKind.Sequential)]
    public struct FLASHWINFO {
        public uint cbSize;
        public IntPtr hwnd;
        public uint dwFlags;
        public uint uCount;
        public uint dwTimeout;
    }

    private static readonly IntPtr HWND_TOPMOST = new IntPtr(-1);
    private static readonly IntPtr HWND_NOTOPMOST = new IntPtr(-2);
    private const uint SWP_NOSIZE = 0x0001;
    private const uint SWP_NOMOVE = 0x0002;
    private const uint SWP_SHOWWINDOW = 0x0040;

    public static uint GetForegroundPid() {
        IntPtr fg = GetForegroundWindow();
        if (fg == IntPtr.Zero) return 0;
        uint pid;
        GetWindowThreadProcessId(fg, out pid);
        return pid;
    }

    public static void StopFlashing(IntPtr hWnd) {
        FLASHWINFO fi = new FLASHWINFO();
        fi.cbSize = (uint)Marshal.SizeOf(typeof(FLASHWINFO));
        fi.hwnd = hWnd;
        fi.dwFlags = 0; // FLASHW_STOP
        fi.uCount = 0;
        fi.dwTimeout = 0;
        FlashWindowEx(ref fi);
    }

    public static void MinimizeWindow(IntPtr hWnd) {
        StopFlashing(hWnd);
        ShowWindow(hWnd, 6); // SW_MINIMIZE
        if (!IsIconic(hWnd)) {
            PostMessage(hWnd, 0x0112, (IntPtr)0xF020, IntPtr.Zero); // WM_SYSCOMMAND / SC_MINIMIZE
        }
    }

    public static void ForceForeground(IntPtr hWnd, bool maximize) {
        IntPtr popup = GetLastActivePopup(hWnd);
        IntPtr focusWnd = (popup != IntPtr.Zero) ? popup : hWnd;

        IntPtr fgWnd = GetForegroundWindow();
        uint curThread = GetCurrentThreadId();
        uint targetPid;
        uint dummy;
        uint fgThread = fgWnd != IntPtr.Zero ? GetWindowThreadProcessId(fgWnd, out dummy) : 0;
        uint targetThread = GetWindowThreadProcessId(hWnd, out targetPid);

        bool attachedFg = false;
        bool attachedTarget = false;
        try {
            AllowSetForegroundWindow(-1); // ASFW_ANY

            if (fgThread != 0 && fgThread != curThread) {
                attachedFg = AttachThreadInput(curThread, fgThread, true);
            }
            if (targetThread != 0 && targetThread != curThread) {
                attachedTarget = AttachThreadInput(curThread, targetThread, true);
            }

            // Once simge durumundaysa ac, ardindan tam ekrana al
            if (IsIconic(hWnd)) {
                ShowWindow(hWnd, maximize ? 3 : 9);
            } else if (maximize && !IsZoomed(hWnd)) {
                ShowWindow(hWnd, 3);
            } else {
                ShowWindow(hWnd, 5);
            }

            // Z-order'i kesin olarak en uste tasiyarak turuncu yanip sonmeyi engelle
            SetWindowPos(hWnd, HWND_TOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW);
            SetWindowPos(hWnd, HWND_NOTOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW);

            BringWindowToTop(focusWnd);
            SetForegroundWindow(focusWnd);
            SwitchToThisWindow(focusWnd, true);

            // Hala on plana gecemediyse ALT kilidi acma yedegini uygula
            if (GetForegroundPid() != targetPid) {
                keybd_event(0x12, 0, 0x0001, UIntPtr.Zero);
                keybd_event(0x12, 0, 0x0003, UIntPtr.Zero);
                BringWindowToTop(focusWnd);
                SetForegroundWindow(focusWnd);
                SwitchToThisWindow(focusWnd, true);
            }

            if (maximize && !IsZoomed(hWnd)) {
                ShowWindow(hWnd, 3);
            }

            StopFlashing(hWnd);
        } finally {
            if (attachedTarget) AttachThreadInput(curThread, targetThread, false);
            if (attachedFg) AttachThreadInput(curThread, fgThread, false);
        }
    }

    public static void TapKey(byte vk, int repeat) {
        for (int i = 0; i < repeat; i++) {
            keybd_event(vk, 0, 0, UIntPtr.Zero);
            keybd_event(vk, 0, 2, UIntPtr.Zero);
        }
    }
}
"@

try {
  Add-Type -TypeDefinition $Win32Code -Language CSharp -ErrorAction Stop | Out-Null
} catch {
  # Zaten yukluyse devam
}

# --- Windows Baslat Menusu Kurulu Uygulama Tarayicisi ---
function Get-StartMenuApps {
  $roots = @(
    (Join-Path $env:ProgramData "Microsoft\Windows\Start Menu\Programs"),
    (Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs")
  )
  $shell = $null
  try {
    $shell = New-Object -ComObject WScript.Shell
  } catch {
    return @()
  }

  $skipPattern = '(?i)(uninstall|kaldir|kaldır|readme|help|yardim|yardım|website|documentation|release notes|manual|license|change log)'
  $seen = @{}
  $list = New-Object System.Collections.ArrayList

  foreach ($root in $roots) {
    if (-not (Test-Path $root)) { continue }
    $links = Get-ChildItem -Path $root -Filter "*.lnk" -Recurse -File -ErrorAction SilentlyContinue
    foreach ($lnk in $links) {
      $baseName = $lnk.BaseName.Trim()
      if (-not $baseName -or $baseName -match $skipPattern) { continue }
      $key = $baseName.ToLowerInvariant()
      if ($seen.ContainsKey($key)) { continue }

      $resolvedPath = $lnk.FullName
      try {
        $sc = $shell.CreateShortcut($lnk.FullName)
        if ($sc -and $sc.TargetPath -and ($sc.TargetPath -match '\.exe$') -and (Test-Path $sc.TargetPath)) {
          if ([string]::IsNullOrWhiteSpace($sc.Arguments)) {
            $resolvedPath = $sc.TargetPath
          }
        }
      } catch {}

      $seen[$key] = $true
      [void]$list.Add([PSCustomObject]@{
        name     = $baseName
        path     = $resolvedPath
        category = "Uygulama"
      })
      if ($list.Count -ge 250) { break }
    }
    if ($list.Count -ge 250) { break }
  }

  return $list
}

# --- Yerel Windows Gezgini Dosya / Klasor Secici (STA Thread ile En Onde) ---
function Invoke-BrowsePathDialog($mode, $initialPath) {
  try {
    Add-Type -AssemblyName System.Windows.Forms -ErrorAction Stop
    $result = @{ ok = $false; cancelled = $true; path = ""; name = ""; message = "Iptal edildi." }

    $runDialog = {
      param($m, $init)
      $owner = New-Object System.Windows.Forms.Form
      $owner.TopMost = $true
      $owner.ShowInTaskbar = $false
      $owner.StartPosition = [System.Windows.Forms.FormStartPosition]::Manual
      $owner.Location = New-Object System.Drawing.Point(-2000, -2000)
      $owner.Size = New-Object System.Drawing.Size(1, 1)
      $owner.Show()
      $owner.Activate()

      try {
        if ($m -eq "folder") {
          $dlg = New-Object System.Windows.Forms.FolderBrowserDialog
          $dlg.Description = "Stream Deck icin acilacak klasoru secin (veya ust adrese yapistirin)"
          $dlg.ShowNewFolderButton = $true
          if ($init -and (Test-Path $init -PathType Container)) {
            $dlg.SelectedPath = $init
          }
          $dr = $dlg.ShowDialog($owner)
          if ($dr -eq [System.Windows.Forms.DialogResult]::OK -and $dlg.SelectedPath) {
            $folderName = Split-Path -Path $dlg.SelectedPath -Leaf
            if (-not $folderName) { $folderName = $dlg.SelectedPath }
            return @{ ok = $true; cancelled = $false; path = $dlg.SelectedPath; name = $folderName; message = "Klasor secildi." }
          }
        } else {
          $dlg = New-Object System.Windows.Forms.OpenFileDialog
          $dlg.Title = "Stream Deck icin uygulama / dosya secin"
          $dlg.Filter = "Uygulamalar (*.exe;*.lnk;*.bat;*.cmd)|*.exe;*.lnk;*.bat;*.cmd|Tum Dosyalar (*.*)|*.*"
          $dlg.DereferenceLinks = $false
          if ($init) {
            $dir = if (Test-Path $init -PathType Container) { $init } else { Split-Path -Path $init -Parent }
            if ($dir -and (Test-Path $dir -PathType Container)) {
              $dlg.InitialDirectory = $dir
            }
          }
          $dr = $dlg.ShowDialog($owner)
          if ($dr -eq [System.Windows.Forms.DialogResult]::OK -and $dlg.FileName) {
            $baseName = [System.IO.Path]::GetFileNameWithoutExtension($dlg.FileName)
            return @{ ok = $true; cancelled = $false; path = $dlg.FileName; name = $baseName; message = "Dosya secildi." }
          }
        }
        return @{ ok = $true; cancelled = $true; path = ""; name = ""; message = "Secim iptal edildi." }
      } finally {
        $owner.Close()
        $owner.Dispose()
      }
    }

    if ([System.Threading.Thread]::CurrentThread.ApartmentState -eq [System.Threading.ApartmentState]::STA) {
      return & $runDialog $mode $initialPath
    }

    # MTA thread icindeyse STA Runspace ile sorunsuz WinForms diyalogu ac
    $rs = [System.Management.Automation.Runspaces.RunspaceFactory]::CreateRunspace()
    $rs.ApartmentState = [System.Threading.ApartmentState]::STA
    $rs.ThreadOptions = [System.Management.Automation.Runspaces.PSThreadOptions]::ReuseThread
    $rs.Open()
    try {
      $ps = [PowerShell]::Create()
      $ps.Runspace = $rs
      [void]$ps.AddScript($runDialog).AddArgument($mode).AddArgument($initialPath)
      $out = $ps.Invoke()
      if ($out -and $out.Count -gt 0) {
        return $out[0]
      }
      return $result
    } finally {
      $rs.Close()
      $rs.Dispose()
    }
  } catch {
    return @{ ok = $false; cancelled = $false; path = ""; name = ""; message = $_.Exception.Message }
  }
}

# --- Guvenli Aksiyon Calistirici ---
function Invoke-DeckAction($msg) {
  $actionType = [string]$msg.actionType
  $target = [string]$msg.target
  $title = [string]$msg.title
  $winStyle = [string]$msg.windowStyle
  if (-not $winStyle) { $winStyle = "normal" }

  $psWinStyle = switch ($winStyle) {
    'maximized' { 'Maximized' }
    'minimized' { 'Minimized' }
    default     { 'Normal' }
  }
  $swCmd = switch ($winStyle) {
    'maximized' { 3 }
    'minimized' { 2 }
    default     { 9 }
  }

  try {
    switch ($actionType) {
      'launch_app' {
        if ([string]::IsNullOrWhiteSpace($target)) {
          return @{ ok = $false; message = "Uygulama yolu bos." }
        }
        # .exe veya .lnk hedefini cozumle; zaten aciksa akilli one getir / simgeye kucult uygula
        $exePath = $target
        if ($target -match '\.lnk$' -and (Test-Path $target)) {
          try {
            $wsh = New-Object -ComObject WScript.Shell
            $sc = $wsh.CreateShortcut($target)
            if ($sc -and $sc.TargetPath -and ($sc.TargetPath -match '\.exe$')) {
              $exePath = $sc.TargetPath
            }
          } catch {}
        }

        if ($exePath -match '\.exe$') {
          $procName = [System.IO.Path]::GetFileNameWithoutExtension($exePath)
          $runningList = @(
            Get-Process -Name $procName -ErrorAction SilentlyContinue |
            Where-Object { $_.MainWindowHandle -ne 0 } |
            Sort-Object -Property @{ Expression = { if ([string]::IsNullOrWhiteSpace($_.MainWindowTitle)) { 1 } else { 0 } } }
          )
          if ($runningList.Count -gt 0) {
            $fgPid = [TfrWin32]::GetForegroundPid()
            $fgMatch = $runningList | Where-Object { $_.Id -eq $fgPid } | Select-Object -First 1
            $targetProc = if ($fgMatch) { $fgMatch } else { $runningList[0] }
            $hWnd = $targetProc.MainWindowHandle

            # 1) Program zaten ekranda aktifse -> kesin olarak simge durumuna kucult
            if ($fgMatch -and -not [TfrWin32]::IsIconic($hWnd)) {
              [TfrWin32]::MinimizeWindow($hWnd)
              return @{ ok = $true; message = "$title simge durumuna kucultuldu." }
            }

            # 2) Program simge durumundaysa veya arka plandaysa -> yanip sonmeden aninda tam ekran en one getir
            [TfrWin32]::ForceForeground($hWnd, $true)
            return @{ ok = $true; message = "$title tam ekrana getirildi." }
          }
        }
        Start-Process -FilePath $target -WindowStyle $psWinStyle -ErrorAction Stop
        return @{ ok = $true; message = "$title baslatildi ($psWinStyle)." }
      }
      'open_folder' {
        if ([string]::IsNullOrWhiteSpace($target)) {
          return @{ ok = $false; message = "Klasor yolu bos." }
        }
        Start-Process -FilePath "explorer.exe" -ArgumentList "`"$target`"" -WindowStyle $psWinStyle -ErrorAction Stop
        return @{ ok = $true; message = "Klasor acildi: $title" }
      }
      'open_url' {
        if ($target -notmatch '^https?://') {
          return @{ ok = $false; message = "Gecersiz URL (yalnizca http/https)." }
        }
        Start-Process -FilePath $target -ErrorAction Stop
        return @{ ok = $true; message = "Web adresi acildi: $title" }
      }
      'media_key' {
        switch ($target) {
          'play_pause' { [TfrWin32]::TapKey(0xB3, 1); return @{ ok = $true; message = "Oynat / Duraklat" } }
          'next'       { [TfrWin32]::TapKey(0xB0, 1); return @{ ok = $true; message = "Sonraki parca" } }
          'prev'       { [TfrWin32]::TapKey(0xB1, 1); return @{ ok = $true; message = "Onceki parca" } }
          'vol_up'     { [TfrWin32]::TapKey(0xAF, 3); return @{ ok = $true; message = "Ses artirildi" } }
          'vol_down'   { [TfrWin32]::TapKey(0xAE, 3); return @{ ok = $true; message = "Ses azaltildi" } }
          'mute'       { [TfrWin32]::TapKey(0xAD, 1); return @{ ok = $true; message = "Sessize alindi / acildi" } }
          default      { return @{ ok = $false; message = "Bilinmeyen medya tusu: $target" } }
        }
      }
      'lock_screen' {
        [TfrWin32]::LockWorkStation() | Out-Null
        return @{ ok = $true; message = "Ekran kilitlendi." }
      }
      default {
        return @{ ok = $false; message = "Desteklenmeyen aksiyon: $actionType" }
      }
    }
  } catch {
    return @{ ok = $false; message = $_.Exception.Message }
  }
}

function Send-WsJson($ws, $obj) {
  $json = ($obj | ConvertTo-Json -Depth 6 -Compress)
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
  $seg = New-Object System.ArraySegment[byte] -ArgumentList @(,$bytes)
  $ws.SendAsync($seg, [System.Net.WebSockets.WebSocketMessageType]::Text, $true, [System.Threading.CancellationToken]::None).GetAwaiter().GetResult() | Out-Null
}

# --- Ana Baglanti Dongusu ---
Write-Host "====================================================" -ForegroundColor Cyan
Write-Host " TEK FIKIR - IOT STREAM DECK PC AJANI ($PcName)" -ForegroundColor Cyan
Write-Host " Sunucu: $ServerUrl" -ForegroundColor Gray
Write-Host "====================================================" -ForegroundColor Cyan

while ($true) {
  $ws = $null
  try {
    $ws = New-Object System.Net.WebSockets.ClientWebSocket
    $ws.Options.SetRequestHeader("Authorization", "Bearer $AgentToken")
    $ws.Options.KeepAliveInterval = [TimeSpan]::FromSeconds(15)

    $uri = New-Object System.Uri($ServerUrl)
    $cts = New-Object System.Threading.CancellationTokenSource(8000)
    $ws.ConnectAsync($uri, $cts.Token).GetAwaiter().GetResult() | Out-Null
    Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Sunucuya baglandi ($env:COMPUTERNAME)." -ForegroundColor Green

    $apps = Get-StartMenuApps
    Send-WsJson $ws @{
      type         = "hello"
      hostname     = $env:COMPUTERNAME
      agentVersion = "1.3"
      capabilities = @("browse_path", "window_style", "toggle_minimize", "force_foreground")
      apps         = $apps
    }
    Write-Host "[$(Get-Date -Format 'HH:mm:ss')] $($apps.Count) uygulama sunucuya bildirildi." -ForegroundColor DarkCyan

    $recvBuf = New-Object byte[] 65536
    while ($ws.State -eq [System.Net.WebSockets.WebSocketState]::Open) {
      $ms = New-Object System.IO.MemoryStream
      do {
        $seg = New-Object System.ArraySegment[byte] -ArgumentList @(,$recvBuf)
        $res = $ws.ReceiveAsync($seg, [System.Threading.CancellationToken]::None).GetAwaiter().GetResult()
        if ($res.MessageType -eq [System.Net.WebSockets.WebSocketMessageType]::Close) {
          throw "Sunucu baglantiyi kapatti."
        }
        $ms.Write($recvBuf, 0, $res.Count)
      } while (-not $res.EndOfMessage)

      $text = [System.Text.Encoding]::UTF8.GetString($ms.ToArray())
      $ms.Dispose()
      if ([string]::IsNullOrWhiteSpace($text)) { continue }

      $msg = $null
      try { $msg = $text | ConvertFrom-Json } catch { continue }

      if ($msg.type -eq "rescan_apps") {
        $freshApps = Get-StartMenuApps
        Send-WsJson $ws @{ type = "apps_list"; apps = $freshApps }
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Uygulamalar yeniden tarandi ($($freshApps.Count))." -ForegroundColor DarkCyan
      } elseif ($msg.type -eq "browse_path") {
        $bMode = if ($msg.mode -eq "folder") { "folder" } else { "file" }
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Windows Gezgini secim penceresi aciliyor ($bMode)..." -ForegroundColor Cyan
        $picked = Invoke-BrowsePathDialog $bMode ([string]$msg.initialPath)
        Send-WsJson $ws @{
          type      = "ack"
          reqId     = [string]$msg.reqId
          ok        = [bool]$picked.ok
          cancelled = [bool]$picked.cancelled
          path      = [string]$picked.path
          name      = [string]$picked.name
          message   = [string]$picked.message
        }
      } elseif ($msg.type -eq "execute") {
        $result = Invoke-DeckAction $msg
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] [$($msg.actionType)] $($msg.title) -> $($result.message)" -ForegroundColor $(if ($result.ok) { 'Green' } else { 'Red' })
        Send-WsJson $ws @{
          type    = "ack"
          reqId   = [string]$msg.reqId
          ok      = [bool]$result.ok
          message = [string]$result.message
        }
      }
    }
  } catch {
    Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Baglanti kesildi, 4 sn sonra yeniden deneniyor..." -ForegroundColor Yellow
  } finally {
    if ($ws) {
      try { $ws.Dispose() } catch {}
    }
  }
  Start-Sleep -Seconds 4
}

<#
.SYNOPSIS
  TEK FIKIR - IOT Stream Deck Windows PC Ajani v1.7 (Sifir Ek Kurulum - PowerShell 5.1+)
.DESCRIPTION
  Giden WebSocket (/ws/agent) ile tfr-iot sunucusuna baglanir, Baslat Menusu uygulamalarini
  ve yuklu Chrome/Edge/Firefox Web Uygulamalarini (PWA) bildirir; /admin uzerinden tanimlanan
  guvenli aksiyonlari masaustu oturumunda calistirir.
  v1.7: Klavye kisayolu (Hotkey) & Unicode metin yazdirma, yuklu Chrome/Edge/Firefox PWA
  otomatik kesfi ve canli pencere takibi, genisletilmis PC Cihaz Kontrolleri (monitor kapat,
  uyku, yeniden baslat, kapat, oturumu kapat, ekran goruntusu, masaustu goster).
  v1.6: Web sitelerini (YT Music, YouTube, Facebook vb.) Chrome --app penceresiyle acma,
  EnumWindows ile akilli pencere takibi (one getir / simgeye kucult) ve canli acik/aktif durumu.
  v1.5: Canli uygulama acik/aktif pencere durumu bildirimi (keys_status), WorkingDirectory +
  UseShellExecute guvenli baslatma, MSI kisayol korumasi, Direct2D/WebView siyah ekran onleme,
  UWP DWMWA_CLOAKED (Hesap Makinesi vb.) korumasi ve cift tiklama kilidi.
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

$ErrorActionPreference = 'Continue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

# --- Baslangica Otomatik Ekleme / Kaldirma ---
$AppDir = Join-Path $env:APPDATA "TEKFIKIR-IOT"
$SafeId = ($PcId -replace '[^a-zA-Z0-9_-]', '_')
if (-not $SafeId) { $SafeId = "default" }
$InstalledScript = Join-Path $AppDir "tfr-deck-agent-$SafeId.ps1"
$LogFile = Join-Path $AppDir "agent-$SafeId.log"
$StartupDir = [Environment]::GetFolderPath('Startup')
$StartupVbs = Join-Path $StartupDir "TEKFIKIR-Deck-$SafeId.vbs"

function Write-AgentLog([string]$Level, [string]$Text) {
  try {
    if (-not (Test-Path $AppDir)) {
      New-Item -ItemType Directory -Force -Path $AppDir | Out-Null
    }
    if ((Test-Path $LogFile) -and ((Get-Item $LogFile -ErrorAction SilentlyContinue).Length -gt 262144)) {
      Move-Item -Path $LogFile -Destination "$LogFile.old" -Force -ErrorAction SilentlyContinue
    }
    $line = "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] [$Level] $Text"
    Add-Content -Path $LogFile -Value $line -Encoding UTF8 -ErrorAction SilentlyContinue
  } catch {}
}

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

# --- Win32 Yardimci API (Guvenli Pencere Odaklama, EnumWindows, Medya Tuslari & Ekran Kilitleme) ---
$Win32Code = @"
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

public class TfrWinInfo {
    public IntPtr Hwnd;
    public uint Pid;
    public string ProcessName;
    public string Title;
}

public static class TfrWin32V5 {
    [StructLayout(LayoutKind.Sequential)]
    public struct RECT {
        public int Left;
        public int Top;
        public int Right;
        public int Bottom;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct FLASHWINFO {
        public uint cbSize;
        public IntPtr hwnd;
        public uint dwFlags;
        public uint uCount;
        public uint dwTimeout;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct KEYBDINPUT {
        public ushort wVk;
        public ushort wScan;
        public uint dwFlags;
        public uint time;
        public IntPtr dwExtraInfo;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct MOUSEINPUT {
        public int dx;
        public int dy;
        public uint mouseData;
        public uint dwFlags;
        public uint time;
        public IntPtr dwExtraInfo;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct HARDWAREINPUT {
        public uint uMsg;
        public ushort wParamL;
        public ushort wParamH;
    }

    [StructLayout(LayoutKind.Explicit)]
    public struct INPUTUNION {
        [FieldOffset(0)] public MOUSEINPUT mi;
        [FieldOffset(0)] public KEYBDINPUT ki;
        [FieldOffset(0)] public HARDWAREINPUT hi;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct INPUT {
        public uint type;
        public INPUTUNION u;
    }

    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

    [DllImport("user32.dll", SetLastError = true)]
    public static extern uint SendInput(uint nInputs, INPUT[] pInputs, int cbSize);

    [DllImport("powrprof.dll", SetLastError = true)]
    public static extern bool SetSuspendState(bool hibernate, bool forceCritical, bool disableWakeEvent);

    [DllImport("dwmapi.dll")]
    public static extern int DwmGetWindowAttribute(IntPtr hwnd, int dwAttribute, out int pvAttribute, int cbAttribute);

    [DllImport("user32.dll")]
    public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    public static extern int GetWindowTextLength(IntPtr hWnd);

    [DllImport("user32.dll")]
    public static extern bool IsWindow(IntPtr hWnd);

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
    public static extern bool IsWindowVisible(IntPtr hWnd);

    [DllImport("user32.dll")]
    public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);

    [DllImport("user32.dll")]
    public static extern bool PostMessage(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam);

    [DllImport("user32.dll")]
    public static extern bool AllowSetForegroundWindow(int dwProcessId);

    [DllImport("user32.dll")]
    public static extern IntPtr GetLastActivePopup(IntPtr hWnd);

    [DllImport("user32.dll")]
    public static extern bool RedrawWindow(IntPtr hWnd, IntPtr lprcUpdate, IntPtr hrgnUpdate, uint flags);

    [DllImport("user32.dll")]
    public static extern bool FlashWindowEx(ref FLASHWINFO pwfi);

    private const uint RDW_INVALIDATE = 0x0001;
    private const uint RDW_ALLCHILDREN = 0x0080;

    private static readonly HashSet<string> BrowserProcs = new HashSet<string>(StringComparer.OrdinalIgnoreCase) {
        "chrome", "msedge", "brave", "opera", "vivaldi", "firefox"
    };

    public static string GetWindowTitle(IntPtr hWnd) {
        int len = GetWindowTextLength(hWnd);
        if (len <= 0) return "";
        StringBuilder sb = new StringBuilder(len + 1);
        GetWindowText(hWnd, sb, sb.Capacity);
        return sb.ToString();
    }

    public static List<TfrWinInfo> GetBrowserWindows() {
        List<TfrWinInfo> list = new List<TfrWinInfo>();
        Dictionary<uint, string> pidCache = new Dictionary<uint, string>();
        EnumWindows(delegate(IntPtr hWnd, IntPtr lParam) {
            if (!IsRealAppWindow(hWnd)) return true;
            uint pid;
            GetWindowThreadProcessId(hWnd, out pid);
            if (pid == 0) return true;
            string pname;
            if (!pidCache.TryGetValue(pid, out pname)) {
                try {
                    using (Process p = Process.GetProcessById((int)pid)) {
                        pname = p.ProcessName.ToLowerInvariant();
                    }
                } catch {
                    pname = "";
                }
                pidCache[pid] = pname;
            }
            if (string.IsNullOrEmpty(pname) || !BrowserProcs.Contains(pname)) return true;
            string title = GetWindowTitle(hWnd);
            if (string.IsNullOrWhiteSpace(title)) return true;
            list.Add(new TfrWinInfo { Hwnd = hWnd, Pid = pid, ProcessName = pname, Title = title });
            return true;
        }, IntPtr.Zero);
        return list;
    }

    public static List<TfrWinInfo> GetAllAppWindows() {
        List<TfrWinInfo> list = new List<TfrWinInfo>();
        Dictionary<uint, string> pidCache = new Dictionary<uint, string>();
        EnumWindows(delegate(IntPtr hWnd, IntPtr lParam) {
            if (!IsRealAppWindow(hWnd)) return true;
            uint pid;
            GetWindowThreadProcessId(hWnd, out pid);
            if (pid == 0) return true;
            string pname;
            if (!pidCache.TryGetValue(pid, out pname)) {
                try {
                    using (Process p = Process.GetProcessById((int)pid)) {
                        pname = p.ProcessName.ToLowerInvariant();
                    }
                } catch {
                    pname = "";
                }
                pidCache[pid] = pname;
            }
            if (string.IsNullOrEmpty(pname)) return true;
            string title = GetWindowTitle(hWnd);
            if (string.IsNullOrWhiteSpace(title)) return true;
            list.Add(new TfrWinInfo { Hwnd = hWnd, Pid = pid, ProcessName = pname, Title = title });
            return true;
        }, IntPtr.Zero);
        return list;
    }

    public static uint GetForegroundPid() {
        IntPtr fg = GetForegroundWindow();
        if (fg == IntPtr.Zero) return 0;
        uint pid;
        GetWindowThreadProcessId(fg, out pid);
        return pid;
    }

    public static bool IsCloaked(IntPtr hWnd) {
        int cloaked = 0;
        try {
            if (DwmGetWindowAttribute(hWnd, 14, out cloaked, 4) == 0) {
                return cloaked != 0;
            }
        } catch {}
        return false;
    }

    public static bool IsRealAppWindow(IntPtr hWnd) {
        if (hWnd == IntPtr.Zero) return false;
        if (!IsWindowVisible(hWnd)) return false;
        // Kapali/askida UWP pencereleri (orn. Hesap Makinesi) IsWindowVisible=true ama DWMWA_CLOAKED=2 doner!
        if (IsIconic(hWnd)) return true;
        if (IsCloaked(hWnd)) return false;
        RECT r;
        if (!GetWindowRect(hWnd, out r)) return false;
        int w = r.Right - r.Left;
        int h = r.Bottom - r.Top;
        return (w >= 140 && h >= 90);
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

    public static bool MinimizeWindow(IntPtr hWnd) {
        StopFlashing(hWnd);
        bool ok = ShowWindowAsync(hWnd, 6); // SW_MINIMIZE
        Thread.Sleep(40);
        if (!IsIconic(hWnd)) {
            ok = PostMessage(hWnd, 0x0112, (IntPtr)0xF020, IntPtr.Zero); // WM_SYSCOMMAND / SC_MINIMIZE
            Thread.Sleep(40);
        }
        return IsIconic(hWnd) || ok;
    }

    public static bool MinimizeUwpWindow(IntPtr hWnd) {
        StopFlashing(hWnd);
        // UWP / ApplicationFrameHost pencerelerinde ShowWindowAsync(SW_MINIMIZE) beyaz cerceve birakabilir;
        // once baslik cubugundaki simgeye kucult butonunun gonderdigi WM_SYSCOMMAND/SC_MINIMIZE gonderilir.
        bool ok = PostMessage(hWnd, 0x0112, (IntPtr)0xF020, IntPtr.Zero);
        Thread.Sleep(90);
        if (!IsIconic(hWnd)) {
            ok = ShowWindowAsync(hWnd, 6);
            Thread.Sleep(40);
        }
        return IsIconic(hWnd) || ok;
    }

    public static bool ForceForeground(IntPtr hWnd, bool maximize) {
        IntPtr popup = GetLastActivePopup(hWnd);
        IntPtr focusWnd = (popup != IntPtr.Zero && IsWindowVisible(popup)) ? popup : hWnd;

        uint targetPid;
        GetWindowThreadProcessId(hWnd, out targetPid);

        // 1) Simge durumundaysa ONCE SW_RESTORE ile normal cerceveyi ve GPU yuzeyini saglikli geri yukle
        // (Direct2D / OpenGL / CorelDRAW / WebView siyah ekran hatasini onler)
        if (IsIconic(hWnd)) {
            ShowWindowAsync(hWnd, 9); // SW_RESTORE
            Thread.Sleep(45);
            if (maximize && !IsZoomed(hWnd)) {
                ShowWindowAsync(hWnd, 3); // SW_MAXIMIZE
                Thread.Sleep(25);
            }
        } else if (maximize && !IsZoomed(hWnd)) {
            ShowWindowAsync(hWnd, 3); // SW_MAXIMIZE
            Thread.Sleep(25);
        }

        // 2) Yalnizca SetForegroundWindow icin kisa sureli thread baglantisi (ShowWindow sirasinda asla bagli kalma!)
        IntPtr fgWnd = GetForegroundWindow();
        uint curThread = GetCurrentThreadId();
        uint dummy;
        uint fgThread = fgWnd != IntPtr.Zero ? GetWindowThreadProcessId(fgWnd, out dummy) : 0;

        bool attachedFg = false;
        try {
            AllowSetForegroundWindow(-1); // ASFW_ANY
            if (fgThread != 0 && fgThread != curThread) {
                attachedFg = AttachThreadInput(curThread, fgThread, true);
            }
            BringWindowToTop(focusWnd);
            SetForegroundWindow(focusWnd);
        } finally {
            if (attachedFg) AttachThreadInput(curThread, fgThread, false);
        }

        // 3) Hala on plana gecemediyse ALT tusu gondermeden temiz SwitchToThisWindow yedegi
        if (GetForegroundPid() != targetPid) {
            SwitchToThisWindow(focusWnd, true);
            Thread.Sleep(25);
        }

        // 4) Direct2D / WebView alt pencerelerini nazikce yeniden cizdir (bloklamadan)
        RedrawWindow(hWnd, IntPtr.Zero, IntPtr.Zero, RDW_INVALIDATE | RDW_ALLCHILDREN);
        StopFlashing(hWnd);

        return (GetForegroundPid() == targetPid) || IsWindowVisible(hWnd);
    }

    public static void TapKey(byte vk, int repeat) {
        for (int i = 0; i < repeat; i++) {
            keybd_event(vk, 0, 0, UIntPtr.Zero);
            keybd_event(vk, 0, 2, UIntPtr.Zero);
        }
    }

    private static bool IsExtendedVk(byte vk) {
        return vk == 0x5B || vk == 0x5C || vk == 0x2D || vk == 0x2E ||
               (vk >= 0x21 && vk <= 0x28) || vk == 0xA3 || vk == 0xA5;
    }

    public static void SendHotkey(byte[] modifiers, byte mainVk) {
        const uint KEYEVENTF_EXTENDEDKEY = 0x0001;
        const uint KEYEVENTF_KEYUP = 0x0002;
        if (modifiers != null) {
            for (int i = 0; i < modifiers.Length; i++) {
                uint fl = IsExtendedVk(modifiers[i]) ? KEYEVENTF_EXTENDEDKEY : 0;
                keybd_event(modifiers[i], 0, fl, UIntPtr.Zero);
            }
        }
        if (mainVk != 0) {
            uint flDown = IsExtendedVk(mainVk) ? KEYEVENTF_EXTENDEDKEY : 0;
            keybd_event(mainVk, 0, flDown, UIntPtr.Zero);
            Thread.Sleep(25);
            keybd_event(mainVk, 0, flDown | KEYEVENTF_KEYUP, UIntPtr.Zero);
        }
        if (modifiers != null) {
            for (int i = modifiers.Length - 1; i >= 0; i--) {
                uint fl = (IsExtendedVk(modifiers[i]) ? KEYEVENTF_EXTENDEDKEY : 0) | KEYEVENTF_KEYUP;
                keybd_event(modifiers[i], 0, fl, UIntPtr.Zero);
            }
        }
    }

    public static void SendTextUnicode(string text) {
        if (string.IsNullOrEmpty(text)) return;
        const uint INPUT_KEYBOARD = 1;
        const uint KEYEVENTF_KEYUP = 0x0002;
        const uint KEYEVENTF_UNICODE = 0x0004;
        int cb = Marshal.SizeOf(typeof(INPUT));
        List<INPUT> inputs = new List<INPUT>(text.Length * 2);
        for (int i = 0; i < text.Length; i++) {
            char ch = text[i];
            INPUT down = new INPUT();
            down.type = INPUT_KEYBOARD;
            down.u.ki.wVk = 0;
            down.u.ki.wScan = (ushort)ch;
            down.u.ki.dwFlags = KEYEVENTF_UNICODE;
            inputs.Add(down);

            INPUT up = new INPUT();
            up.type = INPUT_KEYBOARD;
            up.u.ki.wVk = 0;
            up.u.ki.wScan = (ushort)ch;
            up.u.ki.dwFlags = KEYEVENTF_UNICODE | KEYEVENTF_KEYUP;
            inputs.Add(up);
        }
        if (inputs.Count > 0) {
            SendInput((uint)inputs.Count, inputs.ToArray(), cb);
        }
    }

    public static void TurnOffMonitor() {
        Thread.Sleep(250);
        PostMessage((IntPtr)0xFFFF, 0x0112, (IntPtr)0xF170, (IntPtr)2);
    }

    public static bool SleepSystem() {
        return SetSuspendState(false, false, false);
    }
}
"@

try {
  Add-Type -TypeDefinition $Win32Code -Language CSharp -ErrorAction Stop | Out-Null
} catch {
  # Zaten yukluyse devam
}

# Cift tiklama / hizli tekrar acilis korumasi & canli uygulama / web-app durum takibi
$Script:RecentLaunches = @{}
$Script:LaunchedUrlWindows = @{}
$Script:WatchedKeys = @()
$Script:LastStatusSig = ""
$Script:NextStatusCheck = Get-Date

function Find-ChromiumBrowserExe {
  $candidates = @(
    (Join-Path $env:ProgramFiles "Google\Chrome\Application\chrome.exe"),
    (Join-Path ${env:ProgramFiles(x86)} "Google\Chrome\Application\chrome.exe"),
    (Join-Path $env:LocalAppData "Google\Chrome\Application\chrome.exe"),
    (Join-Path ${env:ProgramFiles(x86)} "Microsoft\Edge\Application\msedge.exe"),
    (Join-Path $env:ProgramFiles "Microsoft\Edge\Application\msedge.exe"),
    (Join-Path $env:ProgramFiles "BraveSoftware\Brave-Browser\Application\brave.exe"),
    (Join-Path $env:LocalAppData "BraveSoftware\Brave-Browser\Application\brave.exe")
  )
  foreach ($c in $candidates) {
    if ($c -and (Test-Path -LiteralPath $c)) { return $c }
  }
  return ""
}

function Get-UrlMatchRule([string]$rawUrl, [string]$titleHint) {
  $u = ([string]$rawUrl).Trim()
  if (-not $u) { return $null }
  $urlKey = $u.ToLowerInvariant().TrimEnd('/')
  $hostName = ""
  try {
    $uriObj = New-Object System.Uri($u)
    $hostName = $uriObj.Host.ToLowerInvariant() -replace '^www\.', ''
  } catch {}

  $include = @()
  $exclude = @()

  switch -Regex ($hostName) {
    '^music\.youtube\.com$' {
      $include = @('YouTube Music')
    }
    '^(m\.)?(youtube\.com|youtu\.be)$' {
      $include = @('YouTube')
      $exclude = @('YouTube Music')
    }
    '^(m\.)?facebook\.com$' {
      $include = @('Facebook')
    }
    '^(web\.)?whatsapp\.com$' {
      $include = @('WhatsApp')
    }
    '^instagram\.com$' {
      $include = @('Instagram')
    }
    '^(x\.com|twitter\.com)$' {
      $include = @(' / X', 'Twitter')
    }
    '^(open\.)?spotify\.com$' {
      $include = @('Spotify')
    }
    '^mail\.google\.com$' {
      $include = @('Gmail')
    }
    '^web\.telegram\.org$' {
      $include = @('Telegram')
    }
    '^(chatgpt\.com|chat\.openai\.com)$' {
      $include = @('ChatGPT')
    }
    '^gemini\.google\.com$' {
      $include = @('Gemini', 'Google Gemini')
    }
    default {
      $parts = @($hostName -split '\.')
      if ($parts.Count -ge 2) {
        $core = $parts[$parts.Count - 2]
        if ($core -in @('com', 'co', 'org', 'net', 'gov', 'edu') -and $parts.Count -ge 3) {
          $core = $parts[$parts.Count - 3]
        }
        if ($core.Length -ge 3) { $include += $core }
      } elseif ($hostName.Length -ge 3) {
        $include += $hostName
      }
      $hintClean = ([string]$titleHint).Trim()
      if ($hintClean.Length -ge 3 -and ($include -notcontains $hintClean)) {
        $include += $hintClean
      }
    }
  }

  return @{
    urlKey  = $urlKey
    host    = $hostName
    include = @($include | Where-Object { $_ } | Select-Object -Unique)
    exclude = @($exclude | Where-Object { $_ } | Select-Object -Unique)
  }
}

function Test-BrowserWindowIsApp([string]$winTitle) {
  if ([string]::IsNullOrWhiteSpace($winTitle)) { return $false }
  return ($winTitle -notmatch '(?i)\s[-–—]\s(Google Chrome|Microsoft Edge|Brave|Opera|Vivaldi|Mozilla Firefox)$')
}

function Find-MatchingBrowserWindow($urlRule, $browserWindows) {
  if (-not $urlRule) { return $null }

  # 1) Bu ajan tarafindan --app ile acilmis ve hala acik olan pencereyi oncelikle bul
  if ($Script:LaunchedUrlWindows.ContainsKey($urlRule.urlKey)) {
    $savedHwnd = $Script:LaunchedUrlWindows[$urlRule.urlKey]
    if ($savedHwnd -and [TfrWin32V5]::IsWindow($savedHwnd) -and [TfrWin32V5]::IsRealAppWindow($savedHwnd)) {
      foreach ($w in $browserWindows) {
        if ($w.Hwnd -eq $savedHwnd) { return $w }
      }
      return [PSCustomObject]@{
        Hwnd        = $savedHwnd
        Pid         = 0
        ProcessName = 'chrome'
        Title       = [TfrWin32V5]::GetWindowTitle($savedHwnd)
      }
    } else {
      $Script:LaunchedUrlWindows.Remove($urlRule.urlKey)
    }
  }

  if (-not $browserWindows -or $browserWindows.Count -eq 0) { return $null }
  if (-not $urlRule.include -or $urlRule.include.Count -eq 0) { return $null }

  $matches = New-Object System.Collections.ArrayList
  foreach ($w in $browserWindows) {
    $t = [string]$w.Title
    if (-not $t) { continue }
    $incOk = $false
    foreach ($inc in $urlRule.include) {
      if ($t.IndexOf($inc, [System.StringComparison]::OrdinalIgnoreCase) -ge 0) {
        $incOk = $true
        break
      }
    }
    if (-not $incOk) { continue }

    $excHit = $false
    foreach ($exc in $urlRule.exclude) {
      if ($t.IndexOf($exc, [System.StringComparison]::OrdinalIgnoreCase) -ge 0) {
        $excHit = $true
        break
      }
    }
    if ($excHit) { continue }

    [void]$matches.Add($w)
  }

  if ($matches.Count -eq 0) { return $null }

  # Oncelik: Chrome/Edge --app pencereleri (tarayici soneki olmayanlar), sonra normal sekmeler
  foreach ($m in $matches) {
    if (Test-BrowserWindowIsApp $m.Title) { return $m }
  }
  return $matches[0]
}

function Resolve-WatchExeInfo([string]$rawTarget) {
  $t = ([string]$rawTarget).Trim().Trim('"')
  if (-not $t) { return $null }
  $exePath = $t
  if ($t -match '(?i)\.lnk$' -and (Test-Path -LiteralPath $t)) {
    try {
      $wsh = New-Object -ComObject WScript.Shell
      $sc = $wsh.CreateShortcut($t)
      if ($sc -and $sc.TargetPath -and ($sc.TargetPath -match '(?i)\.exe$') -and ($sc.TargetPath -notmatch '(?i)\\Windows\\Installer\\')) {
        $exePath = $sc.TargetPath
      }
    } catch {}
  }
  if ($exePath -notmatch '(?i)\.exe$' -or $exePath -match '(?i)\\Windows\\Installer\\') {
    return $null
  }
  $base = [System.IO.Path]::GetFileNameWithoutExtension($exePath).ToLowerInvariant()
  if (-not $base) { return $null }
  $isCalc = ($base -eq 'calc')
  $names = @($base)
  if ($base -eq 'notepad') { $names = @('notepad') }
  return @{
    isCalc = $isCalc
    names  = $names
  }
}

function Resolve-UwpWatchRule([string]$rawTarget, [string]$titleHint) {
  $t = ([string]$rawTarget).Trim().Trim('"')
  if (-not $t) { return $null }

  $isAppsFolder = ($t -match '(?i)^shell:AppsFolder\\(.+)$')
  $isStoreLnk = $false
  $lnkBase = ""

  if ($isAppsFolder) {
    $isStoreLnk = $true
  } elseif ($t -match '(?i)\.lnk$' -and (Test-Path -LiteralPath $t)) {
    try {
      $wsh = New-Object -ComObject WScript.Shell
      $sc = $wsh.CreateShortcut($t)
      $tp = if ($sc) { [string]$sc.TargetPath } else { "" }
      if ([string]::IsNullOrWhiteSpace($tp) -or $tp -match '(?i)\\WindowsApps\\') {
        $isStoreLnk = $true
        $lnkBase = [System.IO.Path]::GetFileNameWithoutExtension($t).Trim()
        $lnkBase = ($lnkBase -replace '(?i)\s*[-–]\s*(kısayol|kisayol|shortcut)(\s*\(\d+\))?$', '').Trim()
      }
    } catch {}
  }

  if (-not $isStoreLnk) { return $null }

  $titleTerms = New-Object System.Collections.ArrayList
  $procNames = New-Object System.Collections.ArrayList

  $addTerm = {
    param([string]$v)
    $clean = ([string]$v).Trim()
    if ($clean.Length -ge 2 -and -not ($titleTerms -contains $clean)) {
      [void]$titleTerms.Add($clean)
    }
    $pn = ($clean -replace '[^a-zA-Z0-9._-]', '').ToLowerInvariant()
    if ($pn.Length -ge 3 -and -not ($procNames -contains $pn)) {
      [void]$procNames.Add($pn)
    }
  }

  if ($titleHint) { & $addTerm $titleHint }
  if ($lnkBase) { & $addTerm $lnkBase }
  if ($isAppsFolder -and $t -match '(?i)^shell:AppsFolder\\([^_!\\]+)') {
    $pkg = $Matches[1]
    $pkgParts = $pkg -split '\.'
    $lastPart = ($pkgParts | Where-Object { $_ -and $_ -notmatch '^\d+$' } | Select-Object -Last 1)
    if ($lastPart) { & $addTerm $lastPart }
  }

  if ($titleTerms.Count -eq 0 -and $procNames.Count -eq 0) { return $null }
  return @{
    isUwp      = $true
    titleTerms = @($titleTerms)
    names      = @($procNames)
  }
}

function Find-MatchingUwpWindows($allAppWindows, $uwpRule) {
  if (-not $uwpRule -or -not $allAppWindows) { return @() }
  $terms = @($uwpRule.titleTerms)
  $names = @($uwpRule.names)
  $wantsBeta = $false
  foreach ($t in $terms) {
    if ($t -match '(?i)\bbeta\b') { $wantsBeta = $true; break }
  }

  $exact = New-Object System.Collections.ArrayList
  $partial = New-Object System.Collections.ArrayList

  foreach ($w in $allAppWindows) {
    $pn = ([string]$w.ProcessName).ToLowerInvariant()
    $wt = ([string]$w.Title).Trim()
    if (-not $wt) { continue }
    if ($pn -match '^(chrome|msedge|firefox|brave|opera|vivaldi|explorer)$') { continue }

    # WhatsApp vs WhatsApp Beta karismasin
    if (-not $wantsBeta -and $wt -match '(?i)\bbeta\b') { continue }

    $hitExact = $false
    $hitPartial = $false
    foreach ($term in $terms) {
      if ($wt -ieq $term) { $hitExact = $true; break }
      if ($wt.IndexOf($term, [System.StringComparison]::OrdinalIgnoreCase) -ge 0) {
        $hitPartial = $true
      }
    }

    if ($hitExact) {
      [void]$exact.Add($w)
      continue
    }
    if ($hitPartial) {
      [void]$partial.Add($w)
      continue
    }
    if (-not $wantsBeta) {
      foreach ($n in $names) {
        if ($pn -eq $n -or $pn.StartsWith("$n.")) {
          [void]$partial.Add($w)
          break
        }
      }
    }
  }

  if ($exact.Count -gt 0) { return @($exact) }
  return @($partial)
}

function Test-ShortcutIsPwa([string]$lnkPath, $shortcutObj) {
  if ($lnkPath -match '(?i)\\(Chrome Apps|Chrome Uygulamalar|Edge Apps|Edge Uygulamalar|Firefox Web)\\') {
    return $true
  }
  if ($shortcutObj) {
    $tp = [string]$shortcutObj.TargetPath
    $ar = [string]$shortcutObj.Arguments
    if ($tp -match '(?i)(chrome_proxy|msedge_proxy|brave_proxy)\.exe$') { return $true }
    if ($tp -match '(?i)(chrome|msedge|brave|firefox)\.exe$' -and $ar -match '(?i)(--app-id=|--app=|-ssb)') { return $true }
  }
  return $false
}

function Resolve-PwaRuleFromShortcut([string]$rawTarget, [string]$titleHint) {
  $t = ([string]$rawTarget).Trim().Trim('"')
  if ($t -notmatch '(?i)\.lnk$' -or -not (Test-Path -LiteralPath $t)) { return $null }
  try {
    $wsh = New-Object -ComObject WScript.Shell
    $sc = $wsh.CreateShortcut($t)
    if (-not (Test-ShortcutIsPwa $t $sc)) { return $null }
    $base = [System.IO.Path]::GetFileNameWithoutExtension($t).Trim()
    $include = @()
    $exclude = @()
    if ($base -match '(?i)^YouTube Music$') {
      $include = @('YouTube Music')
    } elseif ($base -match '(?i)^YouTube$') {
      $include = @('YouTube')
      $exclude = @('YouTube Music')
    } else {
      if ($base.Length -ge 2) { $include += $base }
      $hint = ([string]$titleHint).Trim()
      if ($hint.Length -ge 2 -and ($include -notcontains $hint)) { $include += $hint }
    }
    return @{
      urlKey  = "pwa:" + $t.ToLowerInvariant()
      host    = ""
      include = @($include | Select-Object -Unique)
      exclude = @($exclude)
    }
  } catch {
    return $null
  }
}

function Convert-KeyNameToVk([string]$name) {
  $k = $name.Trim().ToUpperInvariant()
  if (-not $k) { return [byte]0 }
  if ($k.Length -eq 1) {
    $c = [int][char]$k[0]
    if (($c -ge 65 -and $c -le 90) -or ($c -ge 48 -and $c -le 57)) { return [byte]$c }
  }
  switch ($k) {
    'CTRL'      { return [byte]0x11 }
    'CONTROL'   { return [byte]0x11 }
    'SHIFT'     { return [byte]0x10 }
    'ALT'       { return [byte]0x12 }
    'WIN'       { return [byte]0x5B }
    'META'      { return [byte]0x5B }
    'CMD'       { return [byte]0x5B }
    'ENTER'     { return [byte]0x0D }
    'RETURN'    { return [byte]0x0D }
    'TAB'       { return [byte]0x09 }
    'ESC'       { return [byte]0x1B }
    'ESCAPE'    { return [byte]0x1B }
    'SPACE'     { return [byte]0x20 }
    'BACKSPACE' { return [byte]0x08 }
    'DELETE'    { return [byte]0x2E }
    'DEL'       { return [byte]0x2E }
    'INSERT'    { return [byte]0x2D }
    'INS'       { return [byte]0x2D }
    'HOME'      { return [byte]0x24 }
    'END'       { return [byte]0x23 }
    'PAGEUP'    { return [byte]0x21 }
    'PGUP'      { return [byte]0x21 }
    'PAGEDOWN'  { return [byte]0x22 }
    'PGDN'      { return [byte]0x22 }
    'UP'        { return [byte]0x26 }
    'ARROWUP'   { return [byte]0x26 }
    'DOWN'      { return [byte]0x28 }
    'ARROWDOWN' { return [byte]0x28 }
    'LEFT'      { return [byte]0x25 }
    'ARROWLEFT' { return [byte]0x25 }
    'RIGHT'     { return [byte]0x27 }
    'ARROWRIGHT'{ return [byte]0x27 }
    'PRINTSCREEN'{ return [byte]0x2C }
    'PRTSC'     { return [byte]0x2C }
    'F1'        { return [byte]0x70 }
    'F2'        { return [byte]0x71 }
    'F3'        { return [byte]0x72 }
    'F4'        { return [byte]0x73 }
    'F5'        { return [byte]0x74 }
    'F6'        { return [byte]0x75 }
    'F7'        { return [byte]0x76 }
    'F8'        { return [byte]0x77 }
    'F9'        { return [byte]0x78 }
    'F10'       { return [byte]0x79 }
    'F11'       { return [byte]0x7A }
    'F12'       { return [byte]0x7B }
    'PLUS'      { return [byte]0xBB }
    'MINUS'     { return [byte]0xBD }
    'COMMA'     { return [byte]0xBC }
    'PERIOD'    { return [byte]0xBE }
    default     { return [byte]0 }
  }
}

function Invoke-HotkeyString([string]$rawCombo) {
  $s = ([string]$rawCombo).Trim()
  if (-not $s) { return @{ ok = $false; message = "Kisayol bos." } }

  if ($s -match '(?i)^text:(.*)$') {
    $txt = $Matches[1]
    if (-not $txt) { return @{ ok = $false; message = "Yazdirilacak metin bos." } }
    [TfrWin32V5]::SendTextUnicode($txt)
    return @{ ok = $true; message = "Metin yazdirildi." }
  }

  $parts = @($s -split '\+' | ForEach-Object { $_.Trim() } | Where-Object { $_ })
  if ($parts.Count -eq 0) { return @{ ok = $false; message = "Gecersiz kisayol: $s" } }

  $mods = New-Object System.Collections.Generic.List[byte]
  $mainVk = [byte]0
  $modNames = @('CTRL', 'CONTROL', 'SHIFT', 'ALT', 'WIN', 'META', 'CMD')

  for ($i = 0; $i -lt $parts.Count; $i++) {
    $p = $parts[$i]
    $vk = Convert-KeyNameToVk $p
    if ($vk -eq 0) { return @{ ok = $false; message = "Desteklenmeyen tus: $p" } }
    $isMod = ($modNames -contains $p.ToUpperInvariant())
    if ($isMod -and ($i -lt ($parts.Count - 1))) {
      $mods.Add($vk)
    } else {
      $mainVk = $vk
    }
  }

  [TfrWin32V5]::SendHotkey($mods.ToArray(), $mainVk)
  return @{ ok = $true; message = "Kisayol gonderildi: $s" }
}

function Set-WatchedKeys($rawKeys) {
  $resolved = New-Object System.Collections.ArrayList
  if ($rawKeys) {
    foreach ($k in $rawKeys) {
      if (-not $k -or -not $k.id -or -not $k.target) { continue }
      $aType = if ($k.actionType) { [string]$k.actionType } else { "launch_app" }
      if ($aType -eq "open_url") {
        $rule = Get-UrlMatchRule ([string]$k.target) ([string]$k.title)
        if ($rule) {
          [void]$resolved.Add(@{
            id         = [string]$k.id
            actionType = "open_url"
            urlRule    = $rule
          })
        }
      } else {
        # Yuklu Chrome/Edge/Firefox PWA kisayoluysa tarayici penceresi olarak takip et
        $pwaRule = Resolve-PwaRuleFromShortcut ([string]$k.target) ([string]$k.title)
        if ($pwaRule) {
          [void]$resolved.Add(@{
            id         = [string]$k.id
            actionType = "open_url"
            urlRule    = $pwaRule
          })
          continue
        }
        $info = Resolve-WatchExeInfo ([string]$k.target)
        if ($info) {
          [void]$resolved.Add(@{
            id         = [string]$k.id
            actionType = "launch_app"
            isCalc     = [bool]$info.isCalc
            isUwp      = $false
            names      = $info.names
          })
        } else {
          $uwp = Resolve-UwpWatchRule ([string]$k.target) ([string]$k.title)
          if ($uwp) {
            [void]$resolved.Add(@{
              id         = [string]$k.id
              actionType = "launch_app"
              isCalc     = $false
              isUwp      = $true
              titleTerms = $uwp.titleTerms
              names      = $uwp.names
            })
          }
        }
      }
    }
  }
  $Script:WatchedKeys = @($resolved)
  $Script:LastStatusSig = ""
}

function Send-KeysStatusIfChanged($ws, [bool]$force) {
  if (-not $ws -or $ws.State -ne [System.Net.WebSockets.WebSocketState]::Open) { return }
  if ($Script:WatchedKeys.Count -eq 0) { return }

  try {
    $allProcs = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 })
    $fgWnd = [TfrWin32V5]::GetForegroundWindow()
    $fgPid = [TfrWin32V5]::GetForegroundPid()
    $hasUrlKeys = $false
    $hasUwpKeys = $false
    foreach ($wk in $Script:WatchedKeys) {
      if ($wk.actionType -eq "open_url") { $hasUrlKeys = $true }
      if ($wk.isUwp) { $hasUwpKeys = $true }
    }
    $browserWindows = if ($hasUrlKeys) { [TfrWin32V5]::GetBrowserWindows() } else { @() }
    $allAppWindows = if ($hasUwpKeys) { [TfrWin32V5]::GetAllAppWindows() } else { @() }

    $openKeys = New-Object System.Collections.ArrayList
    $focusedKeyId = ""

    foreach ($wk in $Script:WatchedKeys) {
      if ($wk.actionType -eq "open_url") {
        $matchWin = Find-MatchingBrowserWindow $wk.urlRule $browserWindows
        if ($matchWin) {
          [void]$openKeys.Add($wk.id)
          if (-not $focusedKeyId -and $matchWin.Hwnd -eq $fgWnd) {
            $focusedKeyId = $wk.id
          }
        }
        continue
      }

      $matched = @()
      if ($wk.isCalc) {
        $matched = @(
          $allProcs | Where-Object {
            $_.ProcessName -ieq 'ApplicationFrameHost' -and
            $_.MainWindowTitle -match '(?i)(Hesap Makinesi|Calculator)' -and
            [TfrWin32V5]::IsRealAppWindow($_.MainWindowHandle)
          }
        )
      } elseif ($wk.isUwp) {
        $uwpWins = @(Find-MatchingUwpWindows $allAppWindows $wk)
        if ($uwpWins.Count -gt 0) {
          [void]$openKeys.Add($wk.id)
          if (-not $focusedKeyId) {
            foreach ($uw in $uwpWins) {
              if ($uw.Hwnd -eq $fgWnd -or $uw.Pid -eq $fgPid) {
                $focusedKeyId = $wk.id
                break
              }
            }
          }
        }
        continue
      } else {
        $nameSet = $wk.names
        $matched = @(
          $allProcs | Where-Object {
            ($nameSet -contains $_.ProcessName.ToLowerInvariant()) -and
            [TfrWin32V5]::IsRealAppWindow($_.MainWindowHandle)
          }
        )
      }

      if ($matched.Count -gt 0) {
        [void]$openKeys.Add($wk.id)
        if (-not $focusedKeyId) {
          foreach ($m in $matched) {
            if ($m.Id -eq $fgPid -or $m.MainWindowHandle -eq $fgWnd) {
              $focusedKeyId = $wk.id
              break
            }
          }
        }
      }
    }

    $openArr = @($openKeys)
    $sig = ($openArr -join ',') + '|' + $focusedKeyId
    if ($force -or ($sig -ne $Script:LastStatusSig)) {
      $Script:LastStatusSig = $sig
      Send-WsJson $ws @{
        type         = "keys_status"
        openKeys     = $openArr
        focusedKeyId = $focusedKeyId
      }
    }
  } catch {}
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

      # Varsayilan olarak .lnk kisayolunu koru (MSI kisayollari, WorkingDirectory ve argumanlar bozulmaz)
      $resolvedPath = $lnk.FullName
      $appCat = "Uygulama"
      try {
        $sc = $shell.CreateShortcut($lnk.FullName)
        if (Test-ShortcutIsPwa $lnk.FullName $sc) {
          $appCat = "Web Uygulaması (PWA)"
          $resolvedPath = $lnk.FullName
        } elseif ($sc -and $sc.TargetPath -and ($sc.TargetPath -match '\.exe$') -and (Test-Path -LiteralPath $sc.TargetPath)) {
          $isMsiStub = ($sc.TargetPath -match '(?i)\\Windows\\Installer\\')
          $hasArgs = -not [string]::IsNullOrWhiteSpace($sc.Arguments)
          $exeDir = (Split-Path -Path $sc.TargetPath -Parent).TrimEnd('\')
          $workDir = ([string]$sc.WorkingDirectory).Trim().TrimEnd('\')
          $hasCustomWorkDir = ($workDir -and ($workDir -ine $exeDir))

          if (-not $isMsiStub -and -not $hasArgs -and -not $hasCustomWorkDir) {
            $resolvedPath = $sc.TargetPath
          }
        }
      } catch {}

      $seen[$key] = $true
      [void]$list.Add([PSCustomObject]@{
        name     = $baseName
        path     = $resolvedPath
        category = $appCat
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
          if ($init -and (Test-Path -LiteralPath $init -PathType Container)) {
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
            $dir = if (Test-Path -LiteralPath $init -PathType Container) { $init } else { Split-Path -Path $init -Parent }
            if ($dir -and (Test-Path -LiteralPath $dir -PathType Container)) {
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

# --- Acik Uygulama Penceresini Akilli Bul (UWP / Modern Windows + Klasik Win32) ---
function Find-AppProcesses([string]$exePath, [string]$titleHint) {
  # Hesap Makinesi (UWP): Gercek ust pencere ApplicationFrameHost icindedir (CalculatorApp ic penceresi hep cloaked)
  if ($exePath -match '(?i)\\calc\.exe$') {
    $uwpCalc = @(
      Get-Process -Name "ApplicationFrameHost" -ErrorAction SilentlyContinue |
      Where-Object {
        $_.MainWindowHandle -ne 0 -and
        $_.MainWindowTitle -match '(?i)(Hesap Makinesi|Calculator)' -and
        [TfrWin32V5]::IsRealAppWindow($_.MainWindowHandle)
      }
    )
    return @($uwpCalc)
  }

  $procNames = New-Object System.Collections.ArrayList
  if ($exePath -and ($exePath -match '\.exe$') -and ($exePath -notmatch '(?i)\\Windows\\Installer\\')) {
    $base = [System.IO.Path]::GetFileNameWithoutExtension($exePath)
    if ($base) { [void]$procNames.Add($base) }
    if ($base -ieq 'notepad') {
      [void]$procNames.Add('Notepad')
    }
  }

  $allProcs = @()
  foreach ($pn in ($procNames | Select-Object -Unique)) {
    $found = @(Get-Process -Name $pn -ErrorAction SilentlyContinue)
    if ($found.Count -gt 0) { $allProcs += $found }
  }

  return @($allProcs | Sort-Object Id -Unique)
}

# --- Guvenli ShellExecute Baslatici (WorkingDirectory + .lnk + UAC Destekli) ---
function Start-SafeShellTarget([string]$filePath, [string]$workingDir, [string]$arguments, [string]$winStyle) {
  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = $filePath
  $psi.UseShellExecute = $true
  if ($arguments) {
    $psi.Arguments = $arguments
  }
  if ($workingDir -and (Test-Path -LiteralPath $workingDir -PathType Container)) {
    $psi.WorkingDirectory = $workingDir
  }
  # NOT: CorelDRAW / Adobe / CAD / Electron uygulamalarinda Startup WindowStyle=Maximized
  # splash screen ve Direct2D/WebView yuzeyini siyaha dusurebilir; bu yuzden ilk acilista
  # yalnizca Minimized acikca uygulanir, Normal/Maximized icin Windows'un dogal acilisi kullanilir.
  if ($winStyle -eq 'minimized') {
    $psi.WindowStyle = [System.Diagnostics.ProcessWindowStyle]::Minimized
  } else {
    $psi.WindowStyle = [System.Diagnostics.ProcessWindowStyle]::Normal
  }

  return [System.Diagnostics.Process]::Start($psi)
}

# --- Guvenli Aksiyon Calistirici ---
function Invoke-DeckAction($msg) {
  $actionType = [string]$msg.actionType
  $target = ([string]$msg.target).Trim().Trim('"')
  $title = [string]$msg.title
  $winStyle = [string]$msg.windowStyle
  if (-not $winStyle) { $winStyle = "normal" }

  try {
    switch ($actionType) {
      'launch_app' {
        if ([string]::IsNullOrWhiteSpace($target)) {
          return @{ ok = $false; message = "Uygulama yolu bos." }
        }

        $isRooted = [System.IO.Path]::IsPathRooted($target)
        if ($isRooted -and -not (Test-Path -LiteralPath $target)) {
          Write-AgentLog "WARN" "Dosya bulunamadi: $target"
          return @{ ok = $false; message = "Uygulama dosyasi bulunamadi: $target" }
        }

        # 0.5) Microsoft Store (UWP / MSIX) kisayolu veya shell:AppsFolder ise EnumWindows ile akilli pencere takibi uygula
        $uwpRule = Resolve-UwpWatchRule $target $title
        if ($uwpRule) {
          $allAppWins = [TfrWin32V5]::GetAllAppWindows()
          $uwpWins = @(Find-MatchingUwpWindows $allAppWins $uwpRule)
          if ($uwpWins.Count -gt 0) {
            $hWnd = $uwpWins[0].Hwnd
            $wPid = $uwpWins[0].Pid
            $fgWnd = [TfrWin32V5]::GetForegroundWindow()
            $fgPid = [TfrWin32V5]::GetForegroundPid()
            if (($hWnd -eq $fgWnd -or $wPid -eq $fgPid) -and -not [TfrWin32V5]::IsIconic($hWnd)) {
              [TfrWin32V5]::MinimizeUwpWindow($hWnd) | Out-Null
              return @{ ok = $true; message = "$title simge durumuna kucultuldu." }
            }
            $wantMax = ($winStyle -eq 'maximized')
            [TfrWin32V5]::ForceForeground($hWnd, $wantMax) | Out-Null
            $modeTxt = if ($wantMax) { "tam ekrana" } else { "one" }
            return @{ ok = $true; message = "$title $modeTxt getirildi." }
          }
          Write-AgentLog "INFO" "Store/UWP uygulamasi baslatiliyor: '$target' | Style: $winStyle"
          Start-SafeShellTarget -filePath $target -workingDir "" -arguments "" -winStyle $winStyle | Out-Null
          return @{ ok = $true; message = "Uygulama baslatildi: $title" }
        }

        # 0) Chrome/Edge/Firefox yuklu Web Uygulamasi (PWA .lnk) ise akilli tarayici penceresi takibi uygula
        $pwaRule = Resolve-PwaRuleFromShortcut $target $title
        if ($pwaRule) {
          $browserWindows = [TfrWin32V5]::GetBrowserWindows()
          $matchWin = Find-MatchingBrowserWindow $pwaRule $browserWindows
          if ($matchWin) {
            $hWnd = $matchWin.Hwnd
            $fgWnd = [TfrWin32V5]::GetForegroundWindow()
            if ($hWnd -eq $fgWnd -and -not [TfrWin32V5]::IsIconic($hWnd)) {
              [TfrWin32V5]::MinimizeWindow($hWnd) | Out-Null
              return @{ ok = $true; message = "$title simge durumuna kucultuldu." }
            }
            $wantMax = ($winStyle -eq 'maximized')
            [TfrWin32V5]::ForceForeground($hWnd, $wantMax) | Out-Null
            $modeTxt = if ($wantMax) { "tam ekrana" } else { "one" }
            return @{ ok = $true; message = "$title $modeTxt getirildi." }
          }

          $launchKey = $pwaRule.urlKey
          if ($Script:RecentLaunches.ContainsKey($launchKey)) {
            $elapsed = ((Get-Date) - $Script:RecentLaunches[$launchKey]).TotalSeconds
            if ($elapsed -lt 2.5) {
              return @{ ok = $true; message = "$title zaten baslatiliyor..." }
            }
          }
          $Script:RecentLaunches[$launchKey] = Get-Date

          $beforeHwnds = @{}
          foreach ($bw in $browserWindows) { $beforeHwnds[$bw.Hwnd.ToInt64()] = $true }
          Write-AgentLog "INFO" "PWA baslatiliyor: '$target' | Style: $winStyle"
          Start-SafeShellTarget -filePath $target -workingDir "" -arguments "" -winStyle $winStyle | Out-Null

          $capturedHwnd = [IntPtr]::Zero
          for ($i = 0; $i -lt 8; $i++) {
            Start-Sleep -Milliseconds 150
            $afterWins = [TfrWin32V5]::GetBrowserWindows()
            foreach ($aw in $afterWins) {
              if (-not $beforeHwnds.ContainsKey($aw.Hwnd.ToInt64()) -and (Test-BrowserWindowIsApp $aw.Title)) {
                $capturedHwnd = $aw.Hwnd
                break
              }
            }
            if ($capturedHwnd -ne [IntPtr]::Zero) { break }
            $byRule = Find-MatchingBrowserWindow $pwaRule $afterWins
            if ($byRule -and (Test-BrowserWindowIsApp $byRule.Title)) {
              $capturedHwnd = $byRule.Hwnd
              break
            }
          }
          if ($capturedHwnd -ne [IntPtr]::Zero) {
            $Script:LaunchedUrlWindows[$pwaRule.urlKey] = $capturedHwnd
            if ($winStyle -eq 'maximized') {
              [TfrWin32V5]::ForceForeground($capturedHwnd, $true) | Out-Null
            }
          }
          return @{ ok = $true; message = "$title (PWA) baslatildi." }
        }

        # .lnk kisayolu ise hedef exe ve WorkingDirectory bilgisini oku (MSI kisayollarini bozmadan)
        $launchPath = $target
        $exePath = $target
        $workDir = ""
        $isShortcut = ($target -match '(?i)\.lnk$')

        if ($isShortcut -and (Test-Path -LiteralPath $target)) {
          try {
            $wsh = New-Object -ComObject WScript.Shell
            $sc = $wsh.CreateShortcut($target)
            if ($sc) {
              if ($sc.WorkingDirectory -and (Test-Path -LiteralPath $sc.WorkingDirectory -PathType Container)) {
                $workDir = $sc.WorkingDirectory
              }
              if ($sc.TargetPath -and ($sc.TargetPath -match '(?i)\.exe$') -and ($sc.TargetPath -notmatch '(?i)\\Windows\\Installer\\')) {
                $exePath = $sc.TargetPath
                if (-not $workDir) {
                  $parent = Split-Path -Path $sc.TargetPath -Parent
                  if ($parent -and (Test-Path -LiteralPath $parent -PathType Container)) {
                    $workDir = $parent
                  }
                }
              }
            }
          } catch {}
        } elseif ($isRooted) {
          $parent = Split-Path -Path $target -Parent
          if ($parent -and (Test-Path -LiteralPath $parent -PathType Container)) {
            $workDir = $parent
          }
        }

        # 1) Uygulama zaten calisiyor mu kontrol et
        $allProcs = Find-AppProcesses $exePath $title
        if ($allProcs.Count -gt 0) {
          $windowProcs = @(
            $allProcs |
            Where-Object { $_.MainWindowHandle -ne 0 -and [TfrWin32V5]::IsRealAppWindow($_.MainWindowHandle) } |
            Sort-Object -Property @{ Expression = { if ([string]::IsNullOrWhiteSpace($_.MainWindowTitle)) { 1 } else { 0 } } }
          )

          if ($windowProcs.Count -gt 0) {
            $fgPid = [TfrWin32V5]::GetForegroundPid()
            $fgMatch = $windowProcs | Where-Object { $_.Id -eq $fgPid } | Select-Object -First 1
            $targetProc = if ($fgMatch) { $fgMatch } else { $windowProcs[0] }
            $hWnd = $targetProc.MainWindowHandle

            # a) Zaten ekranda aktifse -> simge durumuna kucult
            if ($fgMatch -and -not [TfrWin32V5]::IsIconic($hWnd)) {
              $minOk = [TfrWin32V5]::MinimizeWindow($hWnd)
              if (-not $minOk -and -not [TfrWin32V5]::IsIconic($hWnd)) {
                return @{ ok = $true; message = "$title yonetici yetkisiyle calistigi icin simgeye alinamadi." }
              }
              return @{ ok = $true; message = "$title simge durumuna kucultuldu." }
            }

            # b) Arka planda veya simge durumundaysa -> guvenli one getir (windowStyle ayarini koru)
            $wantMax = ($winStyle -eq 'maximized')
            [TfrWin32V5]::ForceForeground($hWnd, $wantMax) | Out-Null
            $modeTxt = if ($wantMax) { "tam ekrana" } else { "one" }
            return @{ ok = $true; message = "$title $modeTxt getirildi." }
          }

          # c) Surec yeni basladiysa (or. CorelDRAW acilis / splash ekrani) ikinci kopyayi ASLA baslatma!
          $recentlyStarted = $false
          $now = Get-Date
          foreach ($p in $allProcs) {
            try {
              if (($now - $p.StartTime).TotalSeconds -lt 18) {
                $recentlyStarted = $true
                break
              }
            } catch {}
          }
          if ($recentlyStarted) {
            return @{ ok = $true; message = "$title aciliyor, lutfen bekleyin..." }
          }
        }

        # 2) Cift tiklama / 2.5 sn kilit korumasi (ayni uygulamayi arka arkaya iki kez acip cokertmeyi onler)
        $launchKey = $launchPath.ToLowerInvariant()
        if ($Script:RecentLaunches.ContainsKey($launchKey)) {
          $elapsed = ((Get-Date) - $Script:RecentLaunches[$launchKey]).TotalSeconds
          if ($elapsed -lt 2.5) {
            return @{ ok = $true; message = "$title zaten baslatiliyor..." }
          }
        }
        $Script:RecentLaunches[$launchKey] = Get-Date

        # 3) Explorer ile cift tiklama ile birebir ayni sekilde (UseShellExecute + WorkingDirectory) baslat
        Write-AgentLog "INFO" "Baslatiliyor: '$launchPath' | WorkDir: '$workDir' | Style: $winStyle"
        Start-SafeShellTarget -filePath $launchPath -workingDir $workDir -arguments "" -winStyle $winStyle | Out-Null
        return @{ ok = $true; message = "$title baslatildi." }
      }
      'open_folder' {
        if ([string]::IsNullOrWhiteSpace($target)) {
          return @{ ok = $false; message = "Klasor yolu bos." }
        }
        if (-not (Test-Path -LiteralPath $target)) {
          return @{ ok = $false; message = "Klasor bulunamadi: $target" }
        }
        Start-SafeShellTarget -filePath "explorer.exe" -workingDir $target -arguments "`"$target`"" -winStyle $winStyle | Out-Null
        return @{ ok = $true; message = "Klasor acildi: $title" }
      }
      'open_url' {
        if ($target -notmatch '^https?://') {
          return @{ ok = $false; message = "Gecersiz URL (yalnizca http/https)." }
        }

        $urlRule = Get-UrlMatchRule $target $title
        $browserWindows = [TfrWin32V5]::GetBrowserWindows()
        $matchWin = Find-MatchingBrowserWindow $urlRule $browserWindows

        # 1) Site zaten aciksa (Chrome --app penceresi veya normal tarayici sekmesi) -> akilli toggle
        if ($matchWin) {
          $hWnd = $matchWin.Hwnd
          $fgWnd = [TfrWin32V5]::GetForegroundWindow()
          if ($hWnd -eq $fgWnd -and -not [TfrWin32V5]::IsIconic($hWnd)) {
            [TfrWin32V5]::MinimizeWindow($hWnd) | Out-Null
            return @{ ok = $true; message = "$title simge durumuna kucultuldu." }
          }
          $wantMax = ($winStyle -eq 'maximized')
          [TfrWin32V5]::ForceForeground($hWnd, $wantMax) | Out-Null
          $modeTxt = if ($wantMax) { "tam ekrana" } else { "one" }
          return @{ ok = $true; message = "$title $modeTxt getirildi." }
        }

        # 2) Cift tiklama korumasi (2.5 sn)
        $launchKey = "url:" + $urlRule.urlKey
        if ($Script:RecentLaunches.ContainsKey($launchKey)) {
          $elapsed = ((Get-Date) - $Script:RecentLaunches[$launchKey]).TotalSeconds
          if ($elapsed -lt 2.5) {
            return @{ ok = $true; message = "$title zaten aciliyor..." }
          }
        }
        $Script:RecentLaunches[$launchKey] = Get-Date

        # 3) Chrome/Edge/Brave --app penceresiyle ac (tekil web uygulamasi, tekrar sekme acmaz)
        $chromiumExe = Find-ChromiumBrowserExe
        if ($chromiumExe) {
          $beforeHwnds = @{}
          foreach ($bw in $browserWindows) { $beforeHwnds[$bw.Hwnd.ToInt64()] = $true }

          Write-AgentLog "INFO" "Web uygulamasi aciliyor: '$target' | Browser: '$chromiumExe' | Style: $winStyle"
          Start-SafeShellTarget -filePath $chromiumExe -workingDir "" -arguments "--app=`"$target`"" -winStyle $winStyle | Out-Null

          # Yeni acilan --app penceresinin HWND'sini yakala ve takip et
          $capturedHwnd = [IntPtr]::Zero
          for ($i = 0; $i -lt 8; $i++) {
            Start-Sleep -Milliseconds 150
            $afterWins = [TfrWin32V5]::GetBrowserWindows()
            foreach ($aw in $afterWins) {
              if (-not $beforeHwnds.ContainsKey($aw.Hwnd.ToInt64())) {
                if (Test-BrowserWindowIsApp $aw.Title) {
                  $capturedHwnd = $aw.Hwnd
                  break
                }
              }
            }
            if ($capturedHwnd -ne [IntPtr]::Zero) { break }
            $byRule = Find-MatchingBrowserWindow $urlRule $afterWins
            if ($byRule -and (Test-BrowserWindowIsApp $byRule.Title)) {
              $capturedHwnd = $byRule.Hwnd
              break
            }
          }

          if ($capturedHwnd -ne [IntPtr]::Zero) {
            $Script:LaunchedUrlWindows[$urlRule.urlKey] = $capturedHwnd
            if ($winStyle -eq 'maximized') {
              [TfrWin32V5]::ForceForeground($capturedHwnd, $true) | Out-Null
            }
          }
          return @{ ok = $true; message = "$title web uygulamasi olarak acildi." }
        }

        # Yedek: Chromium tarayici yoksa varsayilan tarayici ile ac
        Start-SafeShellTarget -filePath $target -workingDir "" -arguments "" -winStyle $winStyle | Out-Null
        return @{ ok = $true; message = "Web adresi acildi: $title" }
      }
      'media_key' {
        switch ($target) {
          'play_pause' { [TfrWin32V5]::TapKey(0xB3, 1); return @{ ok = $true; message = "Oynat / Duraklat" } }
          'next'       { [TfrWin32V5]::TapKey(0xB0, 1); return @{ ok = $true; message = "Sonraki parca" } }
          'prev'       { [TfrWin32V5]::TapKey(0xB1, 1); return @{ ok = $true; message = "Onceki parca" } }
          'vol_up'     { [TfrWin32V5]::TapKey(0xAF, 3); return @{ ok = $true; message = "Ses artirildi" } }
          'vol_down'   { [TfrWin32V5]::TapKey(0xAE, 3); return @{ ok = $true; message = "Ses azaltildi" } }
          'mute'       { [TfrWin32V5]::TapKey(0xAD, 1); return @{ ok = $true; message = "Sessize alindi / acildi" } }
          default      { return @{ ok = $false; message = "Bilinmeyen medya tusu: $target" } }
        }
      }
      'hotkey' {
        return Invoke-HotkeyString $target
      }
      'text_snippet' {
        $snippet = [string]$target
        if (-not $snippet) { return @{ ok = $false; message = "Yazdirilacak metin bos." } }
        if ($snippet.Length -le 120 -and $snippet -notmatch "[\r\n]") {
          [TfrWin32V5]::SendTextUnicode($snippet)
          return @{ ok = $true; message = "Metin yazdirildi." }
        }
        try {
          Set-Clipboard -Value $snippet
          Start-Sleep -Milliseconds 40
          [TfrWin32V5]::SendHotkey(@([byte]0x11), [byte]0x56)
          return @{ ok = $true; message = "Metin yapistirildi." }
        } catch {
          [TfrWin32V5]::SendTextUnicode(($snippet -replace "\r?\n", " "))
          return @{ ok = $true; message = "Metin yazdirildi." }
        }
      }
      'system_control' {
        switch ($target) {
          'lock_screen' {
            [TfrWin32V5]::LockWorkStation() | Out-Null
            return @{ ok = $true; message = "Ekran kilitlendi." }
          }
          'display_off' {
            [TfrWin32V5]::TurnOffMonitor()
            return @{ ok = $true; message = "Monitor kapatildi (fare/klavye ile uyanir)." }
          }
          'sleep' {
            [TfrWin32V5]::SleepSystem() | Out-Null
            return @{ ok = $true; message = "Bilgisayar uyku moduna alindi." }
          }
          'restart' {
            Start-Process -FilePath "shutdown.exe" -ArgumentList "/r /t 0" -WindowStyle Hidden
            return @{ ok = $true; message = "Bilgisayar yeniden baslatiliyor..." }
          }
          'shutdown' {
            Start-Process -FilePath "shutdown.exe" -ArgumentList "/s /t 0" -WindowStyle Hidden
            return @{ ok = $true; message = "Bilgisayar kapatiliyor..." }
          }
          'sign_out' {
            Start-Process -FilePath "shutdown.exe" -ArgumentList "/l" -WindowStyle Hidden
            return @{ ok = $true; message = "Windows oturumu kapatiliyor..." }
          }
          'screenshot' {
            [TfrWin32V5]::SendHotkey(@([byte]0x5B, [byte]0x10), [byte]0x53)
            return @{ ok = $true; message = "Ekran goruntusu araci (Win+Shift+S) acildi." }
          }
          'print_screen' {
            [TfrWin32V5]::TapKey(0x2C, 1)
            return @{ ok = $true; message = "PrintScreen (PrtSc) tusu gonderildi." }
          }
          'show_desktop' {
            [TfrWin32V5]::SendHotkey(@([byte]0x5B), [byte]0x44)
            return @{ ok = $true; message = "Masaustu gosterildi (Win+D)." }
          }
          default {
            return @{ ok = $false; message = "Bilinmeyen sistem kontrolu: $target" }
          }
        }
      }
      'lock_screen' {
        [TfrWin32V5]::LockWorkStation() | Out-Null
        return @{ ok = $true; message = "Ekran kilitlendi." }
      }
      default {
        return @{ ok = $false; message = "Desteklenmeyen aksiyon: $actionType" }
      }
    }
  } catch {
    $errMsg = $_.Exception.Message
    Write-AgentLog "ERROR" "[$actionType] $title ($target) -> $errMsg"
    return @{ ok = $false; message = $errMsg }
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
Write-Host " TEK FIKIR - IOT STREAM DECK PC AJANI v1.7 ($PcName)" -ForegroundColor Cyan
Write-Host " Sunucu: $ServerUrl" -ForegroundColor Gray
Write-Host " Log   : $LogFile" -ForegroundColor DarkGray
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
    Write-AgentLog "INFO" "Sunucuya baglandi ($ServerUrl)"

    $apps = Get-StartMenuApps
    Send-WsJson $ws @{
      type         = "hello"
      hostname     = $env:COMPUTERNAME
      agentVersion = "1.7"
      capabilities = @("browse_path", "window_style", "toggle_minimize", "force_foreground", "safe_workdir", "app_status", "web_app_window", "pwa_discovery", "hotkey", "system_control", "text_snippet", "print_screen")
      apps         = $apps
    }
    Write-Host "[$(Get-Date -Format 'HH:mm:ss')] $($apps.Count) uygulama sunucuya bildirildi." -ForegroundColor DarkCyan

    $Script:LastStatusSig = ""
    $Script:NextStatusCheck = (Get-Date).AddMilliseconds(500)
    $recvBuf = New-Object byte[] 65536
    while ($ws.State -eq [System.Net.WebSockets.WebSocketState]::Open) {
      $ms = New-Object System.IO.MemoryStream
      do {
        $seg = New-Object System.ArraySegment[byte] -ArgumentList @(,$recvBuf)
        $recvTask = $ws.ReceiveAsync($seg, [System.Threading.CancellationToken]::None)
        while (-not $recvTask.IsCompleted) {
          if ($recvTask.Wait(200)) { break }
          if ($ws.State -ne [System.Net.WebSockets.WebSocketState]::Open) { break }
          if ($Script:WatchedKeys.Count -gt 0 -and (Get-Date) -ge $Script:NextStatusCheck) {
            Send-KeysStatusIfChanged $ws $false
            $Script:NextStatusCheck = (Get-Date).AddMilliseconds(1000)
          }
        }
        $res = $recvTask.GetAwaiter().GetResult()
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

      if ($msg.type -eq "watch_keys") {
        Set-WatchedKeys $msg.keys
        Send-KeysStatusIfChanged $ws $true
        $Script:NextStatusCheck = (Get-Date).AddMilliseconds(1000)
      } elseif ($msg.type -eq "rescan_apps") {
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
        if ($msg.actionType -eq "launch_app" -or $msg.actionType -eq "open_url") {
          $Script:NextStatusCheck = (Get-Date).AddMilliseconds(350)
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

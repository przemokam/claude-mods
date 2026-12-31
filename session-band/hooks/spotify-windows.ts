// The Spotify app on Windows, driven through what Windows itself offers, with the app's own login:
// its media controls (the ones behind the keyboard's play key) for the state, play, pause and skip,
// the volume mixer for the app's volume, and spotify: links to open a playlist. A link opens its
// page without playing it (tried on 2026-12-31, also with `:play` added).
//
// Windows PowerShell 5.1 (powershell.exe), since PowerShell 7 cannot load these Windows types.

const CONTROLS = `
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask=[System.WindowsRuntimeSystemExtensions].GetMethods()|Where-Object{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'}|Select-Object -First 1
function Wait-Op($op,$type){$t=$asTask.MakeGenericMethod($type).Invoke($null,@($op));$null=$t.Wait(4000);$t.Result}
$manager=[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime]
$media=[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties,Windows.Media.Control,ContentType=WindowsRuntime]
function Get-Spotify{(Wait-Op ($manager::RequestAsync()) $manager).GetSessions()|Where-Object{$_.SourceAppUserModelId -like '*Spotify*'}|Select-Object -First 1}
$app=Get-Spotify
`

// Prints `off`, or state, artist and title with tabs between them.
export const STATE_SCRIPT = `${CONTROLS}
if(-not $app){'off';exit}
$song=Wait-Op ($app.TryGetMediaPropertiesAsync()) $media
([string]$app.GetPlaybackInfo().PlaybackStatus).ToLower()+[char]9+$song.Artist+[char]9+$song.Title
`

export type WindowsControl = 'TryPlayAsync' | 'TryPauseAsync' | 'TryTogglePlayPauseAsync' | 'TrySkipNextAsync' | 'TrySkipPreviousAsync'

// Play opens the app when it is closed, and waits for it; the others leave a closed app closed.
export function controlScript(control: WindowsControl): string {
  const open = `if(-not $app){Start-Process 'spotify:';for($i=0;$i -lt 16 -and -not $app;$i++){Start-Sleep -Milliseconds 500;$app=Get-Spotify}}`
  return `${CONTROLS}
${control === 'TryPlayAsync' || control === 'TryTogglePlayPauseAsync' ? open : ''}
if($app){$null=Wait-Op ($app.${control}()) ([bool])}
`
}

// The link is built from a playlist id, a matched Spotify link or encodeURIComponent, which leaves
// only the single quote to close the string.
export function openScript(uri: string): string {
  return `Start-Process '${uri.replaceAll("'", '%27')}'`
}

// Moves Spotify's own slider in the Windows volume mixer and prints where it is now, 0-100, or
// nothing when Spotify has not played since it was opened.
export function volumeScript(delta: number): string {
  return `$ErrorActionPreference='Stop'
Add-Type -TypeDefinition @'
using System;using System.Diagnostics;using System.Runtime.InteropServices;
[ComImport,Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class DeviceEnumerator{}
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IDevices{int EnumAudioEndpoints(int f,int m,out IntPtr d);int GetDefaultAudioEndpoint(int f,int r,out IDevice d);}
[Guid("D666063F-1587-4E43-81F1-B948E807363F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IDevice{int Activate(ref Guid i,int c,IntPtr p,[MarshalAs(UnmanagedType.IUnknown)] out object o);}
[Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IManager{int A(IntPtr g,int f,out IntPtr c);int B(IntPtr g,int f,out IntPtr v);int GetSessionEnumerator(out ISessions s);}
[Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface ISessions{int GetCount(out int n);int GetSession(int i,[MarshalAs(UnmanagedType.IUnknown)] out object s);}
[Guid("BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IControl{int A(out int s);int B(out IntPtr n);int C(IntPtr n,IntPtr g);int D(out IntPtr n);int E(IntPtr n,IntPtr g);int F(out Guid g);int G(IntPtr g,IntPtr c);int H(IntPtr n);int I(IntPtr n);int J(out IntPtr s);int K(out IntPtr s);int GetProcessId(out uint p);}
[Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IVolume{int SetMasterVolume(float v,ref Guid g);int GetMasterVolume(out float v);}
public static class Mixer{public static int Move(string app,float delta){
IDevice d;((IDevices)new DeviceEnumerator()).GetDefaultAudioEndpoint(0,1,out d);
Guid id=typeof(IManager).GUID,none=Guid.Empty;object o;d.Activate(ref id,23,IntPtr.Zero,out o);
ISessions all;((IManager)o).GetSessionEnumerator(out all);int n;all.GetCount(out n);float level=-1;
for(int i=0;i<n;i++){object s;all.GetSession(i,out s);uint p;((IControl)s).GetProcessId(out p);string name="";try{name=Process.GetProcessById((int)p).ProcessName;}catch{}
if(!name.Equals(app,StringComparison.OrdinalIgnoreCase))continue;var v=(IVolume)s;if(level<0){float now;v.GetMasterVolume(out now);level=Math.Max(0f,Math.Min(1f,now+delta));}v.SetMasterVolume(level,ref none);}
return level<0?-1:(int)Math.Round(level*100);}}
'@
$level=[Mixer]::Move('Spotify',${(delta / 100).toFixed(2)})
if($level -ge 0){$level}
`
}

export const powershell = (script: string): string[] => ['powershell.exe', '-NoProfile', '-NonInteractive', '-Command', script]

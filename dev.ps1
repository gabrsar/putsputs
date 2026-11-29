[CmdletBinding(DefaultParameterSetName='Start')]
param(
  [Parameter(ParameterSetName='Restart')][switch]$Restart,
  [Parameter(ParameterSetName='Stop')][switch]$Stop,
  [Parameter(ParameterSetName='Status')][switch]$Status,
  [Parameter(ParameterSetName='Start')][Parameter(ParameterSetName='Restart')][switch]$Open
)
$ErrorActionPreference = 'Stop'
$projectRoot = [IO.Path]::GetFullPath($PSScriptRoot)
$serverPath = Join-Path $projectRoot 'dev-server.py'
$url = 'http://localhost:7777/'
$serverCommandPattern = '(?i)^\s*(?:"[^"]+"|[^\s]+)\s+"' + [regex]::Escape($serverPath) + '"\s*$'

function Get-ProjectServers {
  @(Get-CimInstance Win32_Process -Filter "Name = 'python.exe' OR Name = 'pythonw.exe'" | Where-Object {
    $_.CommandLine -and $_.CommandLine -match $serverCommandPattern
  })
}
function Get-Health {
  try {
    # A short timeout also works on Windows PowerShell 5.1.
    $request = [Net.HttpWebRequest]::Create('http://127.0.0.1:7777/__putsputs_health__')
    $request.Proxy = $null; $request.Timeout = 1500
    $response = $request.GetResponse()
    try {
      $reader = New-Object IO.StreamReader($response.GetResponseStream())
      try { $health = $reader.ReadToEnd() | ConvertFrom-Json } finally { $reader.Dispose() }
    } finally { $response.Dispose() }
    if ($health.project -eq 'putsputs' -and $health.port -eq 7777 -and $health.root -eq $projectRoot) { return $health }
  } catch { return $null }
  return $null
}
function Stop-ProjectServers {
  foreach ($server in @(Get-ProjectServers)) {
    # Recheck ownership immediately before stopping; stale PIDs are never trusted.
    $current = Get-CimInstance Win32_Process -Filter "ProcessId = $($server.ProcessId)"
    if ($current -and $current.CommandLine -match $serverCommandPattern) {
      Stop-Process -Id $current.ProcessId -ErrorAction Stop
      Wait-Process -Id $current.ProcessId -Timeout 5 -ErrorAction SilentlyContinue
    }
  }
}
# Serialize concurrent invocations from terminals, shortcuts and other agents.
$sha = [Security.Cryptography.SHA256]::Create()
try { $key = ([BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($projectRoot.ToLowerInvariant())))).Replace('-','').Substring(0,16) }
finally { $sha.Dispose() }
$mutex = New-Object Threading.Mutex($false, "Local\PutsPutsDev$key")
$locked = $false
try {
  try { $locked = $mutex.WaitOne(15000) } catch [Threading.AbandonedMutexException] { $locked = $true }
  if (!$locked) { throw 'Another PutsPuts management command is still running. Try again.' }
  $servers = @(Get-ProjectServers)
  $health = Get-Health
  $healthy = $health -and @($servers | Where-Object { $_.ProcessId -eq $health.pid }).Count -eq 1
  if ($Status) {
    $state = if ($healthy -and $servers.Count -eq 1) { 'Healthy' } elseif ($servers.Count) { 'Unhealthy' } else { 'Stopped' }
    [pscustomobject]@{ URL=$url; PID=($servers.ProcessId -join ','); State=$state; Instances=$servers.Count; Project=$projectRoot }
    return
  }
  if ($Stop -or $Restart -or !$healthy -or $servers.Count -ne 1) {
    Stop-ProjectServers
    $healthy = $false
  }
  if ($Stop) { Write-Host "PutsPuts stopped. $url"; return }
  if (!$healthy) {
    # Refuse an occupied port, including an unrelated service. No fallback.
    $probe = New-Object Net.Sockets.TcpClient
    try { $probe.Connect('127.0.0.1',7777); $occupied = $probe.Connected }
    catch { $occupied = $false }
    finally { $probe.Dispose() }
    if ($occupied) { throw 'Port 7777 is occupied by another service. Nothing was stopped; no fallback port will be used.' }
    $python = (Get-Command python -ErrorAction Stop).Source
    $logDirectory = Join-Path $projectRoot '.dev'
    New-Item -ItemType Directory -Path $logDirectory -Force | Out-Null
    $process = Start-Process -FilePath $python -ArgumentList ('"' + $serverPath + '"') -WorkingDirectory $projectRoot -WindowStyle Hidden -PassThru
    for ($attempt=0; $attempt -lt 40; $attempt++) {
      Start-Sleep -Milliseconds 150
      $process.Refresh()
      if ($process.HasExited) { throw "PutsPuts server exited. See $logDirectory/server-error.log" }
      $health = Get-Health
      if ($health -and $health.pid -eq $process.Id) { $healthy = $true; break }
    }
    if (!$healthy) { Stop-ProjectServers; throw 'PutsPuts failed its health check on port 7777.' }
  }
  Write-Host "PutsPuts healthy | $url | PID $($health.pid)"
  if ($Open) {
    $chrome = Join-Path $env:ProgramFiles 'Google/Chrome/Application/chrome.exe'
    if (Test-Path -LiteralPath $chrome) { Start-Process -FilePath $chrome -ArgumentList $url }
    else { Start-Process $url }
  }
} finally {
  if ($locked) { $mutex.ReleaseMutex() }
  $mutex.Dispose()
}

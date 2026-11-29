# Recreate the five user-requested shortcuts using absolute paths.
[CmdletBinding()]
param()
$ErrorActionPreference='Stop'
$projectRoot=$PSScriptRoot
$manager=Join-Path $projectRoot 'dev.ps1'
$desktop=[Environment]::GetFolderPath('Desktop')
$shellPath=Join-Path $env:SystemRoot 'System32/WindowsPowerShell/v1.0/powershell.exe'
# Resolve installed WebStorm without pinning a version-specific directory.
$candidates=@()
$command=Get-Command webstorm64.exe -ErrorAction SilentlyContinue
if($command){$candidates+=$command.Source}
$candidates+=Join-Path $env:LOCALAPPDATA 'Programs/WebStorm/bin/webstorm64.exe'
foreach($base in @((Join-Path $env:LOCALAPPDATA 'JetBrains/Toolbox/apps'),(Join-Path $env:ProgramFiles 'JetBrains'))){
 if(Test-Path -LiteralPath $base){$candidates+=@(Get-ChildItem -LiteralPath $base -Filter webstorm64.exe -Recurse -File -ErrorAction SilentlyContinue | Select-Object -ExpandProperty FullName)}
}
foreach($registry in @('HKCU:/Software/Microsoft/Windows/CurrentVersion/Uninstall/*','HKLM:/Software/Microsoft/Windows/CurrentVersion/Uninstall/*','HKLM:/Software/WOW6432Node/Microsoft/Windows/CurrentVersion/Uninstall/*')){
 foreach($entry in @(Get-ItemProperty $registry -ErrorAction SilentlyContinue | Where-Object {$_.DisplayName -like '*WebStorm*' -and $_.InstallLocation})){
  $candidates+=Join-Path $entry.InstallLocation 'bin/webstorm64.exe'
 }
}
$webstorm=@($candidates | Where-Object {Test-Path -LiteralPath $_ -PathType Leaf} | Select-Object -Unique)[0]
if(!$webstorm){throw 'WebStorm installation not found. Install WebStorm and rerun this script.'}
$wsh=New-Object -ComObject WScript.Shell
$common='-NoProfile -ExecutionPolicy Bypass -File "'+$manager+'"'
$entries=@(
 @{Name='PutsPuts - Start';Target=$shellPath;Arguments=$common},
 @{Name='PutsPuts - Restart';Target=$shellPath;Arguments=$common+' -Restart'},
 @{Name='PutsPuts - Stop';Target=$shellPath;Arguments=$common+' -Stop'},
 @{Name='PutsPuts - WebStorm';Target=$webstorm;Arguments='"'+$projectRoot+'"'},
 @{Name='PutsPuts - Browser';Target=$shellPath;Arguments=$common+' -Open'}
)
foreach($entry in $entries){
 $path=Join-Path $desktop ($entry.Name+'.lnk')
 $shortcut=$wsh.CreateShortcut($path)
 $shortcut.TargetPath=$entry.Target;$shortcut.Arguments=$entry.Arguments
 $shortcut.WorkingDirectory=$projectRoot;$shortcut.Description='Official PutsPuts | http://localhost:7777/'
 $shortcut.WindowStyle=if($entry.Name -eq 'PutsPuts - WebStorm'){1}else{7}
 $shortcut.Save()
 $check=$wsh.CreateShortcut($path)
 if(!(Test-Path -LiteralPath $check.TargetPath) -or $check.Arguments -ne $entry.Arguments){throw "Shortcut validation failed: $path"}
 [pscustomobject]@{Name=$entry.Name;Path=$path;Target=$check.TargetPath;Arguments=$check.Arguments}
}

# Compatibility entry point; the shared dev manager owns the only server.
param([switch]$NoBrowser)
if ($NoBrowser) { & "$PSScriptRoot/dev.ps1" } else { & "$PSScriptRoot/dev.ps1" -Open }

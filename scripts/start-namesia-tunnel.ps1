param(
    [string]$TunnelClientPath = (Join-Path $env:USERPROFILE "Downloads\tunnel-client-v0.0.22-windows-amd64\tunnel-client.exe"),
    [string]$Profile = "namesia-local"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $TunnelClientPath -PathType Leaf)) {
    throw "Exécutable tunnel-client introuvable : $TunnelClientPath"
}

Write-Host "Namesia MCP — démarrage du tunnel ($Profile)" -ForegroundColor Cyan
Write-Host "Format compact : heure, niveau, événement et contexte utile. Ctrl+C arrête le tunnel." -ForegroundColor DarkGray
Write-Host ""

& $TunnelClientPath run --profile $Profile --log.format json 2>&1 | ForEach-Object {
    $line = [string]$_
    $level = "INFO"
    $message = $line
    $timestamp = Get-Date -Format "HH:mm:ss.fff"
    $details = ""

    try {
        $event = $line | ConvertFrom-Json -ErrorAction Stop
        if ($event.timestamp) { $timestamp = ([DateTimeOffset]::Parse([string]$event.timestamp)).ToLocalTime().ToString("HH:mm:ss.fff") }
        elseif ($event.time) { $timestamp = ([DateTimeOffset]::Parse([string]$event.time)).ToLocalTime().ToString("HH:mm:ss.fff") }
        if ($event.level) { $level = ([string]$event.level).ToUpperInvariant() }
        if ($event.msg) { $message = [string]$event.msg }
        elseif ($event.message) { $message = [string]$event.message }
        elseif ($event.event) { $message = [string]$event.event }
        elseif ($event.callee) { $message = [string]$event.callee }
        else { $message = "Événement du tunnel" }
        $context = [ordered]@{}
        $visibleFields = @("event", "caller", "callee", "component", "tunnel_id", "client_instance_id", "request_id", "channel", "method", "status", "duration", "operation")
        foreach ($field in $visibleFields) {
            $property = $event.PSObject.Properties[$field]
            if ($null -ne $property) { $context[$field] = $property.Value }
        }
        if ($context.Count -gt 0) {
            $details = " " + (($context.GetEnumerator() | ForEach-Object { "$($_.Key)=$($_.Value)" }) -join " ")
        }
    }
    catch {
        if ($line -match '\b(ERROR|FATAL)\b') { $level = "ERROR" }
        elseif ($line -match '\b(WARN|WARNING)\b') { $level = "WARN" }
        elseif ($line -match '\b(DEBUG|TRACE)\b') { $level = "DEBUG" }
        if ($line -match '^(?<time>\d{4}-\d{2}-\d{2}[T ]\S+)') { $timestamp = $Matches.time }
    }

    $display = "[$timestamp] [$level] $message$details"
    if ($level -in @("ERROR", "FATAL")) { Write-Host $display -ForegroundColor Red }
    elseif ($level -in @("WARN", "WARNING")) { Write-Host $display -ForegroundColor Yellow }
    elseif ($level -in @("DEBUG", "TRACE")) { Write-Host $display -ForegroundColor DarkGray }
    elseif ($level -eq "INFO") { Write-Host $display -ForegroundColor Cyan }
    else { Write-Host $display -ForegroundColor Gray }
}

$exitCode = $LASTEXITCODE
if ($null -eq $exitCode) {
    $exitCode = 0
}

exit $exitCode

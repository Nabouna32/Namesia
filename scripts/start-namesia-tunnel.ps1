param(
    [string]$TunnelClientPath = (Join-Path $env:USERPROFILE "Downloads\tunnel-client-v0.0.22-windows-amd64\tunnel-client.exe"),
    [string]$Profile = "namesia-local"
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::InputEncoding = [System.Text.UTF8Encoding]::new($false)
$OutputEncoding = [System.Text.UTF8Encoding]::new($false)

if (-not (Test-Path -LiteralPath $TunnelClientPath -PathType Leaf)) {
    throw "Executable tunnel-client introuvable : $TunnelClientPath"
}

function Write-LogLine {
    param(
        [string]$Time,
        [string]$Level,
        [string]$Component,
        [string]$Message,
        [string]$ToolName,
        [string]$Context
    )

    $levelColor = switch ($Level) {
        { $_ -in @("ERROR", "FATAL") } { "Red"; break }
        { $_ -in @("WARN", "WARNING") } { "Yellow"; break }
        { $_ -in @("DEBUG", "TRACE") } { "DarkGray"; break }
        default { "Green" }
    }

    Write-Host $Time -ForegroundColor Cyan -NoNewline
    Write-Host "  " -NoNewline
    Write-Host ($Level.PadRight(5)) -ForegroundColor $levelColor -NoNewline
    Write-Host "  " -NoNewline
    if ($Component) {
        Write-Host "[$Component]" -ForegroundColor Magenta -NoNewline
        Write-Host " " -NoNewline
    }
    Write-Host $Message -ForegroundColor Gray -NoNewline
    if ($ToolName) {
        Write-Host "  " -NoNewline
        Write-Host $ToolName -ForegroundColor Yellow -NoNewline
    }
    if ($Context) {
        Write-Host "  $Context" -ForegroundColor DarkGray -NoNewline
    }
    Write-Host ""
}

Write-Host ""
Write-Host "  NAMESIA  " -ForegroundColor Cyan -NoNewline
Write-Host "MCP TUNNEL" -ForegroundColor White
Write-Host "  Profil : $Profile" -ForegroundColor DarkGray
Write-Host "  Heure | niveau | composant | evenement | outil | contexte" -ForegroundColor DarkGray
Write-Host "  Ctrl+C pour arreter le tunnel." -ForegroundColor DarkGray
Write-Host ""

& $TunnelClientPath run --profile $Profile --log.format json 2>&1 | ForEach-Object {
    $line = [string]$_
    $time = Get-Date -Format "HH:mm:ss"
    $level = "INFO"
    $component = "TUNNEL"
    $message = $line
    $toolName = ""
    $contextText = ""

    try {
        $event = $line | ConvertFrom-Json -ErrorAction Stop

        foreach ($field in @("timestamp", "time", "ts")) {
            $property = $event.PSObject.Properties[$field]
            if ($null -ne $property -and $property.Value) {
                $parsedTime = [DateTimeOffset]::Parse([string]$property.Value)
                $time = $parsedTime.ToLocalTime().ToString("HH:mm:ss")
                break
            }
        }

        if ($event.level) { $level = ([string]$event.level).ToUpperInvariant() }
        if ($event.component) { $component = [string]$event.component }
        elseif ($event.logger) { $component = [string]$event.logger }

        if ($event.msg) { $message = [string]$event.msg }
        elseif ($event.message) { $message = [string]$event.message }
        elseif ($event.event) { $message = [string]$event.event }
        elseif ($event.callee) { $message = "Appel MCP" }
        else { $message = "Evenement du tunnel" }

        $message = $message -replace '^\[?\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?\]?\s*', ''
        $message = $message -replace '^\[?\d{2}:\d{2}:\d{2}(?:\.\d+)?\]?\s*', ''

        if ($message -match '^MCP (START|DONE|ERROR) tool=([A-Za-z0-9_.-]+)(?: duration=(\d+)ms)?$') {
            $component = "MCP"
            $phase = $Matches[1]
            if ($phase -eq "ERROR") { $level = "ERROR" }
            $toolName = $Matches[2]
            $duration = $Matches[3]
            $message = switch ($phase) {
                "START" { "Debut" }
                "DONE" { "Termine" }
                "ERROR" { "Echec" }
            }
            if ($duration) { $contextText = "duree=$duration ms" }
        }

        $context = [ordered]@{}
        $visibleFields = @("tunnel_id", "client_instance_id", "request_id", "channel", "method", "status", "duration", "operation")
        foreach ($field in $visibleFields) {
            $property = $event.PSObject.Properties[$field]
            if ($null -ne $property -and $property.Value) {
                $context[$field] = $property.Value
            }
        }
        if ($context.Count -gt 0) {
            $contextText = (($context.GetEnumerator() | ForEach-Object { "$($_.Key)=$($_.Value)" }) -join "  ")
        }
    }
    catch {
        if ($line -match '\b(ERROR|FATAL)\b') { $level = "ERROR" }
        elseif ($line -match '\b(WARN|WARNING)\b') { $level = "WARN" }
        elseif ($line -match '\b(DEBUG|TRACE)\b') { $level = "DEBUG" }

        $message = $line -replace '^\[?\d{2}:\d{2}:\d{2}(?:\.\d+)?\]?\s*', ''
        if ($message -match '^MCP (START|DONE|ERROR) tool=([A-Za-z0-9_.-]+)(?: duration=(\d+)ms)?$') {
            $component = "MCP"
            $phase = $Matches[1]
            if ($phase -eq "ERROR") { $level = "ERROR" }
            $toolName = $Matches[2]
            $duration = $Matches[3]
            $message = switch ($phase) {
                "START" { "Debut" }
                "DONE" { "Termine" }
                "ERROR" { "Echec" }
            }
            if ($duration) { $contextText = "duree=$duration ms" }
        }
    }

    if ($level -in @("ERROR", "FATAL")) { $component = "ERREUR" }
    Write-LogLine -Time $time -Level $level -Component $component -Message $message -ToolName $toolName -Context $contextText
}

$exitCode = $LASTEXITCODE
if ($null -eq $exitCode) { $exitCode = 0 }
exit $exitCode

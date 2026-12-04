param(
    [string]$TunnelClientPath = (Join-Path $env:USERPROFILE "Downloads\tunnel-client-v0.0.22-windows-amd64\tunnel-client.exe"),
    [string]$Profile = "namesia-local"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $TunnelClientPath -PathType Leaf)) {
    throw "Exécutable tunnel-client introuvable : $TunnelClientPath"
}

Write-Host "Namesia MCP — démarrage du tunnel ($Profile)" -ForegroundColor Cyan
Write-Host "Les journaux sont affichés en texte structuré avec couleurs. Ctrl+C arrête le tunnel." -ForegroundColor DarkGray
Write-Host ""

& $TunnelClientPath run --profile $Profile --log.format struct-text 2>&1 | ForEach-Object {
    $line = [string]$_

    if ($line -match "\b(ERROR|FATAL)\b") {
        Write-Host $line -ForegroundColor Red
    }
    elseif ($line -match "\b(WARN|WARNING)\b") {
        Write-Host $line -ForegroundColor Yellow
    }
    elseif ($line -match "\b(DEBUG|TRACE)\b") {
        Write-Host $line -ForegroundColor DarkGray
    }
    elseif ($line -match "\b(INFO)\b") {
        Write-Host $line -ForegroundColor Cyan
    }
    else {
        Write-Host $line -ForegroundColor Gray
    }
}

$exitCode = $LASTEXITCODE
if ($null -eq $exitCode) {
    $exitCode = 0
}

exit $exitCode

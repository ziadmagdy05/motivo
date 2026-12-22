$ErrorActionPreference = "Stop"

$root = $PSScriptRoot

$services = @(
    @{ Name="AUTH"; Port=4001; Folders=@("auth-service"); Script="start:dev" }
    @{ Name="VEHICLES"; Port=4002; Folders=@("vehicles-service","vehicle-service"); Script="start:dev" }
    @{ Name="RESERVATIONS"; Port=4003; Folders=@("reservations-service","reservation-service"); Script="start:dev" }
    @{ Name="BRANCHES"; Port=4004; Folders=@("branches-service","branch-service"); Script="start:dev" }
    @{ Name="MAINTENANCE"; Port=4005; Folders=@("maintenance-service"); Script="start:dev" }
    @{ Name="CUSTOMERS"; Port=4006; Folders=@("customers-service","customer-service"); Script="start:dev" }
    @{ Name="LICENSES"; Port=4007; Folders=@("licenses-service","license-service"); Script="start:dev" }
    @{ Name="PAYMENTS"; Port=4008; Folders=@("payments-service","payment-service"); Script="start:dev" }
    @{ Name="INVOICES"; Port=4009; Folders=@("invoices-service","invoice-service"); Script="start:dev" }
    @{ Name="RENTAL CONTRACTS"; Port=4010; Folders=@("rental-contracts-service","rental-contract-service"); Script="start:dev" }
    @{ Name="INSPECTIONS"; Port=4011; Folders=@("inspections-service","inspection-service"); Script="start:dev" }
    @{ Name="SUPPORT TICKETS"; Port=4012; Folders=@("support-tickets-service","support-service"); Script="start:dev" }
    @{ Name="NOTIFICATIONS"; Port=4013; Folders=@("notifications-service","notification-service"); Script="start:dev" }
    @{ Name="REVIEWS"; Port=4014; Folders=@("reviews-service","review-service"); Script="start:dev" }
    @{ Name="ANALYTICS"; Port=4015; Folders=@("analytics-service"); Script="start:dev" }
    @{ Name="API GATEWAY"; Port=4000; Folders=@("api-gateway"); Script="start:dev" }
    @{ Name="FRONTEND"; Port=3000; Folders=@("frontend"); Script="dev" }
)

Clear-Host

Write-Host ""
Write-Host "========================================" -ForegroundColor DarkYellow
Write-Host "             M O T I V O ." -ForegroundColor White
Write-Host "          SYSTEM STARTUP MANAGER" -ForegroundColor DarkYellow
Write-Host "========================================" -ForegroundColor DarkYellow
Write-Host ""

$missing = @()

foreach ($service in $services) {

    $folder = $service.Folders |
        Where-Object {
            Test-Path (Join-Path (Join-Path $root $_) "package.json")
        } |
        Select-Object -First 1

    if (-not $folder) {

        $missing += $service.Name
        Write-Host "MISSING FOLDER: $($service.Name)" -ForegroundColor Red

    } else {

        $service.Path = Join-Path $root $folder

        $pkg = Get-Content (Join-Path $service.Path "package.json") -Raw |
            ConvertFrom-Json

        if (-not $pkg.scripts.PSObject.Properties[$service.Script]) {
            $missing += $service.Name
            Write-Host "MISSING NPM SCRIPT: $($service.Name)" -ForegroundColor Red
        }
    }
}

if ($missing.Count -gt 0) {
    throw "Preflight check failed. Resolve missing folders or scripts first."
}

Get-Command npm.cmd -ErrorAction Stop | Out-Null

$logRoot = Join-Path $env:LOCALAPPDATA "MOTIVO\logs"

$logFolder = Join-Path $logRoot (Get-Date -Format "yyyyMMdd-HHmmss")

New-Item -ItemType Directory -Force $logFolder | Out-Null

Write-Host "STARTING MOTIVO APPLICATIONS..." -ForegroundColor Cyan
Write-Host ""

foreach ($service in $services) {

    $connection = Get-NetTCPConnection `
        -LocalPort $service.Port `
        -State Listen `
        -ErrorAction SilentlyContinue

    if ($connection) {

        Write-Host "[SKIP] $($service.Name) - PORT $($service.Port) ALREADY LISTENING" -ForegroundColor Yellow

        continue
    }

    $logName = $service.Name.ToLower().Replace(" ", "-")

    $arguments = "/d /c npm run $($service.Script)"

    if ($service.Port -eq 3000) {
        $arguments += " -- --port 3000"
    }

    Start-Process `
        -FilePath "cmd.exe" `
        -ArgumentList $arguments `
        -WorkingDirectory $service.Path `
        -WindowStyle Minimized `
        -RedirectStandardOutput (Join-Path $logFolder "$logName.log") `
        -RedirectStandardError (Join-Path $logFolder "$logName-error.log")

    Write-Host "[STARTED] $($service.Name) - PORT $($service.Port)" -ForegroundColor Green

    Start-Sleep -Seconds 2
}

Write-Host ""
Write-Host "WAITING FOR APPLICATIONS TO INITIALIZE..." -ForegroundColor Cyan

$deadline = (Get-Date).AddSeconds(180)

do {

    $listeningPorts = @(
        Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
            Select-Object -ExpandProperty LocalPort
    )

    $pending = @(
        $services | Where-Object {
            $listeningPorts -notcontains $_.Port
        }
    )

    if ($pending.Count -eq 0) {
        break
    }

    Start-Sleep -Seconds 3

} while ((Get-Date) -lt $deadline)

Write-Host ""
Write-Host "========== SYSTEM STATUS ==========" -ForegroundColor DarkYellow

$online = 0

$listeningPorts = @(
    Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
        Select-Object -ExpandProperty LocalPort
)

foreach ($service in $services) {

    if ($listeningPorts -contains $service.Port) {

        Write-Host "[ONLINE]  $($service.Name) - $($service.Port)" -ForegroundColor Green

        $online++

    } else {

        Write-Host "[OFFLINE] $($service.Name) - $($service.Port)" -ForegroundColor Red

    }
}

Write-Host ""
Write-Host "$online / $($services.Count) EXPECTED PORTS ONLINE" -ForegroundColor Cyan

try {

    $health = Invoke-RestMethod `
        -Uri "http://localhost:4000/health" `
        -TimeoutSec 10

    Write-Host ""
    Write-Host "API GATEWAY STATUS: $($health.status)" -ForegroundColor Green
    Write-Host "REGISTERED SERVICES: $($health.registeredServices.Count)" -ForegroundColor Green

} catch {

    Write-Host "API GATEWAY HEALTH CHECK FAILED" -ForegroundColor Red

}

Write-Host ""
Write-Host "FRONTEND: http://localhost:3000"
Write-Host "ADMIN:    http://localhost:3000/admin"
Write-Host "LOGS:     $logFolder"

if ($online -eq 17) {
    Write-Host ""
    Write-Host "ALL EXPECTED PORTS ARE ONLINE!" -ForegroundColor Green
    Write-Host "CONTINUE WITH API SMOKE TESTING." -ForegroundColor Cyan
}


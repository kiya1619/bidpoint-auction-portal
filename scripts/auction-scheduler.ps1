$projectPath = "C:\Users\abdisash.AWASH\Pictures\auction-portal"

Set-Location $projectPath

$line = Get-Content ".env" |
    Where-Object { $_ -match '^AUCTION_SCHEDULER_SECRET=' } |
    Select-Object -First 1

if (-not $line) {
    Write-Output "Scheduler secret not found."
    exit 1
}

$secret = ($line -split '=', 2)[1].Trim().Trim('"').Trim("'")

try {
    $result = Invoke-RestMethod `
        -Uri "http://localhost:3000/api/internal/auction-scheduler" `
        -Method POST `
        -Headers @{ Authorization = "Bearer $secret" }

    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"

    Write-Output "[$timestamp] Activated: $($result.activatedAuctions), Closed: $($result.closedAuctions)"
}
catch {
    Write-Output "[$(Get-Date)] Scheduler failed: $($_.Exception.Message)"
    exit 1
}
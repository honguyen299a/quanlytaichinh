param([int]$RedisPort = 6379, [int]$BackendPort = 3000)
$ErrorActionPreference = 'Continue'
node --version
npm --version
Get-Service -Name 'MySQL80', 'Memurai' -ErrorAction SilentlyContinue | Select-Object Name, Status
foreach ($port in @(3306, $RedisPort, $BackendPort, 4200)) {
    $tcp = New-Object Net.Sockets.TcpClient
    try { $task = $tcp.ConnectAsync('127.0.0.1', $port); $open = $task.Wait(2000) -and $tcp.Connected } catch { $open = $false } finally { $tcp.Dispose() }
    Write-Output "127.0.0.1:$port = $(if ($open) { 'LISTENING' } else { 'NOT RUNNING' })"
}
try { Invoke-RestMethod "http://127.0.0.1:$BackendPort/api/v1/health" | ConvertTo-Json -Depth 3 } catch { Write-Output 'Backend chưa sẵn sàng. Kiểm tra .env, migration, MySQL và Redis.' }

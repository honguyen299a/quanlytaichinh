param([int]$Port = 6379)
$ErrorActionPreference = 'Stop'
if ($Port -lt 1 -or $Port -gt 65535) { throw 'Port không hợp lệ.' }
$projectRoot = Split-Path -Parent $PSScriptRoot
$localRoot = Join-Path $projectRoot '.local'
$packageRoot = Join-Path $localRoot 'memurai'
$executable = Join-Path $packageRoot 'Memurai\memurai.exe'
New-Item -ItemType Directory -Force -Path $packageRoot | Out-Null
if (-not (Test-Path -LiteralPath $executable)) {
    Write-Output 'Đang tải Memurai Developer từ trang chính thức...'
    $download = Invoke-RestMethod 'https://www.memurai.com/api/request-download-link?version=windows-redis'
    $uri = [Uri]$download.url
    if ($uri.Scheme -ne 'https' -or $uri.Host -ne 'download.memurai.com') { throw 'Nguồn tải không đúng miền Memurai chính thức. Dùng bộ cài tại https://www.memurai.com/get-memurai.' }
    $installer = Join-Path $localRoot 'Memurai.msi'
    Invoke-WebRequest -Uri $uri -OutFile $installer -UseBasicParsing
    $signature = Get-AuthenticodeSignature -LiteralPath $installer
    if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'Janea Systems') { throw 'Chữ ký bộ cài không hợp lệ.' }
    $arguments = @('/a', ('"' + $installer + '"'), '/qn', ('TARGETDIR="' + $packageRoot + '"'))
    $process = Start-Process msiexec.exe -ArgumentList $arguments -WindowStyle Hidden -Wait -PassThru
    if ($process.ExitCode -ne 0) { throw "Không giải nén được MSI ($($process.ExitCode)). Dùng bộ cài chính thức theo README." }
    if (-not (Test-Path -LiteralPath $executable)) { throw 'Cấu trúc bộ cài đã thay đổi. Dùng bộ cài chính thức theo README.' }
}
$client = Join-Path (Split-Path -Parent $executable) 'memurai-cli.exe'
$tcp = New-Object Net.Sockets.TcpClient
try { $tcp.Connect('127.0.0.1', $Port); $busy = $true } catch { $busy = $false } finally { $tcp.Dispose() }
if ($busy) { throw "Cổng $Port đã được sử dụng. Chọn -Port khác và cập nhật REDIS_PORT trong backend/.env." }
$config = Join-Path $localRoot "redis-$Port.conf"
$dataRoot = Join-Path $localRoot "redis-data-$Port"
New-Item -ItemType Directory -Force -Path $dataRoot | Out-Null
$redisDirectory = $dataRoot.Replace('\', '/')
$content = "bind 127.0.0.1`nport $Port`nprotected-mode yes`nappendonly yes`nappendfsync everysec`nsave 60 1`ndir `"$redisDirectory`"`nmaxmemory-policy noeviction`n"
[IO.File]::WriteAllText($config, $content, [Text.UTF8Encoding]::new($false))
$process = Start-Process -FilePath $executable -ArgumentList ('"' + $config + '"') -WorkingDirectory (Split-Path -Parent $executable) -WindowStyle Hidden -RedirectStandardOutput (Join-Path $localRoot "redis-$Port.log") -RedirectStandardError (Join-Path $localRoot "redis-$Port.error.log") -PassThru
[IO.File]::WriteAllText((Join-Path $localRoot "redis-$Port.pid"), [string]$process.Id)
Start-Sleep -Milliseconds 800
if ($process.HasExited) { throw "Memurai không khởi động được. Xem .local/redis-$Port.log." }
& $client -h 127.0.0.1 -p $Port PING
Write-Output "Memurai native đang chạy tại 127.0.0.1:$Port (PID $($process.Id)). Chỉ dùng Developer Edition cho phát triển/demo, cần khởi động lại sau 10 ngày."

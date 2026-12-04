param([int]$Port = 6379)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$pidFile = Join-Path $projectRoot ".local\redis-$Port.pid"
if (-not (Test-Path -LiteralPath $pidFile)) { throw 'Không có PID do script của dự án tạo. Không dừng dịch vụ khác.' }
$redisProcessId = [int]([IO.File]::ReadAllText($pidFile))
$process = Get-Process -Id $redisProcessId -ErrorAction Stop
$expected = [IO.Path]::GetFullPath((Join-Path $projectRoot '.local\memurai\Memurai\memurai.exe'))
if ($process.Path -ne $expected) { throw 'PID không còn trỏ tới Memurai của dự án. Không dừng tiến trình.' }
& (Join-Path (Split-Path -Parent $expected) 'memurai-cli.exe') -h 127.0.0.1 -p $Port SHUTDOWN SAVE
Write-Output 'Đã gửi yêu cầu dừng Memurai của dự án và lưu dữ liệu.'

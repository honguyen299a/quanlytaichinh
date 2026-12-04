param([string]$DatabaseUser = 'smart_expense_app', [int]$RedisPort = 6379)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$target = Join-Path $projectRoot 'backend\.env'
if (Test-Path -LiteralPath $target) { throw '.env đã tồn tại. Sửa file hiện tại, không ghi đè secret.' }
function New-Secret {
    $bytes = New-Object byte[] 48
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
    return [Convert]::ToBase64String($bytes)
}
$password = Read-Host 'Mật khẩu MySQL cho tài khoản đã tạo' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
try { $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
$template = [IO.File]::ReadAllText((Join-Path $projectRoot 'backend\.env.example'))
# Choose an unused dotenv delimiter so spaces and # remain literal.
if ($plain.Contains("`n") -or $plain.Contains("`r")) { throw 'Mật khẩu nhiều dòng không phù hợp file .env.' }
$delimiter = @([char]39, [char]34, [char]96) | Where-Object { -not $plain.Contains([string]$_) } | Select-Object -First 1
if (-not $delimiter) { throw 'Mật khẩu chứa cả ba kiểu dấu nháy. Cấu hình bằng biến môi trường hệ điều hành thay vì script .env.' }
$quotedPassword = [string]$delimiter + $plain + [string]$delimiter
$template = $template.Replace('DATABASE_USERNAME=smart_expense_app', "DATABASE_USERNAME=$DatabaseUser").Replace('DATABASE_PASSWORD=', "DATABASE_PASSWORD=$quotedPassword").Replace('JWT_SECRET=', ('JWT_SECRET=' + (New-Secret))).Replace('JWT_REFRESH_SECRET=', ('JWT_REFRESH_SECRET=' + (New-Secret))).Replace('SEED_PASSWORD=', ('SEED_PASSWORD=' + (New-Secret))).Replace('REDIS_PORT=6379', "REDIS_PORT=$RedisPort")
[IO.File]::WriteAllText($target, $template, [Text.UTF8Encoding]::new($false))
$plain = $null
Write-Output 'Đã tạo backend/.env. Secret không được in ra màn hình. Mật khẩu demo nằm ở SEED_PASSWORD.'

# Prompt Heart Premium: the three key steps (Premium set-up.md, B4), for Inigo to run (they handle secrets).
# Run from the Prompt Heart app folder:  powershell -ExecutionPolicy Bypass -File supabase\premium-keys.ps1
# Nothing secret is printed, written to a file or committed. Each value goes through the clipboard only,
# and the clipboard is cleared at the end. The SQL, the function and RevenueCat's webhook are already in place.

$ErrorActionPreference = 'Stop'
$ref = 'qhwavloktmgbywcjcxpr'
$fn = "https://$ref.supabase.co/functions/v1/revenuecat-webhook"
$secretsPage = "https://supabase.com/dashboard/project/$ref/functions/secrets"
$webhookPage = 'https://app.revenuecat.com/projects/e6d8e3b0/integrations/webhooks'
$keysPage = 'https://app.revenuecat.com/projects/e6d8e3b0/api-keys'

function Wait-Enter($text) { Write-Host ''; Write-Host $text -ForegroundColor Yellow; [void](Read-Host 'Press Enter when done') }

function Send-Test($auth, $userId) {
  $body = @{ event = @{ type = 'TEST'; app_user_id = $userId } } | ConvertTo-Json
  try {
    $r = Invoke-WebRequest -Uri $fn -Method Post -Body $body -ContentType 'application/json' -Headers @{ Authorization = $auth } -UseBasicParsing
    return [int]$r.StatusCode
  } catch { return [int]$_.Exception.Response.StatusCode }
}

# 1. The webhook's password: made here, never shown.
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$auth = 'Bearer ' + (($bytes | ForEach-Object { $_.ToString('x2') }) -join '')
Set-Clipboard -Value $auth
Write-Host '1 of 3. A new webhook password is on the clipboard (not shown).' -ForegroundColor Cyan
Start-Process $secretsPage
Wait-Enter "In Supabase > Edge Function Secrets: Name REVENUECAT_WEBHOOK_AUTH, paste into Value, Save."
Start-Process $webhookPage
Wait-Enter "In RevenueCat > the Supabase entitlements webhook: press Edit beside the box, paste into 'Authorization header value', then Save (bottom right)."

# 2. RevenueCat's secret key, straight from RevenueCat into Supabase.
Set-Clipboard -Value ' '
Write-Host ''
Write-Host '2 of 3. RevenueCat secret key.' -ForegroundColor Cyan
Start-Process $keysPage
Wait-Enter "In RevenueCat > API keys: 'New secret API key' (top right), name it 'Supabase webhook', API version V1, generate, then copy it."
Start-Process $secretsPage
Wait-Enter "In Supabase > Edge Function Secrets: Name REVENUECAT_SECRET_KEY, paste into Value, Save."
Set-Clipboard -Value ' '

Write-Host 'Checking the function (secrets can take a few seconds to reach it)...'
Start-Sleep -Seconds 10
$a = Send-Test $auth 'not-an-account'
$b = Send-Test $auth '00000000-0000-4000-8000-000000000000'
$c = Send-Test 'Bearer wrong' 'not-an-account'
if ($a -eq 200) { Write-Host '  Password matches: OK' -ForegroundColor Green } else { Write-Host "  Password check answered $a (503 = a secret is missing, 401 = the pasted password differs)" -ForegroundColor Red }
if ($b -eq 200) { Write-Host '  RevenueCat key works: OK' -ForegroundColor Green } else { Write-Host "  RevenueCat key check answered $b (500 = RevenueCat refused the key: is it a V1 secret key of the Prompt Heart project?)" -ForegroundColor Red }
if ($c -eq 401) { Write-Host '  A wrong password is refused: OK' -ForegroundColor Green } else { Write-Host "  A wrong password answered $c (expected 401)" -ForegroundColor Red }
$auth = $null

# 3. The app's public key (goog_...), into EAS. It ships inside the app, but it still goes by clipboard, not chat.
Write-Host ''
Write-Host '3 of 3. The app key for EAS.' -ForegroundColor Cyan
Start-Process $keysPage
Wait-Enter "In RevenueCat > API keys > SDK API keys: on the 'Prompt Heart (Play Store)' row (not Test Store), click the copy icon."
$key = (Get-Clipboard -Raw).Trim()
Set-Clipboard -Value ' '
if ($key -notmatch '^goog_[A-Za-z0-9]+$') { Write-Host "That isn't a goog_ key. Run the script again from step 3, or run the eas command in Premium set-up.md yourself." -ForegroundColor Red; exit 1 }
npx eas-cli@latest env:create --name EXPO_PUBLIC_REVENUECAT_KEY --value $key --environment production --visibility plaintext --force --non-interactive
$key = $null
Write-Host ''
Write-Host 'Done. Tell Claude: an update to 1.9.0 (ota.py prompt-heart) now carries the key into the app.' -ForegroundColor Green

# ============================================================
#  2027 Planner — Sariling Cloud (Firebase) setup  —  v0.10.0
# ------------------------------------------------------------
#  What this does, in order (you can stop at any step):
#    1. Checks that Node.js + the Firebase CLI are installed
#    2. Opens a browser so YOU (or your client) sign in to the
#       Google account that will OWN the planner's database
#    3. Creates a new Firebase project + a Web app inside it
#    4. Creates the Realtime Database and uploads the security
#       rules (each user can only read/write their own data)
#    5. Writes config.js for the planner (public-safe values)
#    6. (Optional) Deploys the planner to Firebase Hosting
#
#  Everything used here is on the FREE Spark plan.
#  No credit card is ever asked for by this script.
#
#  HOW TO RUN (Windows PowerShell):
#    1. Put this scripts/ folder next to the planner files
#       (index.html, whatsnew.js, sw.js, manifest, icons).
#    2. Right-click Start > "Windows PowerShell", then:
#         cd path\to\planner\scripts
#         powershell -ExecutionPolicy Bypass -File .\setup-firebase.ps1
#
#  NOTE: Google changes its CLI from time to time. If a step
#  errors, the script tells you the manual (console) fallback —
#  the full manual path is in guide 04_Firebase_Sariling_Cloud.
# ============================================================

$ErrorActionPreference = 'Stop'

function Say($msg)  { Write-Host "`n==> $msg" -ForegroundColor Cyan }
function Good($msg) { Write-Host "    OK: $msg" -ForegroundColor Green }
function Warn($msg) { Write-Host "    !!  $msg" -ForegroundColor Yellow }
function Fail($msg) {
  Write-Host "`nXX  $msg" -ForegroundColor Red
  Write-Host "    Hindi gumana ang step na ito. Pwede mong ituloy nang MANUAL:"
  Write-Host "    buksan ang guide 04_Firebase_Sariling_Cloud_Setup.md — may"
  Write-Host "    console (point-and-click) na paraan para sa bawat step."
  exit 1
}

# ---------- Step 1: tools ----------
Say "Step 1/6 — Checking tools (Node.js + Firebase CLI)"
try { $nodeV = node --version } catch { Fail "Walang Node.js. I-install muna mula sa https://nodejs.org (LTS), tapos ulitin ang script." }
Good "Node.js $nodeV"
$hasFb = $true
try { $fbV = firebase --version } catch { $hasFb = $false }
if (-not $hasFb) {
  Warn "Wala pang Firebase CLI. Ii-install ko na (one-time, libre)..."
  npm install -g firebase-tools
  try { $fbV = firebase --version } catch { Fail "Hindi na-install ang Firebase CLI. Subukan: npm install -g firebase-tools" }
}
Good "Firebase CLI $fbV"

# ---------- Step 2: sign in ----------
Say "Step 2/6 — Google sign-in (bubukas ang browser)"
Write-Host "    IMPORTANTE: mag-sign in gamit ang Google account na MAGMAMAY-ARI"
Write-Host "    ng planner database (sa 499 package: account ng CLIENT)."
Write-Host "    Hihingi ang Google ng permission para sa Firebase CLI — i-Allow."
$who = ""
try { $who = (firebase login:list 2>$null | Out-String) } catch {}
if ($who -match "No authorized accounts") { $who = "" }
if ($who.Trim()) {
  Write-Host "    May naka-sign in na: $($who.Trim())"
  $sw = Read-Host "    Ito ba ang TAMANG account? (y = oo / n = magpalit)"
  if ($sw -ne 'y') { firebase logout | Out-Null; firebase login }
} else {
  firebase login
}
Good "Signed in."

# ---------- Step 3: project + web app ----------
Say "Step 3/6 — Creating the Firebase project"
$defId = "planner-2027-" + (Get-Random -Minimum 1000 -Maximum 9999)
$projId = Read-Host "    Project ID (lowercase, letters/numbers/dashes) [Enter = $defId]"
if (-not $projId) { $projId = $defId }
try {
  firebase projects:create $projId --display-name "2027 Planner"
} catch {
  Warn "Hindi nagawa ang project sa CLI (minsan kailangan muna ang console terms)."
  Write-Host "    MANUAL: pumunta sa https://console.firebase.google.com > Add project,"
  Write-Host "    pangalanan itong '$projId', i-OFF ang Google Analytics, tapos balik dito."
  Read-Host "    Pindutin ang Enter kapag gawa na ang project sa console"
}
Good "Project: $projId"

Say "Step 3b — Registering the Web app"
try {
  firebase apps:create WEB "planner-web" --project $projId | Out-Null
  Good "Web app registered."
} catch {
  Warn "Baka meron nang web app, o nagbago ang CLI command — tuloy lang tayo."
}

# ---------- Step 4: Realtime Database + rules ----------
Say "Step 4/6 — Creating the Realtime Database (asia-southeast1)"
$dbUrl = ""
try {
  $dbOut = firebase database:instances:create "$projId-default-rtdb" --project $projId --location asia-southeast1 2>&1 | Out-String
  if ($dbOut -match "https://[^\s`"']+") { $dbUrl = $Matches[0] }
} catch {
  Warn "Hindi nagawa ang database sa CLI."
  Write-Host "    MANUAL: console.firebase.google.com > project mo > Databases & Storage"
  Write-Host "    (sa ibang account: Build) > Realtime Database > Create database >"
  Write-Host "    Singapore (asia-southeast1)"
  Write-Host "    > Start in LOCKED MODE > Enable. Kopyahin ang database URL sa taas"
  Write-Host "    (nagtatapos sa .firebasedatabase.app o .firebaseio.com)."
}
if (-not $dbUrl) { $dbUrl = Read-Host "    I-paste ang database URL (https://...)" }
$dbUrl = $dbUrl.TrimEnd('/')
Good "Database: $dbUrl"

Say "Step 4b — Uploading security rules (bawat user, sarili lang niyang data)"
if (-not (Test-Path ".\firebase.rules.json")) { Fail "Wala ang firebase.rules.json sa folder na ito. Dapat katabi ito ng script." }
if (-not (Test-Path ".\firebase.json"))       { Fail "Wala ang firebase.json sa folder na ito. Dapat katabi ito ng script." }
try {
  firebase deploy --only database --project $projId
  Good "Rules uploaded."
} catch {
  Warn "Hindi na-upload ang rules sa CLI."
  Write-Host "    MANUAL: console > Realtime Database > Rules tab > palitan ng laman"
  Write-Host "    ng firebase.rules.json > Publish."
  Read-Host "    Enter kapag tapos"
}

# ---------- Step 4c: Email/Password sign-in ----------
Say "Step 4c — Turning on Email/Password sign-in"
Write-Host "    Walang CLI command ito — console lang (30 segundo):"
Write-Host "    console.firebase.google.com > $projId > Authentication (hanapin sa"
  Write-Host "    left menu; sa ibang account nasa ilalim ng Build) >"
Write-Host "    Get started > Sign-in method > Email/Password > Enable > Save."
Read-Host "    Pindutin ang Enter kapag ENABLED na"

# ---------- Step 5: config.js ----------
Say "Step 5/6 — Getting the web config and writing config.js"
$apiKey = ""
try {
  $cfgOut = firebase apps:sdkconfig WEB --project $projId 2>&1 | Out-String
  if ($cfgOut -match '"apiKey"\s*:\s*"([^"]+)"') { $apiKey = $Matches[1] }
} catch {}
if (-not $apiKey) {
  Warn "Hindi nabasa ang apiKey sa CLI."
  Write-Host "    MANUAL: console > Project settings (gear) > General > Your apps >"
  Write-Host "    planner-web > SDK setup and configuration > kopyahin ang apiKey."
  $apiKey = Read-Host "    I-paste ang apiKey (nagsisimula sa AIza)"
}
$mail = Read-Host "    Contact email na lalabas sa planner [Enter = digi.assist00@gmail.com]"
if (-not $mail) { $mail = "digi.assist00@gmail.com" }
$cfg = @"
// 2027 Planner — Sariling Cloud (Firebase) config. SAFE to publish:
// the apiKey only identifies the project; the database rules protect the data.
window.PLANNER_CONFIG = {
  kind: 'firebase',
  apiKey: '$apiKey',
  databaseURL: '$dbUrl',
  contactEmail: '$mail'
};
"@
Set-Content -Path "..\config.js" -Value $cfg -Encoding UTF8
Good "Written: ..\config.js"

# ---------- Step 6: optional hosting deploy ----------
Say "Step 6/6 — (Optional) Deploy the planner to Firebase Hosting"
$dep = Read-Host "    I-deploy na ang planner ngayon sa https://$projId.web.app? (y/n)"
if ($dep -eq 'y') {
  if (Test-Path ".\public") { Remove-Item ".\public" -Recurse -Force }
  New-Item -ItemType Directory -Path ".\public" | Out-Null
  Copy-Item "..\*" ".\public\" -Recurse -Force -Exclude @('scripts')
  if (Test-Path ".\public\scripts") { Remove-Item ".\public\scripts" -Recurse -Force }
  try {
    firebase deploy --only hosting --project $projId
    Good "LIVE: https://$projId.web.app"
  } catch {
    Warn "Hindi na-deploy. MANUAL fallback: console > Hosting > Get started,"
    Write-Host "    o i-upload ang planner files sa Cloudflare Pages (parehong libre)."
  }
} else {
  Write-Host "    Sige — pwede ring Cloudflare Pages o kahit saan; dalhin lang ang config.js."
}

Say "TAPOS NA. Final check (gawin ito ngayon):"
Write-Host "  1. Buksan ang planner sa browser > Settings > Account and sync"
Write-Host "  2. Dapat sabi: 'SARILI MONG cloud' — gumawa ng account (email + password)"
Write-Host "  3. Mag-type ng kahit ano sa planner, hintayin ang 'Synced' na status"
Write-Host "  4. Sa console > Realtime Database > Data: may lalabas na docs/<user>"
Write-Host "  KUNG HINDI GUMANA: basahin ang Troubleshooting sa guide 04."

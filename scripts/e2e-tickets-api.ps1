# E2E API — flujo tickets (perfil solicitante)
# Uso:
#   $env:E2E_API_URL = "http://192.168.1.100:9002/api"
#   $env:E2E_END_USER = "usuario_demo"
#   $env:E2E_END_PASSWORD = "SuClave"
#   .\scripts\e2e-tickets-api.ps1

param(
  [string]$ApiUrl = $env:E2E_API_URL,
  [string]$EndUser = $env:E2E_END_USER,
  [string]$EndPassword = $env:E2E_END_PASSWORD,
  [string]$AdminUser = $(if ($env:E2E_ADMIN_USER) { $env:E2E_ADMIN_USER } else { "admin" }),
  [string]$AdminPassword = $(if ($env:E2E_ADMIN_PASSWORD) { $env:E2E_ADMIN_PASSWORD } else { "Admin@2026" })
)

$ErrorActionPreference = "Stop"
if (-not $ApiUrl) { $ApiUrl = "http://192.168.1.100:9002/api" }
$ApiUrl = $ApiUrl.TrimEnd("/")

$results = [System.Collections.Generic.List[object]]::new()

function Write-Step([string]$name, [bool]$ok, [string]$detail = "") {
  $icon = if ($ok) { "OK" } else { "FAIL" }
  $line = "[$icon] $name"
  if ($detail) { $line += " — $detail" }
  Write-Host $line -ForegroundColor $(if ($ok) { "Green" } else { "Red" })
  $results.Add([pscustomobject]@{ Step = $name; Pass = $ok; Detail = $detail }) | Out-Null
}

function Invoke-Api {
  param(
    [string]$Method,
    [string]$Path,
    [object]$Body = $null,
    [string]$Token = $null,
    [hashtable]$Form = $null
  )
  $uri = "$ApiUrl$Path"
  $headers = @{ Accept = "application/json" }
  if ($Token) { $headers.Authorization = "Bearer $Token" }

  try {
    if ($Form) {
      return Invoke-RestMethod -Uri $uri -Method $Method -Headers $headers -Form $Form
    }
    if ($null -ne $Body) {
      $json = $Body | ConvertTo-Json -Depth 10
      return Invoke-RestMethod -Uri $uri -Method $Method -Headers $headers -ContentType "application/json" -Body $json
    }
    return Invoke-RestMethod -Uri $uri -Method $Method -Headers $headers
  }
  catch {
    $resp = $_.Exception.Response
    $reader = New-Object System.IO.StreamReader($resp.GetResponseStream())
    $text = $reader.ReadToEnd()
    throw "HTTP $([int]$resp.StatusCode): $text"
  }
}

function Get-Answer([object]$raw) {
  if ($raw.PSObject.Properties.Name -contains "response") {
    return @{ Status = $raw.status; Message = $raw.message; Data = $raw.response }
  }
  return @{ Status = 200; Message = ""; Data = $raw }
}

function Login([string]$user, [string]$pass) {
  $raw = Invoke-Api -Method POST -Path "/Auth/login" -Body @{ username = $user; password = $pass }
  $a = Get-Answer $raw
  if ($a.Status -lt 200 -or $a.Status -ge 300) { throw $a.Message }
  if (-not $a.Data.accessToken) { throw "Sin accessToken" }
  return @{ Token = $a.Data.accessToken; User = $a.Data.user }
}

Write-Host "`n=== E2E Tickets API ===" -ForegroundColor Cyan
Write-Host "Base: $ApiUrl`n"

# 0) Conectividad
try {
  $null = Invoke-WebRequest -Uri "$ApiUrl/Catalogs/ticket-types" -Method GET -UseBasicParsing -TimeoutSec 15
  Write-Step "Conectividad API" $true
}
catch {
  Write-Step "Conectividad API" $false $_.Exception.Message
  $results | Format-Table -AutoSize
  exit 1
}

if (-not $EndUser -or -not $EndPassword) {
  Write-Step "Credenciales solicitante" $false "Defina E2E_END_USER y E2E_END_PASSWORD"
  Write-Host "Ejemplo: `$env:E2E_END_USER='rosnely'; `$env:E2E_END_PASSWORD='...'; .\scripts\e2e-tickets-api.ps1" -ForegroundColor Yellow
  exit 1
}

# 1) Login solicitante
try {
  $session = Login $EndUser $EndPassword
  $token = $session.Token
  $userId = $session.User.id
  if (-not $userId) { $userId = $session.User.Id }
  Write-Step "Login solicitante ($EndUser)" $true "userId=$userId"
}
catch {
  Write-Step "Login solicitante" $false $_.Exception.Message
  exit 1
}

# Catálogos
try {
  $typesRaw = Invoke-Api -Method GET -Path "/Catalogs/ticket-types" -Token $token
  $priorRaw = Invoke-Api -Method GET -Path "/Catalogs/ticket-priorities" -Token $token
  $types = (Get-Answer $typesRaw).Data
  $priors = (Get-Answer $priorRaw).Data
  $typeId = $types[0].id
  $priorityId = ($priors | Where-Object { $_.name -match 'baja|low' } | Select-Object -First 1).id
  if (-not $priorityId) { $priorityId = $priors[0].id }
  Write-Step "Catálogos tipo/prioridad" $true "typeId=$typeId priorityId=$priorityId"
}
catch {
  Write-Step "Catálogos" $false $_.Exception.Message
  exit 1
}

$publicId = $null
$ticketId = $null

# 2) Crear ticket
try {
  $title = "E2E PRUEBA $(Get-Date -Format 'yyyyMMdd-HHmmss')"
  $createBody = @{
    title       = $title.ToUpper()
    description = "<p>Descripcion automatica E2E</p>"
    ticketTypeId = $typeId
    ticketPriorityId = $priorityId
  }
  $createdRaw = Invoke-Api -Method POST -Path "/Tickets" -Token $token -Body $createBody
  $created = (Get-Answer $createdRaw).Data
  $publicId = $created.publicId
  if (-not $publicId) { $publicId = $created.PublicId }
  $ticketId = $created.id
  if (-not $ticketId) { $ticketId = $created.Id }
  $hasGuid = $publicId -and ($publicId -match '^[0-9a-f-]{36}$')
  Write-Step "Crear ticket" $hasGuid "id=$ticketId publicId=$publicId"
  if (-not $hasGuid) { throw "publicId ausente" }
}
catch {
  Write-Step "Crear ticket" $false $_.Exception.Message
}

# 3) Adjunto
if ($publicId) {
  try {
    $tmp = [System.IO.Path]::GetTempFileName() + ".png"
    [System.IO.File]::WriteAllBytes($tmp, [byte[]](0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A))
    $form = @{ file = Get-Item $tmp }
    $attachRaw = Invoke-Api -Method POST -Path "/Tickets/$publicId/attachments" -Token $token -Form $form
    $attach = (Get-Answer $attachRaw).Data
    Remove-Item $tmp -Force -ErrorAction SilentlyContinue
    Write-Step "Subir adjunto" ($attach -ne $null) "file=$($attach.fileName)"
  }
  catch {
    Write-Step "Subir adjunto" $false $_.Exception.Message
  }
}

# 4) Actualizar
if ($publicId) {
  try {
    $updBody = @{
      title       = "E2E EDITADO"
      description = "<p>Editado por E2E</p>"
      ticketTypeId = $typeId
      ticketPriorityId = $priorityId
    }
    $updRaw = Invoke-Api -Method PUT -Path "/Tickets/$publicId" -Token $token -Body $updBody
    $upd = (Get-Answer $updRaw).Data
    $ok = ($upd.title -eq "E2E EDITADO") -or ($upd.Title -eq "E2E EDITADO")
    Write-Step "Editar ticket (PUT)" $ok
  }
  catch {
    Write-Step "Editar ticket" $false $_.Exception.Message
  }
}

# 5) PUT internal (compat)
if ($ticketId) {
  try {
    $updBody = @{
      title       = "E2E EDITADO INT"
      description = "<p>Editado internal</p>"
      ticketTypeId = $typeId
      ticketPriorityId = $priorityId
    }
    $updRaw = Invoke-Api -Method PUT -Path "/Tickets/internal/$ticketId" -Token $token -Body $updBody
    $upd = (Get-Answer $updRaw).Data
    Write-Step "Editar ticket (PUT internal)" ($upd -ne $null)
  }
  catch {
    Write-Step "Editar ticket (PUT internal)" $false $_.Exception.Message
  }
}

# 6) Eliminar
if ($publicId) {
  try {
    $delRaw = Invoke-Api -Method DELETE -Path "/Tickets/$publicId" -Token $token
    $del = Get-Answer $delRaw
    Write-Step "Eliminar ticket (DELETE guid)" ($del.Status -eq 200 -and $del.Data -eq $true)
  }
  catch {
    Write-Step "Eliminar ticket (DELETE guid)" $false $_.Exception.Message
    if ($ticketId) {
      try {
        $delRaw2 = Invoke-Api -Method DELETE -Path "/Tickets/internal/$ticketId" -Token $token
        $del2 = Get-Answer $delRaw2
        Write-Step "Eliminar ticket (DELETE internal)" ($del2.Status -eq 200) $del2.Message
      }
      catch {
        Write-Step "Eliminar ticket (DELETE internal)" $false $_.Exception.Message
      }
    }
  }
}

# 7) Verificar eliminado
if ($publicId) {
  try {
    $null = Invoke-Api -Method GET -Path "/Tickets/$publicId" -Token $token
    Write-Step "Ticket ya no existe (GET)" $false "Aún responde 200"
  }
  catch {
    $gone = $_.Exception.Message -match "404|not found|no encontrado"
    Write-Step "Ticket ya no existe (GET)" $gone $_.Exception.Message
  }
}

Write-Host "`n=== Resumen ===" -ForegroundColor Cyan
$results | Format-Table -AutoSize
$failed = @($results | Where-Object { -not $_.Pass }).Count
if ($failed -gt 0) { exit 1 }
exit 0

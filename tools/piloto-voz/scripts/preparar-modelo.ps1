# Descarga un modelo pequeño de Vosk del sitio oficial, lo reempaqueta como .tar.gz (lo que pide vosk-browser)
# y anota el SHA-256 del .zip oficial y del reempaquetado en modelos/<nombre>.json.
# Si el .zip o el .tar.gz ya existen, no se vuelven a crear: así los hashes anotados no cambian.
# Uso: powershell -File scripts/preparar-modelo.ps1 vosk-model-small-de-0.15
param([Parameter(Mandatory)][ValidatePattern('^vosk-model-small-[a-z]{2}(-[a-z]{2})?-0\.\d+$')][string]$Nombre)
$ErrorActionPreference = 'Stop'
$modelos = Join-Path $PSScriptRoot '..\modelos'
New-Item -ItemType Directory -Force $modelos | Out-Null
$zip = Join-Path $modelos "$Nombre.zip"
$tgz = Join-Path $modelos "$Nombre.tar.gz"
$fuente = "https://alphacephei.com/vosk/models/$Nombre.zip"

if (-not (Test-Path $zip)) { Invoke-WebRequest $fuente -OutFile $zip -UseBasicParsing }
if (-not (Test-Path $tgz)) {
  $tmp = Join-Path $modelos "tmp-$Nombre"
  Expand-Archive $zip -DestinationPath $tmp -Force
  # La licencia y el README del modelo, si los trae, quedan a la vista antes de usarlo.
  Get-ChildItem $tmp -Recurse -File | Where-Object { $_.Name -match 'LICENSE|README|COPYING' } |
    ForEach-Object { "--- $($_.Name)"; Get-Content $_.FullName -TotalCount 15 }
  tar -czf $tgz -C $tmp $Nombre
  Remove-Item -Recurse -Force $tmp
}

$datos = [ordered]@{
  modelo     = $Nombre
  fuente     = $fuente
  zipBytes   = (Get-Item $zip).Length
  zipSha256  = (Get-FileHash $zip -Algorithm SHA256).Hash.ToLower()
  tarBytes   = (Get-Item $tgz).Length
  tarSha256  = (Get-FileHash $tgz -Algorithm SHA256).Hash.ToLower()
}
$datos | ConvertTo-Json | Set-Content (Join-Path $modelos "$Nombre.json") -Encoding utf8
[pscustomobject]$datos | Format-List

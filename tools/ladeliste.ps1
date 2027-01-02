# Erzeugt ladeliste.js fuer den Ladebalken (tools/ladebild.html): jede Skript-Datei aus index.html mit ihrer Groesse in Bytes,
# so wie sie GitHub Pages ausliefert (Groesse des gestagten Git-Blobs). Wird von tools/commit.ps1 nach "git add -A" aufgerufen.
# Schreibt die Datei nur, wenn sich etwas geaendert hat.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$html = (git show :index.html) -join "`n"
$src = @([regex]::Matches($html, '<script src="([^"]+)"') | ForEach-Object { $_.Groups[1].Value } | Where-Object { $_ -ne 'ladeliste.js' } | Select-Object -Unique)
$groesse = @{}
$zeilen = @(git ls-files -s -- $src)
$hashes = @($zeilen | ForEach-Object { ($_ -split '\s+')[1] })
$pfade = @($zeilen | ForEach-Object { ($_ -split "`t", 2)[1] })
$infos = @($hashes | git cat-file --batch-check)
for($i = 0; $i -lt $pfade.Count; $i++){ $groesse[$pfade[$i]] = [int64](($infos[$i] -split ' ')[2]) }
$teile = @(); $gesamt = [int64]0
foreach($s in $src){
  if(-not $groesse.ContainsKey($s)){ Write-Warning "ladeliste: $s nicht im Index"; continue }
  $teile += ('"' + $s + '":' + $groesse[$s]); $gesamt += $groesse[$s]
}
$inhalt = "// AUTOMATISCH ERZEUGT (tools/ladeliste.ps1) - Groessen der Skripte fuer den Ladebalken`nwindow.LADELISTE = {`"gesamt`":$gesamt,`"dateien`":{" + ($teile -join ',') + "}};`n"
$ziel = Join-Path $root 'ladeliste.js'
$utf8 = New-Object Text.UTF8Encoding $false
$alt = if(Test-Path $ziel){ [IO.File]::ReadAllText($ziel, $utf8) } else { '' }
if($alt -ne $inhalt){ [IO.File]::WriteAllText($ziel, $inhalt, $utf8); "ladeliste.js: $($teile.Count) Dateien, $([math]::Round($gesamt / 1MB)) MB" }

# Beim Commit (tools/commit.ps1 nach "git add -A"), aus dem Index-Stand - genau das, was gepusht wird:
#   1. ladeliste.js fuer den Ladebalken (tools/ladebild.html): jede Skript-Datei aus index.html mit ihrer Groesse in Bytes
#   2. sw.js: den Block DATEIEN (Name -> [git-Blob-Hash, Bytes]) zwischen // <DATEIEN> und // </DATEIEN> - damit haelt der
#      Service Worker jede Datei unter ihrem Hash und laedt bei einem Update nur, was sich geaendert hat (wie im Flugspiel)
# Beide Dateien werden nur geschrieben, wenn sich etwas geaendert hat, und gleich gestaged.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$utf8 = New-Object Text.UTF8Encoding $false
function Stand($namen){
  $out = [ordered]@{}
  $zeilen = @(git ls-files -s -- $namen)
  $hashes = @($zeilen | ForEach-Object { ($_ -split '\s+')[1] })
  $pfade = @($zeilen | ForEach-Object { ($_ -split "`t", 2)[1] })
  $infos = @($hashes | git cat-file --batch-check)
  for($i = 0; $i -lt $pfade.Count; $i++){ $out[$pfade[$i]] = @($hashes[$i], [int64](($infos[$i] -split ' ')[2])) }
  foreach($n in $namen){ if(-not $out.Contains($n)){ Write-Warning "ladeliste: $n nicht im Index" } }
  return $out
}
function Schreibe($datei, $inhalt){
  $ziel = Join-Path $root $datei
  $alt = if(Test-Path $ziel){ [IO.File]::ReadAllText($ziel, $utf8).Replace("`r`n", "`n") } else { '' }
  if($alt -eq $inhalt){ return $false }
  [IO.File]::WriteAllText($ziel, $inhalt, $utf8)
  if([IO.File]::ReadAllText($ziel, $utf8) -ne $inhalt){ throw "ladeliste: $datei nicht geschrieben" }
  git add -- $datei
  return $true
}

$html = (git show :index.html) -join "`n"
$src = @([regex]::Matches($html, '<script src="([^"?#]+)"') | ForEach-Object { $_.Groups[1].Value } | Select-Object -Unique)
$ohne = @($src | Where-Object { $_ -ne 'ladeliste.js' })

# 1. ladeliste.js
$groe = Stand $ohne
$teile = @(); $gesamt = [int64]0
foreach($nm in $ohne){ if($groe.Contains($nm)){ $teile += ('"' + $nm + '":' + $groe[$nm][1]); $gesamt += $groe[$nm][1] } }
$liste = "// AUTOMATISCH ERZEUGT (tools/ladeliste.ps1) - Groessen der Skripte fuer den Ladebalken`nwindow.LADELISTE = {`"gesamt`":$gesamt,`"dateien`":{" + ($teile -join ',') + "}};`n"
if(Schreibe 'ladeliste.js' $liste){ "ladeliste.js: $($teile.Count) Dateien, $([math]::Round($gesamt / 1MB)) MB" }

# 2. sw.js: Seite + ladeliste.js + alle Skripte
$alle = @('index.html', 'ladeliste.js') + $ohne
$A = Stand $alle
$zeilen = @($A.Keys | Sort-Object { $_ } -Culture 'en-US' -CaseSensitive | ForEach-Object { '  "' + $_ + '": ["' + $A[$_][0] + '", ' + $A[$_][1] + '],' })
$sw = [IO.File]::ReadAllText((Join-Path $root 'sw.js'), $utf8).Replace("`r`n", "`n")
$a = $sw.IndexOf("// <DATEIEN>`n"); $b = $sw.IndexOf('// </DATEIEN>')
if($a -lt 0 -or $b -lt $a){ throw 'sw.js: Markierungen // <DATEIEN> ... // </DATEIEN> fehlen' }
$sw = $sw.Substring(0, $a) + "// <DATEIEN>`nconst DATEIEN = {`n" + ($zeilen -join "`n") + "`n};`n" + $sw.Substring($b)
if(Schreibe 'sw.js' $sw){ "sw.js: DATEIEN mit $($zeilen.Count) Dateien" }

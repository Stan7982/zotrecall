$ErrorActionPreference = 'Stop'
$project = Split-Path $PSScriptRoot -Parent
$addon = Join-Path $project 'addon'
$dist = Join-Path $project 'dist'
New-Item -ItemType Directory -Force $dist | Out-Null
$manifest = Get-Content -Raw (Join-Path $addon 'manifest.json') | ConvertFrom-Json
foreach ($script in @('bootstrap.js','core.js','view.js','shortcuts.js','popup.js','rich-text.js','workflow.js')) {
    & node --check (Join-Path $addon $script)
    if ($LASTEXITCODE -ne 0) { throw "Syntax check failed: $script" }
}
& node --test (Join-Path $project 'tests\core.test.cjs') (Join-Path $project 'tests\storage.test.cjs') (Join-Path $project 'tests\shortcuts.test.cjs') (Join-Path $project 'tests\rich-text.test.cjs') (Join-Path $project 'tests\review-actions.test.cjs') (Join-Path $project 'tests\workflow.test.cjs')
if ($LASTEXITCODE -ne 0) { throw 'Tests failed' }
$hash = (Get-FileHash (Join-Path $addon 'vendor\ts-fsrs-5.4.2.umd.js')).Hash.ToLower()
if ($hash -ne '59b7444121d0aae5bb969097ed95df38eff4a4f878e459703c63720f6b6a176b') { throw 'Vendored FSRS checksum mismatch' }
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression
$out = Join-Path $dist "annotation-flashcards-$($manifest.version).xpi"
if (Test-Path -LiteralPath $out) { Remove-Item -LiteralPath $out }
$zip=[IO.Compression.ZipFile]::Open($out,[IO.Compression.ZipArchiveMode]::Create)
try {
    foreach($file in Get-ChildItem -LiteralPath $addon -File -Recurse) {
        $relative=$file.FullName.Substring($addon.Length+1).Replace('\','/')
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$file.FullName,$relative,[IO.Compression.CompressionLevel]::Optimal) | Out-Null
    }
} finally { $zip.Dispose() }
$verify=[IO.Compression.ZipFile]::OpenRead($out)
try {
    if(!$verify.GetEntry('vendor/ts-fsrs-5.4.2.umd.js')) {throw 'Invalid archive paths'}
    if($verify.GetEntry('integration.js')) {throw 'Test fixture leaked into release'}
} finally {$verify.Dispose()}
Get-FileHash $out | Format-List
Write-Output "Built $out"

$ErrorActionPreference='Stop'
$project=Split-Path $PSScriptRoot -Parent
$dist=Join-Path $project 'dist'
New-Item -ItemType Directory -Force $dist | Out-Null
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression
$version=(Get-Content -Raw (Join-Path $project 'addon\manifest.json') | ConvertFrom-Json).version
$out=Join-Path $dist "annotation-flashcards-$version-source.zip"
if(Test-Path -LiteralPath $out){Remove-Item -LiteralPath $out}
$files=@()
foreach($folder in @('addon','tests','scripts','docs','.github')){$files+=Get-ChildItem -LiteralPath (Join-Path $project $folder) -File -Recurse -Force}
foreach($name in @('README.md','LICENSE','NOTICE','CONTRIBUTING.md','SECURITY.md','CHANGELOG.md','.gitignore','.gitattributes')){$files+=Get-Item -LiteralPath (Join-Path $project $name)}
$zip=[IO.Compression.ZipFile]::Open($out,[IO.Compression.ZipArchiveMode]::Create)
try{foreach($file in $files){
    $entry='zotero-flashcards/'+$file.FullName.Substring($project.Length+1).Replace('\','/')
    [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$file.FullName,$entry,[IO.Compression.CompressionLevel]::Optimal)|Out-Null
}}finally{$zip.Dispose()}
$lines=Get-ChildItem -LiteralPath $dist -File | Where-Object {$_.Name -in @("annotation-flashcards-$version.xpi","annotation-flashcards-$version-source.zip")} | ForEach-Object {((Get-FileHash -LiteralPath $_.FullName).Hash.ToLower())+'  '+$_.Name}
$lines | Set-Content -Encoding ascii (Join-Path $dist 'SHA256SUMS.txt')
Get-Content (Join-Path $dist 'SHA256SUMS.txt')

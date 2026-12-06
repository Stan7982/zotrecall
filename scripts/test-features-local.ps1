param([string]$TestDirectory='test-runtime-features')
$ErrorActionPreference='Stop'
$project=Split-Path $PSScriptRoot -Parent
if($TestDirectory -notmatch '^test-runtime[-a-z0-9]*$'){throw 'Use a test-runtime name within this project'}
$testRoot=Join-Path $project $TestDirectory
$profile=Join-Path $testRoot 'profile'
$data=Join-Path $testRoot 'data'
$extension=Join-Path $profile 'extensions\annotation-flashcards@local.zotero'
if (Test-Path (Join-Path $data 'zotero.sqlite')) { throw 'Use a fresh test-runtime directory for this fixture test.' }
New-Item -ItemType Directory -Force $profile,$data,$extension | Out-Null
Copy-Item (Join-Path $project 'addon\*') $extension -Recurse -Force
Copy-Item (Join-Path $project 'tests\features-integration.js') $extension
Copy-Item (Join-Path $project 'tests\integration.js') $extension
$fixture=Join-Path $extension 'integration.js'
$fixtureText=Get-Content -Raw -Encoding UTF8 $fixture
$fixtureText=$fixtureText.Replace("{ok:true,version:Zotero.version,checks});","{ok:true,version:Zotero.version,checks}); Services.scriptloader.loadSubScript(p.root+'features-integration.js',p);")
[IO.File]::WriteAllText($fixture,$fixtureText,[Text.UTF8Encoding]::new($false))
Add-Content -LiteralPath (Join-Path $extension 'bootstrap.js') -Value "`nvar productionStartup=startup; startup=async function(data){await productionStartup(data); Services.scriptloader.loadSubScript(Flashcards.root+'integration.js',Flashcards);};"
$dataJSON=ConvertTo-Json $data -Compress
@"
user_pref("extensions.autoDisableScopes", 0);
user_pref("extensions.enabledScopes", 15);
user_pref("extensions.zotero.dataDir", $dataJSON);
user_pref("extensions.zotero.useDataDir", true);
user_pref("extensions.zotero.firstRun.skipFirefoxProfileAccessCheck", true);
user_pref("extensions.zotero.firstRun2", false);
user_pref("extensions.zotero.sync.autoSync", false);
user_pref("app.update.auto", false);
"@ | Set-Content -Encoding utf8 (Join-Path $profile 'user.js')
Start-Process -FilePath 'C:\Program Files\Zotero\zotero.exe' -ArgumentList @('-no-remote','-profile',('"'+$profile+'"'),'-ZoteroDebugText') -WindowStyle Hidden -RedirectStandardOutput (Join-Path $testRoot 'stdout.log') -RedirectStandardError (Join-Path $testRoot 'stderr.log') -PassThru | Select-Object Id
Write-Output "Result will be written to $data\annotation-flashcards\integration-result.json"

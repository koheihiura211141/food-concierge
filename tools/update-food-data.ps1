# 文部科学省の公表ファイルを取得し、ExcelのXMLを抽出してJSONへ変換する。
$ErrorActionPreference='Stop'
$toolDirectory=if($PSScriptRoot){$PSScriptRoot}else{Join-Path (Get-Location) 'tools'}
$projectRoot=Split-Path $toolDirectory -Parent
$sourceDirectory=Join-Path $toolDirectory 'sources'
New-Item -ItemType Directory -Force $sourceDirectory | Out-Null
$files=@(
 @('mext-2023-20260327.xlsx','https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx'),
 @('mext-fatty-acids-20260327.xlsx','https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_09.xlsx'),
 @('mext-errata-20260327.xlsx','https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_16.xlsx')
)
foreach($file in $files){Invoke-WebRequest -UseBasicParsing -Uri $file[1] -OutFile (Join-Path $sourceDirectory $file[0])}
$tokyo=[TimeZoneInfo]::FindSystemTimeZoneById('Tokyo Standard Time')
$date=[TimeZoneInfo]::ConvertTimeFromUtc([DateTime]::UtcNow,$tokyo).ToString('yyyy-MM-dd')
[IO.File]::WriteAllText((Join-Path $sourceDirectory 'retrieval.json'),('{"retrievedDate":"'+$date+'"}'),(New-Object Text.UTF8Encoding $false))
$reader=[ScriptBlock]::Create([IO.File]::ReadAllText((Join-Path $toolDirectory 'read-xlsx.ps1')))
& $reader -InputFile (Join-Path $sourceDirectory $files[0][0]) -OutputFile (Join-Path $sourceDirectory 'main-rows.json')
& $reader -InputFile (Join-Path $sourceDirectory $files[1][0]) -OutputFile (Join-Path $sourceDirectory 'fat-rows.json')
& $reader -InputFile (Join-Path $sourceDirectory $files[2][0]) -OutputFile (Join-Path $sourceDirectory 'errata-rows.json')
node (Join-Path $toolDirectory 'import-foods.mjs')
if($LASTEXITCODE -ne 0){throw '食品データ生成が失敗しました。'}

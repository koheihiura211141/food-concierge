param([Parameter(Mandatory=$true)][string]$InputFile,[Parameter(Mandatory=$true)][string]$OutputFile,[string]$Sheet='xl/worksheets/sheet1.xml')
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::OpenRead([IO.Path]::GetFullPath($InputFile))
function XmlEntry($name){$entry=$zip.GetEntry($name);if(!$entry){return $null};$reader=New-Object IO.StreamReader($entry.Open());try{[xml]$reader.ReadToEnd()}finally{$reader.Dispose()}}
try{
 $shared=XmlEntry 'xl/sharedStrings.xml';$strings=New-Object 'System.Collections.Generic.List[string]';if($shared){foreach($si in $shared.sst.si){$parts=$si.SelectNodes('./*[local-name()="t"] | ./*[local-name()="r"]/*[local-name()="t"]');$strings.Add(($parts | ForEach-Object {$_.InnerText}) -join '')}}
 $xml=XmlEntry $Sheet;$rows=New-Object 'System.Collections.Generic.List[object]'
 foreach($r in $xml.worksheet.sheetData.row){$record=[ordered]@{row=[int]$r.r};foreach($c in $r.c){$column=$c.r -replace '\d','';$v=$c.v;if($c.t -eq 's'){$v=$strings[[int]$c.v]}elseif($c.t -eq 'inlineStr'){$v=$c.is.InnerText};if($null -ne $v){$record[$column]=[string]$v}};$rows.Add($record)}
 $json=ConvertTo-Json -InputObject @($rows.ToArray()) -Depth 5
 [IO.File]::WriteAllText([IO.Path]::GetFullPath($OutputFile),$json,(New-Object Text.UTF8Encoding $false))
}finally{$zip.Dispose()}

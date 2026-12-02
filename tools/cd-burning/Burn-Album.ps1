param([Parameter(Mandatory=$true)][string]$Job)
$ErrorActionPreference='Stop'
$j=Get-Content -LiteralPath $Job -Raw -Encoding UTF8 | ConvertFrom-Json
if($j.version -ne 1 -or $j.performer -ne 'PrincessTG' -or $j.songwriter -ne 'Kirstin Lathrop' -or !$j.tracks -or $j.tracks.Count -gt 99){throw 'Invalid job'}
function Check-Url($url){$u=[uri]$url;if(!$u.IsAbsoluteUri -or $u.Scheme -ne 'https' -or $u.UserInfo){throw 'HTTPS URL required'};return $u}
function Safe($s){$s=([string]$s -replace '[\\/:*?"<>|\x00-\x1f]','_').Trim().TrimEnd('.');if(!$s){return 'Untitled'};return $s.Substring(0,[Math]::Min(90,$s.Length))}
Get-Command ffmpeg -ErrorAction Stop | Out-Null
$master=New-Object -ComObject IMAPI2.MsftDiscMaster2
if(!$master.IsSupportedEnvironment -or !$master.Count){throw 'No compatible optical drive detected'}
for($i=0;$i -lt $master.Count;$i++){$r=New-Object -ComObject IMAPI2.MsftDiscRecorder2;$r.InitializeDiscRecorder($master.Item($i));Write-Host "$i : $($r.ProductId) $($r.VolumePathNames -join ', ')";}
$n=0;if(![int]::TryParse((Read-Host 'Select drive number'),[ref]$n) -or $n -lt 0 -or $n -ge $master.Count){throw 'Invalid drive'}
$rec=New-Object -ComObject IMAPI2.MsftDiscRecorder2
$rec.InitializeDiscRecorder($master.Item($n))
Write-Host "Album: $($j.album) - $($j.tracks.Count) tracks"
$mode=Read-Host 'Type DATA for tagged MP3 CD or AUDIO for audio CD with mandatory CD-Text'
if($mode -notin @('DATA','AUDIO')){throw 'Cancelled'}
if($mode -eq 'AUDIO'){
 $dao=Get-Command cdrdao.exe -CommandType Application -ErrorAction SilentlyContinue
 if(!$dao){throw 'CD-Text requires cdrdao 1.2.6. Install it and add its folder to PATH. No disc was written.'}
 & $dao.Source scanbus
 if($LASTEXITCODE -ne 0){throw 'CD-Text drive scan failed. No disc was written.'}
 $device=Read-Host 'Enter the cdrdao device ID for the selected HP drive (from scanbus)'
 if($device -notmatch '^[A-Za-z0-9,.:/_-]+
$dir=Join-Path ([IO.Path]::GetTempPath()) ('ptg-cd-'+[guid]::NewGuid())
New-Item -ItemType Directory -Path $dir | Out-Null
try{
 $out=Join-Path $dir 'disc';New-Item -ItemType Directory -Path $out | Out-Null
 if($mode -eq 'DATA'){
 $art=Join-Path $dir 'art';$cover=Join-Path $dir 'cover.jpg'
 Invoke-WebRequest -UseBasicParsing -Uri (Check-Url $j.artwork) -OutFile $art
 & ffmpeg -nostdin -loglevel error -i $art -frames:v 1 -y $cover
 if($LASTEXITCODE -ne 0){throw 'Artwork conversion failed'}
 }
 $i=0;$raws=@()
 foreach($t in $j.tracks){
  $i++;$u=Check-Url $t.url
  if($u.Host -ne 'firebasestorage.googleapis.com' -or !$u.AbsolutePath.StartsWith('/v0/b/music-and-poetry.firebasestorage.app/o/')){throw 'Unexpected audio source'}
  $src=Join-Path $dir 'source.mp3';Invoke-WebRequest -UseBasicParsing -Uri $u -OutFile $src
  Write-Host "Preparing $i : $($t.title)"
  if($mode -eq 'DATA'){
   $dest=Join-Path $out ('{0:00} - {1}.mp3' -f $i,(Safe $t.title))
   & ffmpeg -nostdin -loglevel error -i $src -i $cover -map 0:a:0 -map 1:v:0 -c:a copy -c:v mjpeg -id3v2_version 3 -metadata "title=$($t.title)" -metadata "album=$($j.album)" -metadata 'artist=PrincessTG' -metadata 'album_artist=PrincessTG' -metadata 'composer=Kirstin Lathrop' -metadata 'lyricist=Kirstin Lathrop' -metadata "track=$i/$($j.tracks.Count)" -disposition:v:0 attached_pic -y $dest
  }else{
   $dest=Join-Path $dir "$i.wav"
   & ffmpeg -nostdin -loglevel error -i $src -map 0:a:0 -ar 44100 -ac 2 -c:a pcm_s16le -f wav -y $dest
   if($LASTEXITCODE -eq 0){$raws+= $dest}
  }
  if($LASTEXITCODE -ne 0){throw 'Audio preparation failed'}
 }
 if($mode -eq 'DATA'){
  Copy-Item $cover (Join-Path $out 'cover.jpg')
  $writer=New-Object -ComObject IMAPI2.MsftDiscFormat2Data
  $writer.Recorder=$rec;$writer.ClientName='PrincessTG';$writer.ForceMediaToBeClosed=$true
  if(!$writer.IsCurrentMediaSupported($rec) -or !$writer.MediaHeuristicallyBlank){throw 'Insert blank compatible media'}
  $fsi=New-Object -ComObject IMAPI2FS.MsftFileSystemImage
  $fsi.ChooseImageDefaults($rec);$fsi.FileSystemsToCreate=3;$fsi.VolumeName='PRINCESSTG'
  $fsi.Root.AddTree($out,$false);$image=$fsi.CreateResultImage()
  if($image.TotalBlocks -gt $writer.FreeSectorsOnMedia){throw 'Disc too small'}
  if((Read-Host 'Type BURN to write the disc') -cne 'BURN'){throw 'Cancelled'}
  $imageStream=$image.ImageStream
  $writer.Write($imageStream)
 }else{
  & (Join-Path $PSScriptRoot 'Burn-CDText.ps1') -JobData $j -Directory $dir -Device $device -Engine $dao.Source -Recorder $rec

 }
 if($mode -eq 'DATA'){Write-Host 'Disc writing completed. Verify playback before distribution.'}
}finally{
 # Release COM references before deleting the source files held by the image.
 foreach($name in @('stream','imageStream','image','fsi','writer','rec','r','master')){
  $v=Get-Variable -Name $name -ValueOnly -ErrorAction SilentlyContinue
  if($null -ne $v -and [Runtime.InteropServices.Marshal]::IsComObject($v)){
   try{[void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($v)}catch{}
  }
  Remove-Variable -Name $name -ErrorAction SilentlyContinue
 }
 [GC]::Collect()
 [GC]::WaitForPendingFinalizers()
 [GC]::Collect()
 for($attempt=0;$attempt -lt 6;$attempt++){
  try{if(Test-Path -LiteralPath $dir){Remove-Item -LiteralPath $dir -Recurse -Force -ErrorAction Stop};break}
  catch{if($attempt -eq 5){Write-Warning "Temporary cleanup incomplete: $dir. Delete it after the program exits."}else{Start-Sleep -Milliseconds 500}}
 }
}
){throw 'Invalid device identifier'}
 & $dao.Source drive-info --device $device
 if($LASTEXITCODE -ne 0){throw 'Drive check failed. No disc was written.'}
}
$dir=Join-Path ([IO.Path]::GetTempPath()) ('ptg-cd-'+[guid]::NewGuid())
New-Item -ItemType Directory -Path $dir | Out-Null
try{
 $out=Join-Path $dir 'disc';New-Item -ItemType Directory -Path $out | Out-Null
 $art=Join-Path $dir 'art';$cover=Join-Path $dir 'cover.jpg'
 Invoke-WebRequest -UseBasicParsing -Uri (Check-Url $j.artwork) -OutFile $art
 & ffmpeg -nostdin -loglevel error -i $art -frames:v 1 -y $cover
 if($LASTEXITCODE -ne 0){throw 'Artwork conversion failed'}
 $i=0;$raws=@()
 foreach($t in $j.tracks){
  $i++;$u=Check-Url $t.url
  if($u.Host -ne 'firebasestorage.googleapis.com' -or !$u.AbsolutePath.StartsWith('/v0/b/music-and-poetry.firebasestorage.app/o/')){throw 'Unexpected audio source'}
  $src=Join-Path $dir 'source.mp3';Invoke-WebRequest -UseBasicParsing -Uri $u -OutFile $src
  Write-Host "Preparing $i : $($t.title)"
  if($mode -eq 'DATA'){
   $dest=Join-Path $out ('{0:00} - {1}.mp3' -f $i,(Safe $t.title))
   & ffmpeg -nostdin -loglevel error -i $src -i $cover -map 0:a:0 -map 1:v:0 -c:a copy -c:v mjpeg -id3v2_version 3 -metadata "title=$($t.title)" -metadata "album=$($j.album)" -metadata 'artist=PrincessTG' -metadata 'album_artist=PrincessTG' -metadata 'composer=Kirstin Lathrop' -metadata 'lyricist=Kirstin Lathrop' -metadata "track=$i/$($j.tracks.Count)" -disposition:v:0 attached_pic -y $dest
  }else{
   $dest=Join-Path $dir "$i.pcm"
   & ffmpeg -nostdin -loglevel error -i $src -map 0:a:0 -ar 44100 -ac 2 -f s16le -y $dest
   if($LASTEXITCODE -eq 0){$f=[IO.File]::OpenWrite($dest);try{$size=[long]([Math]::Ceiling($f.Length/2352.0)*2352);$f.SetLength($size)}finally{$f.Dispose()};$raws+= $dest}
  }
  if($LASTEXITCODE -ne 0){throw 'Audio preparation failed'}
 }
 if($mode -eq 'DATA'){
  Copy-Item $cover (Join-Path $out 'cover.jpg')
  $writer=New-Object -ComObject IMAPI2.MsftDiscFormat2Data
  $writer.Recorder=$rec;$writer.ClientName='PrincessTG';$writer.ForceMediaToBeClosed=$true
  if(!$writer.IsCurrentMediaSupported($rec) -or !$writer.MediaHeuristicallyBlank){throw 'Insert blank compatible media'}
  $fsi=New-Object -ComObject IMAPI2FS.MsftFileSystemImage
  $fsi.ChooseImageDefaults($rec);$fsi.FileSystemsToCreate=3;$fsi.VolumeName='PRINCESSTG'
  $fsi.Root.AddTree($out,$false);$image=$fsi.CreateResultImage()
  if($image.TotalBlocks -gt $writer.FreeSectorsOnMedia){throw 'Disc too small'}
  if((Read-Host 'Type BURN to write the disc') -cne 'BURN'){throw 'Cancelled'}
  $imageStream=$image.ImageStream
  $writer.Write($imageStream)
 }else{
  $writer=New-Object -ComObject IMAPI2.MsftDiscFormat2TrackAtOnce
  $writer.Recorder=$rec;$writer.ClientName='PrincessTG'
  if(!$writer.IsCurrentMediaSupported($rec)){throw 'Insert blank CD-R or CD-RW'}
  if((Read-Host 'Confirm blank CD and type BURN') -cne 'BURN'){throw 'Cancelled'}
  $writer.PrepareMedia()
  try{
   foreach($p in $raws){
    $stream=New-Object -ComObject ADODB.Stream;$stream.Type=1;$stream.Open()
    try{$stream.LoadFromFile($p);$writer.AddAudioTrack($stream)}finally{$stream.Close()}
   }
  }finally{$writer.ReleaseMedia()}
 }
 Write-Host 'Disc writing completed. Verify playback before distribution.'
}finally{
 # Release COM references before deleting the source files held by the image.
 foreach($name in @('stream','imageStream','image','fsi','writer','rec','r','master')){
  $v=Get-Variable -Name $name -ValueOnly -ErrorAction SilentlyContinue
  if($null -ne $v -and [Runtime.InteropServices.Marshal]::IsComObject($v)){
   try{[void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($v)}catch{}
  }
  Remove-Variable -Name $name -ErrorAction SilentlyContinue
 }
 [GC]::Collect()
 [GC]::WaitForPendingFinalizers()
 [GC]::Collect()
 for($attempt=0;$attempt -lt 6;$attempt++){
  try{if(Test-Path -LiteralPath $dir){Remove-Item -LiteralPath $dir -Recurse -Force -ErrorAction Stop};break}
  catch{if($attempt -eq 5){Write-Warning "Temporary cleanup incomplete: $dir. Delete it after the program exits."}else{Start-Sleep -Milliseconds 500}}
 }
}

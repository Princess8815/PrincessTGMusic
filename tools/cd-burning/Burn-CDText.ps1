param(
 [Parameter(Mandatory=$true)]$JobData,
 [Parameter(Mandatory=$true)][string]$Directory,
 [Parameter(Mandatory=$true)][string]$Device,
 [Parameter(Mandatory=$true)][string]$Engine,
 [Parameter(Mandatory=$true)]$Recorder,
 [switch]$SkipSimulation,[switch]$DryRun,[ValidateRange(1,25)][int]$Copies=1,[string]$MasterDir
)
$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot 'Wait-BlankDisc.ps1')
function Quote-Text([string]$s){
 if([string]::IsNullOrWhiteSpace($s) -or $s -match '[\x00-\x1f\x7f]' -or $s.Contains('"') -or $s.Contains('\')){throw 'Unsupported CD-Text characters; no disc written.'}
 return '"'+$s+'"'
}
function Text-Lines([string]$title){
 @('TITLE '+(Quote-Text $title);'PERFORMER '+(Quote-Text $JobData.performer);'SONGWRITER '+(Quote-Text $JobData.songwriter))
}
function Invoke-Dao([string[]]$Arguments){
 & $Engine @Arguments
 if($LASTEXITCODE -ne 0){throw "cdrdao failed (exit $LASTEXITCODE): $($Arguments[0])"}
}
$lines=@('CD_DA','CD_TEXT {','LANGUAGE_MAP { 0 : EN }','LANGUAGE 0 {')+(Text-Lines $JobData.album)+@('}','}')
for($i=0;$i -lt $JobData.tracks.Count;$i++){
 $lines+=@('TRACK AUDIO','CD_TEXT {','LANGUAGE 0 {')+(Text-Lines $JobData.tracks[$i].title)+@('}','}',('FILE "{0}.wav" 0' -f ($i+1)))
}
function Get-BlankCapacity {
$probe=New-Object -ComObject IMAPI2.MsftDiscFormat2Data
try{
 $probe.Recorder=$Recorder;$probe.ClientName='PrincessTG preflight'
 if(!$probe.IsCurrentMediaSupported($Recorder) -or !$probe.MediaHeuristicallyBlank){throw 'Insert a blank compatible CD. No disc written.'}
 if([int]$probe.CurrentPhysicalMediaType -notin @(2,3)){throw 'Insert CD-R or CD-RW, not DVD. No disc written.'}
 return [long]$probe.FreeSectorsOnMedia
}finally{[void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($probe)}
}
function Get-RecognizedBlankCapacity {
 $capacity=Get-BlankCapacity
 $previousPreference=$ErrorActionPreference
 try{
  $ErrorActionPreference='Continue'
  $check=@(& $Engine disk-info --device $Device 2>&1 | ForEach-Object { $_.ToString() })
  $checkExit=$LASTEXITCODE
 }finally{$ErrorActionPreference=$previousPreference}
 if($checkExit -ne 0 -or ($check -join ' ') -notmatch 'CD-R empty\s*:\s*yes'){throw 'Disc was not confirmed blank by the recording engine.'}
 return $capacity
}
Push-Location -LiteralPath $Directory
try{
 [IO.File]::WriteAllLines((Join-Path $Directory 'album.toc'),[string[]]$lines,(New-Object System.Text.UTF8Encoding($false)))
 Invoke-Dao @('show-toc','album.toc')
 $sizeOutput=@(& $Engine toc-size album.toc)
 if($LASTEXITCODE -ne 0){throw 'Cannot calculate TOC size; no disc written.'}
 $sizeText=($sizeOutput -join [Environment]::NewLine).Trim()
 if($sizeText -notmatch '^\d+$'){throw "Cannot verify TOC sector count: $sizeText"}
 $sectors=[long]$sizeText
 if($sectors -le 0){throw 'Invalid album duration.'}
 if($MasterDir -or $DryRun){
  Invoke-Dao @('read-test','album.toc')
  if($MasterDir){
   if(!(Test-Path -LiteralPath (Join-Path $MasterDir 'album.toc'))){
    $stage=$MasterDir+'.'+[guid]::NewGuid().ToString('N')+'.tmp'
    try{
     New-Item -ItemType Directory -Path $stage -Force|Out-Null
     for($k=1;$k -le $JobData.tracks.Count;$k++){Copy-Item -LiteralPath (Join-Path $Directory "$k.wav") -Destination $stage}
     Copy-Item -LiteralPath (Join-Path $Directory 'album.toc') -Destination $stage
     Copy-Item -LiteralPath (Join-Path $Directory 'master-job.json') -Destination (Join-Path $stage 'job.json')
     if(Test-Path -LiteralPath $MasterDir){Remove-Item -LiteralPath $MasterDir -Recurse -Force}
     Move-Item -LiteralPath $stage -Destination $MasterDir
    }finally{if(Test-Path -LiteralPath $stage){Remove-Item -LiteralPath $stage -Recurse -Force}}
   }
   Write-Host 'Permanent album master ready.'
  }
 }
 if($DryRun){
  Write-Host ("Dry run passed: {0} tracks, {1:N2} minutes. No disc written." -f $JobData.tracks.Count,($sectors/4500))
  return
 }
 for($copy=1;$copy -le $Copies;$copy++){
 if($copy -gt 1){
  if((Read-BurnAnswer 'reload' "Insert a NEW blank disc for copy $copy of $Copies." 'READY') -cne 'READY'){throw 'Batch cancelled; earlier discs unchanged.'}
  Write-Host 'PTG_PHASE reload'
 }
 Write-Host "PTG_DISC_START $copy $Copies"
 $capacity=Wait-BlankDisc { Get-RecognizedBlankCapacity }
 if($sectors -gt $capacity){throw "Album exceeds available CD capacity ($sectors / $capacity sectors). No disc written."}
 Write-Host ("Album duration approximately {0:N2} minutes; capacity {1:N2} minutes." -f ($sectors/4500),($capacity/4500))
 if(!$SkipSimulation -and $copy -eq 1){
 Write-Host 'PTG_PHASE simulate'
 Write-Host 'Starting laser-off simulation. This does not write music to the disc.'
 Invoke-Dao @('simulate','--device',$Device,'album.toc')
 Write-Host 'Simulation passed. CD-Text is included in the mastering layout.'
 Write-Host 'Manually eject the disc, reinsert the SAME disc, and close the tray fully.'
 if((Read-BurnAnswer 'reload' 'Eject and reinsert the same blank disc, then confirm that the tray is closed.' 'READY') -cne 'READY'){throw 'Cancelled; no disc written.'}
 Write-Host 'PTG_PHASE reload'
 $null=Wait-BlankDisc { Get-RecognizedBlankCapacity }
 }
 $capacity=Wait-BlankDisc { Get-RecognizedBlankCapacity }
 if($capacity -lt $sectors){throw 'Disc capacity changed; no further disc written.'}
 if((Read-BurnAnswer 'burn' "Confirm physical recording of copy $copy of $Copies with CD-Text." 'BURN') -cne 'BURN'){throw 'Cancelled; no disc written.'}
 $capacity=Wait-BlankDisc { Get-RecognizedBlankCapacity }
 if($capacity -lt $sectors){throw 'Disc capacity changed after confirmation; no further disc written.'}
 Write-Host 'PTG_PHASE write'
 Invoke-Dao @('write','--device',$Device,'album.toc')
 Write-Host 'PTG_PHASE verify'
 Write-Host 'Audio CD writing completed. Reading CD-Text back from disc.'
 try{
  Remove-Item -LiteralPath 'verified.toc' -Force -ErrorAction SilentlyContinue
  Invoke-Dao @('read-toc','--device',$Device,'verified.toc')
  $actual=Get-Content -LiteralPath 'verified.toc' -Raw -Encoding UTF8
  $parts=[regex]::Split($actual,'(?m)^\s*TRACK\s+AUDIO\b')
  if($parts.Count -ne ($JobData.tracks.Count+1)){throw 'Track count differs from expected.'}
  for($i=0;$i -lt $parts.Count;$i++){
   $title=if($i -eq 0){$JobData.album}else{$JobData.tracks[$i-1].title}
   foreach($line in (Text-Lines $title)){
    $pattern='(?m)^\s*'+[regex]::Escape(($line -split ' ',2)[0])+'\s+'+[regex]::Escape(($line -split ' ',2)[1])+'\s*$'
    if($parts[$i] -cnotmatch $pattern){throw "Missing or mismatched CD-Text field at section $i : $line"}
   }
  }
  Write-Host 'Verified CD-Text: album title, all track titles, performer and songwriter.'
 }catch{
  throw "Disc was written, but CD-Text readback could not be verified: $($_.Exception.Message). Batch stopped; do not burn again automatically."
 }
 Write-Host "Copy $copy of $Copies verified."
 # Eject only after successful readback; never interrupt recording or dry runs.
 try{
  $Recorder.EjectMedia()
  Write-Host 'Verified disc ejected. Remove the completed CD.'
 }catch{
  Write-Warning 'Disc verified successfully, but automatic eject failed. Open the tray manually.'
 }
 }
}finally{Pop-Location}

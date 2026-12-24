# Poll recognition only: never write, erase or eject a disc here.
function Wait-BlankDisc([scriptblock]$Probe,[int]$TimeoutSeconds=25,[int]$IntervalMilliseconds=1000) {
 $timer=[Diagnostics.Stopwatch]::StartNew()
 do {
  try {return (& $Probe)} catch {$lastError=$_.Exception.Message}
  if($timer.Elapsed.TotalSeconds -ge $TimeoutSeconds){break}
  Start-Sleep -Milliseconds $IntervalMilliseconds
 }while($true)
 throw "No blank compatible CD recognized after waiting $TimeoutSeconds seconds. $lastError No disc written."
}

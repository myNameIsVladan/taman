# Pokreće Blender sa niskim prioritetom kad ima mjesta na grafičkoj (MB) i u memoriji (MB). Ne dira tuđe procese.
param([string]$Skripta, [string]$Arg, [int]$Mem = 3000, [int]$Graf = 1200, [int]$Najduze = 5400)
$B = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'; $d = $PSScriptRoot; $t0 = Get-Date; $dobro = 0
$log = "$d\..\renderi\log-" + [guid]::NewGuid().ToString('N').Substring(0, 6)
# Moji renderi idu jedan po jedan; ako straza prekine zbog memorije (izlaz 3), sacekaj pa ponovi.
$red = New-Object Threading.Mutex($false, 'taman-render'); try { $null = $red.WaitOne() } catch [Threading.AbandonedMutexException] {}
try {
  foreach ($pokusaj in 1..6) {
    $dobro = 0
    while ($dobro -lt 2) {
      $g = [int](nvidia-smi --query-gpu=memory.free --format=csv,noheader,nounits); $o = Get-CimInstance Win32_OperatingSystem
      if ($g -ge $Graf -and $o.FreeVirtualMemory / 1024 -ge $Mem -and $o.FreePhysicalMemory / 1024 -ge 1400) { $dobro++ } else { $dobro = 0 }
      if ($dobro -lt 2) { Start-Sleep 4 }
      if (((Get-Date) - $t0).TotalSeconds -gt $Najduze) { "ODUSTAO: graficka $g MB"; exit 4 }
    }
    "cekao $([int]((Get-Date) - $t0).TotalSeconds) s, pokusaj $pokusaj"
    $p = Start-Process $B -ArgumentList "-b --factory-startup -P $Skripta -- $Arg" -WorkingDirectory $d -NoNewWindow -PassThru -RedirectStandardOutput "$log.log" -RedirectStandardError "$log-g.log"
    $null = $p.Handle; try { $p.PriorityClass = 'BelowNormal' } catch {}
    $p.WaitForExit(); Get-Content "$log.log" | Select-String 'MEM|RENDER|PREKID|Error|Traceback|line |RAZVIJENO|look|glare|OSTALO'; Get-Content "$log-g.log" | Select-String -NotMatch 'Deprecat|compositing_node_group' | Select-Object -First 15; "IZLAZ $($p.ExitCode)"
    if ($p.ExitCode -ne 3) { break }
    Start-Sleep 25
  }
} finally { $red.ReleaseMutex() }
Remove-Item "$log.log", "$log-g.log" -ErrorAction SilentlyContinue

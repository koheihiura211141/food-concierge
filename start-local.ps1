$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath($PSScriptRoot)
$listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 4173)
$types = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.json'='application/json; charset=utf-8'; '.svg'='image/svg+xml'; '.png'='image/png'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'; '.webp'='image/webp'; '.ico'='image/x-icon' }
$listener.Start()
Write-Host 'Open http://127.0.0.1:4173/  (Ctrl+C to stop)'
try {
    while ($true) {
        $client = $listener.AcceptTcpClient()
        try {
            $client.ReceiveTimeout = 3000
            $stream = $client.GetStream()
            $reader = [IO.StreamReader]::new($stream)
            $line = $reader.ReadLine()
            if (-not $line) { continue }
            $request = $line.Split(' ')
            do { $header = $reader.ReadLine() } while ($header)
            $pathname = [Uri]::UnescapeDataString(($request[1] -split '\?')[0])
            if ($pathname.EndsWith('/')) { $pathname += 'index.html' }
            $target = [IO.Path]::GetFullPath((Join-Path $root $pathname.TrimStart('/').Replace('/', '\')))
            $status = '200 OK'
            $mime = $types[[IO.Path]::GetExtension($target).ToLowerInvariant()]
            if (-not $mime) { $mime = 'application/octet-stream' }
            if (-not $target.StartsWith($root + '\', [StringComparison]::OrdinalIgnoreCase) -or $pathname -match '(^|[/\\])\.' -or -not [IO.File]::Exists($target)) {
                $status = '404 Not Found'
                $mime = 'text/plain; charset=utf-8'
                $body = [Text.Encoding]::UTF8.GetBytes('404 File not found')
            } else { $body = [IO.File]::ReadAllBytes($target) }
            $response = [Text.Encoding]::ASCII.GetBytes("HTTP/1.1 $status`r`nContent-Type: $mime`r`nContent-Length: $($body.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n")
            $stream.Write($response, 0, $response.Length)
            if ($request[0] -ne 'HEAD') { $stream.Write($body, 0, $body.Length) }
        } catch { Write-Verbose $_ } finally { $client.Close() }
    }
} finally { $listener.Stop() }

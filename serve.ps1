$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$gamePath = Join-Path $root 'index.html'
if (-not (Test-Path -LiteralPath $gamePath -PathType Leaf)) {
    throw "Game file not found: $gamePath"
}

$port = 8765
$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $port)
$listener.Start()

Write-Host 'Green City is available on this computer only:'
Write-Host "  http://localhost:$port/"
Write-Host 'Press Ctrl+C to stop the server.'

try {
    while ($true) {
        $client = $listener.AcceptTcpClient()
        try {
            $stream = $client.GetStream()
            $reader = [System.IO.StreamReader]::new(
                $stream,
                [System.Text.Encoding]::ASCII,
                $false,
                1024,
                $true
            )
            $requestLine = $reader.ReadLine()
            $parts = @()
            if ($requestLine) {
                $parts = $requestLine.Split(' ')
            }
            $method = if ($parts.Length -gt 0) { $parts[0] } else { '' }
            $requestPath = if ($parts.Length -gt 1) { $parts[1] } else { '' }
            while ($true) {
                $header = $reader.ReadLine()
                if ($null -eq $header -or $header.Length -eq 0) {
                    break
                }
            }

            if (($method -eq 'GET' -or $method -eq 'HEAD') -and
                ($requestPath -eq '/' -or $requestPath -eq '/index.html')) {
                $status = '200 OK'
                $contentType = 'text/html; charset=utf-8'
                $body = [System.IO.File]::ReadAllBytes($gamePath)
            } else {
                $status = '404 Not Found'
                $contentType = 'text/plain; charset=utf-8'
                $body = [System.Text.Encoding]::UTF8.GetBytes('Not found')
            }

            $headers = "HTTP/1.1 $status`r`nContent-Type: $contentType`r`nContent-Length: $($body.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"
            $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($headers)
            $stream.Write($headerBytes, 0, $headerBytes.Length)
            if ($method -ne 'HEAD') {
                $stream.Write($body, 0, $body.Length)
            }
            $stream.Flush()
        } finally {
            $client.Close()
        }
    }
} finally {
    $listener.Stop()
}

# serve.ps1 - Native Windows PowerShell HTTP Server
# Serves static files (html, css, js) from the current folder on http://127.0.0.1:8000/

$port = 8080
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://127.0.0.1:$port/")
$listener.Prefixes.Add("http://localhost:$port/")

try {
    $listener.Start()
    Write-Host "--------------------------------------------------------"
    Write-Host "PhonoCheck Server is running!"
    Write-Host "Local URL:  http://127.0.0.1:$port/"
    Write-Host "To stop the server, close this window or press Ctrl+C."
    Write-Host "--------------------------------------------------------"
    
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response
        
        $urlPath = $request.Url.LocalPath
        if ($urlPath -eq "/") {
            $urlPath = "/index.html"
        }
        
        $localPath = Join-Path (Get-Location) $urlPath.Replace('/', '\').TrimStart('\')
        
        if (Test-Path $localPath -PathType Leaf) {
            # Determine Content Type
            if ($localPath.EndsWith(".html")) {
                $response.ContentType = "text/html; charset=utf-8"
            } elseif ($localPath.EndsWith(".css")) {
                $response.ContentType = "text/css; charset=utf-8"
            } elseif ($localPath.EndsWith(".js")) {
                $response.ContentType = "application/javascript; charset=utf-8"
            } else {
                $response.ContentType = "application/octet-stream"
            }
            
            # Read and send file
            $bytes = [System.IO.File]::ReadAllBytes($localPath)
            $response.ContentLength64 = $bytes.Length
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
        } else {
            # File Not Found
            $response.StatusCode = 404
            $html = "<html><body><h1>404 File Not Found</h1><p>Path: $urlPath</p></body></html>"
            $bytes = [System.Text.Encoding]::UTF8.GetBytes($html)
            $response.ContentLength64 = $bytes.Length
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
        }
        
        $response.Close()
    }
} catch {
    Write-Error $_
} finally {
    $listener.Stop()
}

# PowerShell script to test OCR endpoint with curl

$imageFile = "test-images/simple-document.png"
$url = "http://localhost:3001/api/process-document"

Write-Host "=== Testing OCR with curl ==="
Write-Host "Image file: $imageFile"
Write-Host "URL: $url"
Write-Host ""

if (Test-Path $imageFile) {
    Write-Host "✅ Image file exists"
    
    # Use Invoke-RestMethod to upload the file
    try {
        $form = @{
            document = Get-Item $imageFile
        }
        
        $result = Invoke-RestMethod -Uri $url -Method Post -Form $form
        
        Write-Host "✅ Success! Response:"
        Write-Host ($result | ConvertTo-Json -Depth 3)
    } catch {
        Write-Host "❌ Error occurred:"
        Write-Host $_.Exception.Message
        if ($_.Exception.Response) {
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $responseBody = $reader.ReadToEnd()
            Write-Host "Response body: $responseBody"
        }
    }
} else {
    Write-Host "❌ Image file not found: $imageFile"
}

Write-Host ""
Write-Host "Test completed."
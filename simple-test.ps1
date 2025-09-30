# Simple File Processing Test
Write-Host "Starting File Processing Tests..." -ForegroundColor Green

$ApiBaseUrl = "http://localhost:3001"
$TestResults = @()

# Test server availability
try {
    Write-Host "Checking server availability..." -ForegroundColor Yellow
    $response = Invoke-WebRequest -Uri $ApiBaseUrl -Method GET -TimeoutSec 5 -ErrorAction Stop
    Write-Host "Server is accessible" -ForegroundColor Green
} catch {
    Write-Host "Server is not accessible: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Make sure the development server is running with: npm run dev" -ForegroundColor Yellow
    exit 1
}

# Create test directory
$TestDir = "test-files"
if (!(Test-Path $TestDir)) {
    New-Item -ItemType Directory -Path $TestDir -Force | Out-Null
}

# Create simple test files
Write-Host "Creating test files..." -ForegroundColor Yellow

# Simple PDF content
$pdfContent = "%PDF-1.4`n1 0 obj`n<</Type/Catalog/Pages 2 0 R>>`nendobj`n2 0 obj`n<</Type/Pages/Kids[3 0 R]/Count 1>>`nendobj`n3 0 obj`n<</Type/Page/Parent 2 0 R/Contents 4 0 R>>`nendobj`n4 0 obj`n<</Length 20>>`nstream`nBT /F1 12 Tf (Test) Tj ET`nendstream`nendobj`nxref`n0 5`ntrailer<</Size 5/Root 1 0 R>>`nstartxref`n200`n%%EOF"
$pdfPath = Join-Path $TestDir "test.pdf"
[System.IO.File]::WriteAllText($pdfPath, $pdfContent)

# Simple DOCX content
$docxContent = "This is a test DOCX document for processing validation."
$docxPath = Join-Path $TestDir "test.docx"
[System.IO.File]::WriteAllText($docxPath, $docxContent)

# Simple image content (text file simulating image)
$imageContent = "Test image content with readable text for OCR processing."
$imagePath = Join-Path $TestDir "test.jpg"
[System.IO.File]::WriteAllText($imagePath, $imageContent)

Write-Host "Test files created successfully" -ForegroundColor Green

# Function to test file processing
function Test-FileUpload {
    param(
        [string]$FilePath,
        [string]$ContentType,
        [string]$TestName
    )
    
    Write-Host "Testing: $TestName" -ForegroundColor Cyan
    
    try {
        # Read file as bytes
        $fileBytes = [System.IO.File]::ReadAllBytes($FilePath)
        $fileName = Split-Path $FilePath -Leaf
        
        # Create form data
        $boundary = [System.Guid]::NewGuid().ToString()
        $LF = "`r`n"
        
        $bodyLines = @(
            "--$boundary",
            "Content-Disposition: form-data; name=`"file`"; filename=`"$fileName`"",
            "Content-Type: $ContentType",
            "",
            [System.Text.Encoding]::GetEncoding("iso-8859-1").GetString($fileBytes),
            "--$boundary--"
        )
        
        $body = [System.Text.Encoding]::GetEncoding("iso-8859-1").GetBytes($bodyLines -join $LF)
        
        # Make request
        $startTime = Get-Date
        $response = Invoke-WebRequest -Uri "$ApiBaseUrl/api/process-document" -Method POST -Body $body -ContentType "multipart/form-data; boundary=$boundary" -TimeoutSec 30
        $duration = (Get-Date) - $startTime
        
        if ($response.StatusCode -eq 200) {
            $data = $response.Content | ConvertFrom-Json
            if ($data.success) {
                Write-Host "SUCCESS: Extracted $($data.metadata.extractedLength) characters in $([math]::Round($duration.TotalMilliseconds))ms" -ForegroundColor Green
                Write-Host "Method: $($data.metadata.processingMethod)" -ForegroundColor Gray
                return @{ Success = $true; Test = $TestName; Length = $data.metadata.extractedLength }
            } else {
                Write-Host "FAILED: $($data.error)" -ForegroundColor Red
                return @{ Success = $false; Test = $TestName; Error = $data.error }
            }
        } else {
            Write-Host "FAILED: HTTP $($response.StatusCode)" -ForegroundColor Red
            return @{ Success = $false; Test = $TestName; Error = "HTTP $($response.StatusCode)" }
        }
    } catch {
        Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red
        return @{ Success = $false; Test = $TestName; Error = $_.Exception.Message }
    }
}

# Run tests
Write-Host "`nRunning file processing tests..." -ForegroundColor Yellow

$TestResults += Test-FileUpload -FilePath $pdfPath -ContentType "application/pdf" -TestName "PDF Processing"
$TestResults += Test-FileUpload -FilePath $docxPath -ContentType "application/vnd.openxmlformats-officedocument.wordprocessingml.document" -TestName "DOCX Processing"
$TestResults += Test-FileUpload -FilePath $imagePath -ContentType "image/jpeg" -TestName "Image OCR Processing"

# Generate report
Write-Host "`n" + ("=" * 50) -ForegroundColor Yellow
Write-Host "TEST RESULTS SUMMARY" -ForegroundColor Yellow
Write-Host ("=" * 50) -ForegroundColor Yellow

$successful = ($TestResults | Where-Object { $_.Success }).Count
$total = $TestResults.Count
$successRate = if ($total -gt 0) { [math]::Round(($successful / $total) * 100, 1) } else { 0 }

Write-Host "Overall: $successful/$total tests passed ($successRate%)" -ForegroundColor Cyan

foreach ($result in $TestResults) {
    $status = if ($result.Success) { "PASS" } else { "FAIL" }
    $color = if ($result.Success) { "Green" } else { "Red" }
    Write-Host "$($result.Test): $status" -ForegroundColor $color
    if (!$result.Success) {
        Write-Host "  Error: $($result.Error)" -ForegroundColor Red
    } elseif ($result.Length) {
        Write-Host "  Extracted: $($result.Length) characters" -ForegroundColor Gray
    }
}

if ($successful -eq $total) {
    Write-Host "`nAll tests passed! File processing system is working correctly." -ForegroundColor Green
} else {
    Write-Host "`nSome tests failed. Check the errors above." -ForegroundColor Yellow
}

Write-Host "`nTest execution completed." -ForegroundColor Green
# Final File Processing Test with Real Files
Write-Host "Starting comprehensive file processing test..." -ForegroundColor Green

$ApiBaseUrl = "http://localhost:3001"
$TestResults = @()

# Test server availability
try {
    Write-Host "Checking server availability..." -ForegroundColor Yellow
    $response = Invoke-WebRequest -Uri $ApiBaseUrl -Method GET -TimeoutSec 5 -ErrorAction Stop
    Write-Host "Server is accessible (Status: $($response.StatusCode))" -ForegroundColor Green
} catch {
    Write-Host "Server is not accessible: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Make sure the development server is running with: npm run dev" -ForegroundColor Yellow
    exit 1
}

# Function to test file processing
function Test-FileProcessing {
    param(
        [string]$FilePath,
        [string]$ContentType,
        [string]$TestName
    )
    
    Write-Host "\nTesting: $TestName" -ForegroundColor Cyan
    Write-Host "File: $FilePath" -ForegroundColor Gray
    
    if (!(Test-Path $FilePath)) {
        Write-Host "ERROR: File not found: $FilePath" -ForegroundColor Red
        return @{ Success = $false; Test = $TestName; Error = "File not found" }
    }
    
    try {
        # Read file as bytes
        $fileBytes = [System.IO.File]::ReadAllBytes($FilePath)
        $fileName = Split-Path $FilePath -Leaf
        
        Write-Host "File size: $($fileBytes.Length) bytes" -ForegroundColor Gray
        
        # Create multipart form data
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
        
        Write-Host "Sending request to API..." -ForegroundColor Gray
        $startTime = Get-Date
        
        $response = Invoke-WebRequest -Uri "$ApiBaseUrl/api/process-document" -Method POST -Body $body -ContentType "multipart/form-data; boundary=$boundary" -TimeoutSec 60 -ErrorAction Stop
        
        $duration = (Get-Date) - $startTime
        
        Write-Host "Response Status: $($response.StatusCode)" -ForegroundColor Gray
        
        if ($response.StatusCode -eq 200) {
            try {
                $data = $response.Content | ConvertFrom-Json
                if ($data.success) {
                    Write-Host "SUCCESS: Extracted $($data.metadata.extractedLength) characters" -ForegroundColor Green
                    Write-Host "Processing method: $($data.metadata.processingMethod)" -ForegroundColor Gray
                    Write-Host "Duration: $([math]::Round($duration.TotalMilliseconds))ms" -ForegroundColor Gray
                    
                    # Show first 100 characters of extracted text
                    $preview = if ($data.documentContext.Length -gt 100) { 
                        $data.documentContext.Substring(0, 100) + "..." 
                    } else { 
                        $data.documentContext 
                    }
                    Write-Host "Text preview: $preview" -ForegroundColor Gray
                    
                    return @{ 
                        Success = $true; 
                        Test = $TestName; 
                        Length = $data.metadata.extractedLength;
                        Method = $data.metadata.processingMethod;
                        Duration = [math]::Round($duration.TotalMilliseconds)
                    }
                } else {
                    Write-Host "FAILED: $($data.error)" -ForegroundColor Red
                    return @{ Success = $false; Test = $TestName; Error = $data.error }
                }
            } catch {
                Write-Host "FAILED: Invalid JSON response" -ForegroundColor Red
                Write-Host "Response content: $($response.Content)" -ForegroundColor Red
                return @{ Success = $false; Test = $TestName; Error = "Invalid JSON response" }
            }
        } else {
            Write-Host "FAILED: HTTP $($response.StatusCode)" -ForegroundColor Red
            Write-Host "Response: $($response.Content)" -ForegroundColor Red
            return @{ Success = $false; Test = $TestName; Error = "HTTP $($response.StatusCode)" }
        }
    } catch {
        Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red
        if ($_.Exception.Response) {
            Write-Host "HTTP Status: $($_.Exception.Response.StatusCode)" -ForegroundColor Red
        }
        return @{ Success = $false; Test = $TestName; Error = $_.Exception.Message }
    }
}

# Run tests with real files
Write-Host "\n" + ("=" * 60) -ForegroundColor Yellow
Write-Host "RUNNING FILE PROCESSING TESTS" -ForegroundColor Yellow
Write-Host ("=" * 60) -ForegroundColor Yellow

# Test PDF processing
$TestResults += Test-FileProcessing -FilePath "test-files\real-test.pdf" -ContentType "application/pdf" -TestName "PDF Processing"

# Test text file as DOCX (simulated)
$TestResults += Test-FileProcessing -FilePath "test-files\real-test.txt" -ContentType "text/plain" -TestName "Text File Processing"

# Test PNG image processing
$TestResults += Test-FileProcessing -FilePath "test-files\real-test.png" -ContentType "image/png" -TestName "PNG Image OCR Processing"

# Generate comprehensive report
Write-Host "\n" + ("=" * 60) -ForegroundColor Yellow
Write-Host "COMPREHENSIVE TEST RESULTS" -ForegroundColor Yellow
Write-Host ("=" * 60) -ForegroundColor Yellow

$successful = ($TestResults | Where-Object { $_.Success }).Count
$total = $TestResults.Count
$successRate = if ($total -gt 0) { [math]::Round(($successful / $total) * 100, 1) } else { 0 }

Write-Host "\nOVERALL RESULTS:" -ForegroundColor Cyan
Write-Host "Tests Passed: $successful/$total ($successRate%)" -ForegroundColor Cyan

Write-Host "\nDETAILED RESULTS:" -ForegroundColor Cyan
foreach ($result in $TestResults) {
    $status = if ($result.Success) { "PASS" } else { "FAIL" }
    $color = if ($result.Success) { "Green" } else { "Red" }
    
    Write-Host "\n$($result.Test): $status" -ForegroundColor $color
    
    if ($result.Success) {
        Write-Host "  Extracted: $($result.Length) characters" -ForegroundColor Gray
        Write-Host "  Method: $($result.Method)" -ForegroundColor Gray
        Write-Host "  Duration: $($result.Duration)ms" -ForegroundColor Gray
    } else {
        Write-Host "  Error: $($result.Error)" -ForegroundColor Red
    }
}

Write-Host "\n" + ("=" * 60) -ForegroundColor Yellow

if ($successful -eq $total) {
    Write-Host "ALL TESTS PASSED! File processing system is fully functional." -ForegroundColor Green
    Write-Host "The system successfully supports:" -ForegroundColor Green
    Write-Host "  - PDF document processing" -ForegroundColor Gray
    Write-Host "  - Text file processing" -ForegroundColor Gray
    Write-Host "  - Image OCR processing" -ForegroundColor Gray
} elseif ($successful -gt 0) {
    Write-Host "PARTIAL SUCCESS: $successful out of $total tests passed." -ForegroundColor Yellow
    Write-Host "Some file processing capabilities are working correctly." -ForegroundColor Yellow
} else {
    Write-Host "ALL TESTS FAILED: File processing system needs attention." -ForegroundColor Red
    Write-Host "Please check the server logs and API implementation." -ForegroundColor Red
}

Write-Host "\nTest execution completed at: $(Get-Date)" -ForegroundColor Green
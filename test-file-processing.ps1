# PowerShell File Processing Test Script
# Tests PDF, DOCX, and Image processing capabilities

Write-Host "🚀 Starting File Processing Tests..." -ForegroundColor Green
Write-Host "🌐 API Base URL: http://localhost:3001" -ForegroundColor Cyan

# Test configuration
$ApiBaseUrl = "http://localhost:3001"
$TestFilesDir = "test-files"
$TestResults = @()

# Create test files directory
if (!(Test-Path $TestFilesDir)) {
    New-Item -ItemType Directory -Path $TestFilesDir -Force | Out-Null
}

# Function to test server availability
function Test-ServerAvailability {
    try {
        Write-Host "🔍 Checking server availability..." -ForegroundColor Yellow
        $response = Invoke-WebRequest -Uri $ApiBaseUrl -Method GET -TimeoutSec 10 -ErrorAction Stop
        Write-Host "✅ Server is running and accessible" -ForegroundColor Green
        return $true
    }
    catch {
        Write-Host "❌ Server is not accessible: $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
}

# Function to create test PDF
function New-TestPDF {
    $pdfContent = @'
%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj

2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj

3 0 obj
<<
/Type /Page
/Parent 2 0 R
/MediaBox [0 0 612 792]
/Contents 4 0 R
/Resources <<
/Font <<
/F1 5 0 R
>>
>>
>>
endobj

4 0 obj
<<
/Length 85
>>
stream
BT
/F1 12 Tf
100 700 Td
(This is a test PDF document for processing.) Tj
0 -20 Td
(It contains readable text content.) Tj
ET
endstream
endobj

5 0 obj
<<
/Type /Font
/Subtype /Type1
/BaseFont /Helvetica
>>
endobj

xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000273 00000 n 
0000000408 00000 n 
trailer
<<
/Size 6
/Root 1 0 R
>>
startxref
489
%%EOF
'@
    
    $filePath = Join-Path $TestFilesDir "sample.pdf"
    [System.IO.File]::WriteAllText($filePath, $pdfContent)
    return $filePath
}

# Function to create test DOCX
function New-TestDOCX {
    $docxContent = "This is test DOCX content for document processing validation."
    $filePath = Join-Path $TestFilesDir "sample.docx"
    [System.IO.File]::WriteAllText($filePath, $docxContent)
    return $filePath
}

# Function to create test image
function New-TestImage {
    param([string]$filename)
    $imageContent = "Test image content with readable text for OCR processing validation."
    $filePath = Join-Path $TestFilesDir $filename
    [System.IO.File]::WriteAllText($filePath, $imageContent)
    return $filePath
}

# Function to test file processing
function Test-FileProcessing {
    param(
        [string]$FilePath,
        [string]$FileType,
        [string]$Description
    )
    
    try {
        Write-Host "`n🧪 Testing: $Description" -ForegroundColor Cyan
        Write-Host "📁 File: $(Split-Path $FilePath -Leaf)" -ForegroundColor White
        Write-Host "📋 Type: $FileType" -ForegroundColor White
        
        if (!(Test-Path $FilePath)) {
            throw "Test file not found: $FilePath"
        }
        
        $fileInfo = Get-Item $FilePath
        Write-Host "📏 Size: $($fileInfo.Length) bytes" -ForegroundColor White
        
        # Create multipart form data
        $boundary = [System.Guid]::NewGuid().ToString()
        $LF = "`r`n"
        $fileBytes = [System.IO.File]::ReadAllBytes($FilePath)
        $fileName = Split-Path $FilePath -Leaf
        
        $bodyLines = (
            "--$boundary",
            "Content-Disposition: form-data; name=`"file`"; filename=`"$fileName`"",
            "Content-Type: $FileType$LF",
            [System.Text.Encoding]::GetEncoding("iso-8859-1").GetString($fileBytes),
            "--$boundary--$LF"
        ) -join $LF
        
        $body = [System.Text.Encoding]::GetEncoding("iso-8859-1").GetBytes($bodyLines)
        
        # Make API request
        $startTime = Get-Date
        $response = Invoke-WebRequest -Uri "$ApiBaseUrl/api/process-document" -Method POST -Body $body -ContentType "multipart/form-data; boundary=$boundary" -TimeoutSec 30
        $processingTime = (Get-Date) - $startTime
        
        $responseData = $response.Content | ConvertFrom-Json
        
        # Analyze results
        $result = @{
            File = Split-Path $FilePath -Leaf
            Type = $FileType
            Description = $Description
            Success = $response.StatusCode -eq 200 -and $responseData.success
            ProcessingTime = "$([math]::Round($processingTime.TotalMilliseconds))ms"
            ExtractedLength = if ($responseData.metadata.extractedLength) { $responseData.metadata.extractedLength } else { 0 }
            ProcessingMethod = if ($responseData.metadata.processingMethod) { $responseData.metadata.processingMethod } else { "Unknown" }
            Error = if ($responseData.error) { $responseData.error } else { $null }
        }
        
        if ($result.Success) {
            Write-Host "✅ Success! Extracted $($result.ExtractedLength) characters" -ForegroundColor Green
            Write-Host "⚡ Processing time: $($result.ProcessingTime)" -ForegroundColor Green
            Write-Host "🔧 Method: $($result.ProcessingMethod)" -ForegroundColor Green
            
            if ($responseData.documentContext) {
                $preview = $responseData.documentContext.Substring(0, [Math]::Min(100, $responseData.documentContext.Length))
                $ellipsis = if ($responseData.documentContext.Length -gt 100) { "..." } else { "" }
                Write-Host "📄 Content preview: `"$preview$ellipsis`"" -ForegroundColor Gray
            }
        } else {
            Write-Host "❌ Failed: $($result.Error)" -ForegroundColor Red
        }
        
        return $result
        
    } catch {
        Write-Host "💥 Error: $($_.Exception.Message)" -ForegroundColor Red
        return @{
            File = Split-Path $FilePath -Leaf
            Type = $FileType
            Description = $Description
            Success = $false
            Error = $_.Exception.Message
        }
    }
}

# Function to generate test report
function Write-TestReport {
    param([array]$Results)
    
    Write-Host "`n$('=' * 60)" -ForegroundColor Yellow
    Write-Host "📊 FILE PROCESSING TEST REPORT" -ForegroundColor Yellow
    Write-Host "$('=' * 60)" -ForegroundColor Yellow
    
    $successful = ($Results | Where-Object { $_.Success }).Count
    $total = $Results.Count
    
    Write-Host "`n📈 Overall Results: $successful/$total tests passed" -ForegroundColor Cyan
    $successRate = if ($total -gt 0) { [math]::Round(($successful / $total) * 100, 1) } else { 0 }
    Write-Host "✅ Success Rate: $successRate%" -ForegroundColor Cyan
    
    Write-Host "`n📋 Detailed Results:" -ForegroundColor White
    for ($i = 0; $i -lt $Results.Count; $i++) {
        $result = $Results[$i]
        Write-Host "`n$($i + 1). $($result.Description)" -ForegroundColor White
        Write-Host "   File: $($result.File)" -ForegroundColor Gray
        if ($result.Success) {
            Write-Host "   Status: ✅ PASS" -ForegroundColor Green
            Write-Host "   Extracted: $($result.ExtractedLength) characters" -ForegroundColor Gray
            Write-Host "   Method: $($result.ProcessingMethod)" -ForegroundColor Gray
            Write-Host "   Time: $($result.ProcessingTime)" -ForegroundColor Gray
        } else {
            Write-Host "   Status: ❌ FAIL" -ForegroundColor Red
            Write-Host "   Error: $($result.Error)" -ForegroundColor Red
        }
    }
    
    # Recommendations
    Write-Host "`n💡 Recommendations:" -ForegroundColor Yellow
    if ($successful -eq $total -and $total -gt 0) {
        Write-Host "   🎉 All tests passed! The file processing system is working correctly." -ForegroundColor Green
    } else {
        Write-Host "   🔧 Some tests failed. Check the errors above and verify:" -ForegroundColor Yellow
        Write-Host "      - Server is running on the correct port" -ForegroundColor Gray
        Write-Host "      - All required dependencies are installed" -ForegroundColor Gray
        Write-Host "      - File processing endpoints are properly configured" -ForegroundColor Gray
    }
    
    # Save report to file
    $reportData = @{
        timestamp = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
        summary = @{
            total = $total
            successful = $successful
            successRate = "$successRate%"
        }
        results = $Results
    }
    
    $reportPath = "test-report.json"
    $reportData | ConvertTo-Json -Depth 10 | Out-File -FilePath $reportPath -Encoding UTF8
    Write-Host "`n💾 Detailed report saved to: $reportPath" -ForegroundColor Cyan
}

# Main execution
try {
    # Check server availability
    if (!(Test-ServerAvailability)) {
        Write-Host "`n❌ Cannot proceed with tests - server is not accessible" -ForegroundColor Red
        Write-Host "💡 Make sure the development server is running with: npm run dev" -ForegroundColor Yellow
        exit 1
    }
    
    # Create test files
    Write-Host "`n📁 Creating test files..." -ForegroundColor Yellow
    $pdfPath = New-TestPDF
    $docxPath = New-TestDOCX
    $jpegPath = New-TestImage "sample.jpg"
    $pngPath = New-TestImage "sample.png"
    
    Write-Host "✅ Test files created successfully" -ForegroundColor Green
    
    # Run tests for each file type
    $TestResults += Test-FileProcessing -FilePath $pdfPath -FileType "application/pdf" -Description "PDF document test"
    $TestResults += Test-FileProcessing -FilePath $docxPath -FileType "application/vnd.openxmlformats-officedocument.wordprocessingml.document" -Description "DOCX document test"
    $TestResults += Test-FileProcessing -FilePath $jpegPath -FileType "image/jpeg" -Description "JPEG image OCR test"
    $TestResults += Test-FileProcessing -FilePath $pngPath -FileType "image/png" -Description "PNG image OCR test"
    
    # Generate final report
    Write-TestReport -Results $TestResults
    
} catch {
    Write-Host "Test execution failed: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

Write-Host "`nTest execution completed!" -ForegroundColor Green
# Create Real Test Files for Processing
Write-Host "Creating real test files..." -ForegroundColor Green

$TestDir = "test-files"
if (!(Test-Path $TestDir)) {
    New-Item -ItemType Directory -Path $TestDir -Force | Out-Null
}

# Create a simple text file to simulate DOCX (since creating real DOCX is complex)
$docxContent = "This is a test document for DOCX processing. It contains sample text that should be extracted by the document processing API. The content includes multiple sentences to test the extraction capabilities."
$docxPath = Join-Path $TestDir "real-test.txt"
[System.IO.File]::WriteAllText($docxPath, $docxContent, [System.Text.Encoding]::UTF8)
Write-Host "Created text file: $docxPath" -ForegroundColor Yellow

# Create a minimal valid PDF using iText-like structure
$pdfContent = @"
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
/Length 44
>>
stream
BT
/F1 12 Tf
100 700 Td
(Hello World PDF Test) Tj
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
0000000274 00000 n 
0000000370 00000 n 
trailer
<<
/Size 6
/Root 1 0 R
>>
startxref
469
%%EOF
"@

$pdfPath = Join-Path $TestDir "real-test.pdf"
[System.IO.File]::WriteAllText($pdfPath, $pdfContent, [System.Text.Encoding]::ASCII)
Write-Host "Created PDF file: $pdfPath" -ForegroundColor Yellow

# Create a simple image file (1x1 pixel PNG)
$pngBytes = @(
    0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,  # PNG signature
    0x00, 0x00, 0x00, 0x0D,                          # IHDR chunk length
    0x49, 0x48, 0x44, 0x52,                          # IHDR
    0x00, 0x00, 0x00, 0x01,                          # Width: 1
    0x00, 0x00, 0x00, 0x01,                          # Height: 1
    0x08, 0x02,                                      # Bit depth: 8, Color type: 2 (RGB)
    0x00, 0x00, 0x00,                                # Compression, filter, interlace
    0x90, 0x77, 0x53, 0xDE,                          # CRC
    0x00, 0x00, 0x00, 0x0C,                          # IDAT chunk length
    0x49, 0x44, 0x41, 0x54,                          # IDAT
    0x08, 0x99, 0x01, 0x01, 0x00, 0x00, 0x00, 0xFF, 0xFF, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01,  # Image data
    0xE2, 0x21, 0xBC, 0x33,                          # CRC
    0x00, 0x00, 0x00, 0x00,                          # IEND chunk length
    0x49, 0x45, 0x4E, 0x44,                          # IEND
    0xAE, 0x42, 0x60, 0x82                           # CRC
)

$imagePath = Join-Path $TestDir "real-test.png"
[System.IO.File]::WriteAllBytes($imagePath, $pngBytes)
Write-Host "Created PNG file: $imagePath" -ForegroundColor Yellow

Write-Host "All test files created successfully!" -ForegroundColor Green
Write-Host "Files created:" -ForegroundColor Cyan
Write-Host "  - $docxPath (Text file simulating document)" -ForegroundColor Gray
Write-Host "  - $pdfPath (Minimal valid PDF)" -ForegroundColor Gray
Write-Host "  - $imagePath (1x1 pixel PNG)" -ForegroundColor Gray
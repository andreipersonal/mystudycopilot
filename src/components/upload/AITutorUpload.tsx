'use client'

import React, { useState } from 'react'
import { FileUp, ArrowRight, FileText, Loader2, CheckCircle, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { validateFile, getFileTypeDescription, formatFileSize, getAcceptAttribute } from '@/lib/fileValidation'
import { handleUploadError, handleUploadSuccess } from '@/lib/uploadErrorHandler'

interface AITutorUploadProps {
  onUploadComplete?: (documentContext: string) => void
}

export function AITutorUpload({ onUploadComplete }: AITutorUploadProps) {
  const { toast } = useToast()
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [processingStatus, setProcessingStatus] = useState<'idle' | 'uploading' | 'processing' | 'complete'>('idle')

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0]
      
      // Use standardized file validation
      const validationResult = validateFile(selectedFile)
      
      if (!validationResult.isValid) {
        handleUploadError(
          new Error(validationResult.error || 'File validation failed'),
          { context: 'AI Tutor', showToast: true }
        )
        return
      }
      
      setFile(selectedFile)
      setProcessingStatus('idle')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) return

    setUploading(true)
    setProcessingStatus('uploading')
    setUploadProgress(0)

    try {
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 200)

      // Prepare form data
      const formData = new FormData()
      formData.append('file', file)

      // Upload to document processing API
      const response = await fetch('/api/process-document', {
        method: 'POST',
        body: formData
      })

      clearInterval(progressInterval)
      setUploadProgress(100)
      setProcessingStatus('processing')

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error occurred' }))
        throw new Error(errorData.error || `Upload failed with status: ${response.status}`)
      }

      const responseData = await response.json()
      
      if (!responseData.documentContext) {
        throw new Error('No document content extracted')
      }

      // Store the document context in sessionStorage for AI tutor use
      sessionStorage.setItem('documentContextText', responseData.documentContext)
      
      // Also store metadata for reference
      const documentMetadata = {
        fileName: file.name,
        fileSize: file.size,
        uploadedAt: new Date().toISOString(),
        source: 'ai-tutor-upload'
      }
      sessionStorage.setItem('documentMetadata', JSON.stringify(documentMetadata))

      setProcessingStatus('complete')
      
      toast({
        title: "Document uploaded successfully!",
        description: "Your document is ready for AI tutoring.",
        variant: "default"
      })

      // Notify parent component
      if (onUploadComplete) {
        onUploadComplete(responseData.documentContext)
      }

    } catch (error) {
      console.error('Upload error:', error)
      setProcessingStatus('idle')
      
      handleUploadError(error, {
        context: 'AI Tutor',
        showToast: true
      })
    } finally {
      setUploading(false)
      setUploadProgress(0)
    }
  }

  const handleReset = () => {
    setFile(null)
    setProcessingStatus('idle')
    setUploadProgress(0)
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload Document for AI Tutoring
          </CardTitle>
          <CardDescription>
            Upload a PDF document to start an interactive AI tutoring session. The AI will analyze your document and provide personalized assistance.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* File Upload Area */}
            <div className="space-y-2">
              <Label htmlFor="file-upload">Select Document</Label>
              {!file ? (
                <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center hover:border-muted-foreground/50 transition-colors">
                  <FileUp className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Choose a document or image to upload</p>
                    <p className="text-xs text-muted-foreground">Supports: PDF, DOCX, DOC, Images (max 25MB for images, 10MB for documents)</p>
                  </div>
                  <Input
                    id="file-upload"
                    type="file"
                    accept={getAcceptAttribute()}
                    onChange={handleFileChange}
                    className="mt-4 cursor-pointer"
                  />
                </div>
              ) : (
                <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/30">
                  <div className="flex items-center space-x-3">
                    <FileText className="h-8 w-8 text-primary" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleReset}
                    disabled={uploading}
                  >
                    {processingStatus === 'complete' ? 'Upload New' : 'Change'}
                  </Button>
                </div>
              )}
            </div>

            {/* Processing Status */}
            {uploading && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {processingStatus === 'uploading' && 'Uploading document...'}
                    {processingStatus === 'processing' && 'Processing document...'}
                  </span>
                  <span className="font-medium">{uploadProgress}%</span>
                </div>
                <Progress value={uploadProgress} className="w-full" />
              </div>
            )}

            {/* Success State */}
            {processingStatus === 'complete' && (
              <div className="flex items-center justify-center space-y-2 p-4 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800">
                <div className="flex items-center space-x-2 text-green-700 dark:text-green-400">
                  <CheckCircle className="h-5 w-5" />
                  <span className="text-sm font-medium">Document ready for AI tutoring!</span>
                </div>
              </div>
            )}

            {/* Submit Button */}
            {processingStatus !== 'complete' && (
              <Button
                type="submit"
                className="w-full bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate"
                disabled={!file || uploading}
              >
                {uploading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    Upload for AI Tutoring
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
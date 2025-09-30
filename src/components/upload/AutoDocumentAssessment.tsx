'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { 
  FileText, 
  Brain, 
  Target, 
  Clock, 
  BookOpen, 
  CheckCircle, 
  AlertCircle,
  TrendingUp,
  Lightbulb,
  MessageSquare,
  RefreshCw,
  Loader2,
  HelpCircle,
  ArrowRight
} from "lucide-react"
import { useToast } from '@/hooks/use-toast'
import { validateFile, getFileTypeDescription, formatFileSize, getAcceptAttribute } from '@/lib/fileValidation'
import { handleUploadError, handleUploadSuccess } from '@/lib/uploadErrorHandler'

interface AssessmentData {
  assessment: string
  documentContext: string
  metadata: {
    fileName: string
    fileSize: number
    extractedLength: number
    assessmentTimestamp: string
    processingTime: number
  }
}

interface AutoDocumentAssessmentProps {
  onAssessmentComplete?: (data: AssessmentData) => void
}

export function AutoDocumentAssessment({ onAssessmentComplete }: AutoDocumentAssessmentProps) {
  const [assessmentData, setAssessmentData] = useState<AssessmentData | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [processingProgress, setProcessingProgress] = useState(0)
  const [activeTab, setActiveTab] = useState('overview')
  const [isDragOver, setIsDragOver] = useState(false)
  const { toast } = useToast()
  
  // Use ref to store the callback to avoid dependency issues
  const onAssessmentCompleteRef = useRef(onAssessmentComplete)
  
  // Update ref when prop changes
  useEffect(() => {
    onAssessmentCompleteRef.current = onAssessmentComplete
  }, [onAssessmentComplete])

  // Check for stored assessment data on component mount
  useEffect(() => {
    const storedAssessment = sessionStorage.getItem('documentAssessment')
    if (storedAssessment) {
      try {
        const data = JSON.parse(storedAssessment)
        setAssessmentData(data)
        if (onAssessmentCompleteRef.current) {
          onAssessmentCompleteRef.current(data)
        }
      } catch (error) {
        console.error('Error parsing stored assessment:', error)
      }
    }
  }, []) // Remove onAssessmentComplete from dependencies

  // Process uploaded file for assessment
  const processFileForAssessment = async (file: File) => {
    if (!file) return

    console.log('[AutoDocumentAssessment] Starting file processing:', {
      name: file.name,
      size: file.size,
      type: file.type
    })
    
    setIsProcessing(true)
    setProcessingProgress(0)

    try {
      // Use standardized file validation
      const validationResult = validateFile(file)
      
      if (!validationResult.isValid) {
        throw new Error(validationResult.error || 'File validation failed')
      }

      console.log('[AutoDocumentAssessment] File validation passed, creating FormData...')
      
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setProcessingProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 500)

      const formData = new FormData()
      formData.append('file', file)

      console.log('[AutoDocumentAssessment] Sending request to /api/auto-assess...')

      const response = await fetch('/api/auto-assess', {
        method: 'POST',
        body: formData,
      })

      clearInterval(progressInterval)
      setProcessingProgress(100)

      console.log('[AutoDocumentAssessment] Response received:', {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok
      })

      if (!response.ok) {
        let errorMessage = `Server error: ${response.status}`
        try {
          const errorData = await response.json()
          errorMessage = errorData.error || errorMessage
          console.log('[AutoDocumentAssessment] Error response data:', errorData)
        } catch (parseError) {
          console.log('[AutoDocumentAssessment] Could not parse error response as JSON')
        }
        throw new Error(errorMessage)
      }

      console.log('[AutoDocumentAssessment] Parsing successful response...')
      const data: AssessmentData = await response.json()
      console.log('[AutoDocumentAssessment] Response data received:', {
        hasAssessment: !!data.assessment,
        hasDocumentContext: !!data.documentContext,
        hasMetadata: !!data.metadata,
        assessmentLength: data.assessment?.length || 0
      })

      if (!data.assessment) {
        throw new Error('No assessment data received from server')
      }
      
      // Store assessment data
      sessionStorage.setItem('documentAssessment', JSON.stringify(data))
      sessionStorage.setItem('documentContextText', data.documentContext)
      console.log('[AutoDocumentAssessment] Assessment data stored in sessionStorage')
      
      // Dispatch custom event to notify other components
      window.dispatchEvent(new CustomEvent('documentUploaded'))
      
      setAssessmentData(data)
      
      if (onAssessmentCompleteRef.current) {
        onAssessmentCompleteRef.current(data)
      }

      toast({
        title: "Assessment Complete!",
        description: `Successfully analyzed ${file.name}. View your comprehensive assessment below.`,
      })

    } catch (error) {
      console.error('[AutoDocumentAssessment] Error during processing:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      })
      
      handleUploadError(error, {
        context: 'Auto Assessment',
        showToast: true
      })
    } finally {
      setIsProcessing(false)
      setProcessingProgress(0)
    }
  }

  // Handle drag and drop events
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    
    const files = Array.from(e.dataTransfer.files)
    const validFile = files.find(file => validateFile(file).isValid)
    
    if (validFile) {
      processFileForAssessment(validFile)
    } else {
      handleUploadError(
        new Error('Invalid file type. Please upload a supported file format.'),
        { context: 'Auto Assessment', showToast: true }
      )
    }
  }

  // Reset assessment to upload new document
  const resetAssessment = () => {
    setAssessmentData(null)
    sessionStorage.removeItem('documentAssessment')
    sessionStorage.removeItem('documentContextText')
    toast({
      title: "Assessment Reset",
      description: "You can now upload a new document for assessment.",
    })
  }

  // Parse assessment content into sections
  const parseAssessment = (assessment: string) => {
    const sections = {
      overview: '',
      analysis: '',
      recommendations: '',
      questions: '',
      path: ''
    }

    // Split by headers and categorize content
    const lines = assessment.split('\n')
    let currentSection: keyof typeof sections = 'overview'
    
    for (const line of lines) {
      const lowerLine = line.toLowerCase()
      
      if (lowerLine.includes('content analysis') || lowerLine.includes('knowledge assessment')) {
        currentSection = 'analysis'
      } else if (lowerLine.includes('study recommendations') || lowerLine.includes('study strategy')) {
        currentSection = 'recommendations'
      } else if (lowerLine.includes('evaluation questions') || lowerLine.includes('instant evaluation')) {
        currentSection = 'questions'
      } else if (lowerLine.includes('learning path') || lowerLine.includes('next steps')) {
        currentSection = 'path'
      }
      
      sections[currentSection] += line + '\n'
    }

    return sections
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  if (isProcessing) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 animate-pulse text-primary" />
            Analyzing Your Document
          </CardTitle>
          <CardDescription>
            AI is performing comprehensive assessment of your study material...
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Processing Progress</span>
              <span>{processingProgress}%</span>
            </div>
            <Progress value={processingProgress} className="w-full" />
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <RefreshCw className="h-4 w-4 animate-spin" />
            <span>
              {processingProgress < 30 && "Extracting text from document..."}
              {processingProgress >= 30 && processingProgress < 60 && "Analyzing content structure..."}
              {processingProgress >= 60 && processingProgress < 90 && "Generating assessment insights..."}
              {processingProgress >= 90 && "Finalizing assessment report..."}
            </span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!assessmentData) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            Automated Document Assessment
          </CardTitle>
          <CardDescription>
            Upload a document to receive instant, comprehensive analysis and study guidance
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-6">
              Upload a document (PDF, DOCX, DOC) or image to get started with automated assessment.
            </p>
            
            {/* File Upload Interface */}
            <div className="max-w-md mx-auto">
              <div 
                className={`border-2 border-dashed rounded-lg p-6 transition-colors ${
                  isDragOver 
                    ? 'border-primary bg-primary/5' 
                    : 'border-muted-foreground/25 hover:border-muted-foreground/50'
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <input
                  type="file"
                  accept={getAcceptAttribute()}
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) {
                      processFileForAssessment(file)
                    }
                  }}
                  className="hidden"
                  id="assessment-file-upload"
                />
                <label
                  htmlFor="assessment-file-upload"
                  className="cursor-pointer flex flex-col items-center gap-2"
                >
                  <div className={`p-3 rounded-full ${
                    isDragOver ? 'bg-primary/20' : 'bg-primary/10'
                  }`}>
                    <FileText className={`h-6 w-6 ${
                      isDragOver ? 'text-primary' : 'text-primary'
                    }`} />
                  </div>
                  <div className="text-center">
                    <p className="font-medium">
                      {isDragOver ? 'Drop file here' : 'Choose file'}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {isDragOver ? 'Release to upload' : 'Click to browse or drag and drop'}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      PDF, DOCX, DOC, Images • Max: 25MB (images), 10MB (documents)
                    </p>
                  </div>
                </label>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  const sections = parseAssessment(assessmentData.assessment)

  return (
    <div className="w-full space-y-6">
      {/* Assessment Header */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                Assessment Complete
              </CardTitle>
              <CardDescription>
                Comprehensive analysis of {assessmentData.metadata.fileName}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {new Date(assessmentData.metadata.assessmentTimestamp).toLocaleTimeString()}
              </Badge>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={resetAssessment}
                className="flex items-center gap-1"
              >
                <RefreshCw className="h-3 w-3" />
                New Assessment
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">File Size</p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(assessmentData.metadata.fileSize)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Content Length</p>
                <p className="text-xs text-muted-foreground">
                  {assessmentData.metadata.extractedLength.toLocaleString()} characters
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Analysis Status</p>
                <p className="text-xs text-green-600">Complete</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Assessment Content Tabs */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            Assessment Report
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="overview" className="flex items-center gap-1">
                <FileText className="h-3 w-3" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="analysis" className="flex items-center gap-1">
                <Brain className="h-3 w-3" />
                Analysis
              </TabsTrigger>
              <TabsTrigger value="recommendations" className="flex items-center gap-1">
                <Target className="h-3 w-3" />
                Study Plan
              </TabsTrigger>
              <TabsTrigger value="questions" className="flex items-center gap-1">
                <MessageSquare className="h-3 w-3" />
                Questions
              </TabsTrigger>
              <TabsTrigger value="path" className="flex items-center gap-1">
                <Lightbulb className="h-3 w-3" />
                Next Steps
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="mt-4">
              <ScrollArea className="h-[400px] w-full rounded-md border p-4">
                <div className="prose prose-sm max-w-none">
                  <div dangerouslySetInnerHTML={{ 
                    __html: sections.overview.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') 
                  }} />
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="analysis" className="mt-4">
              <ScrollArea className="h-[400px] w-full rounded-md border p-4">
                <div className="prose prose-sm max-w-none">
                  <div dangerouslySetInnerHTML={{ 
                    __html: sections.analysis.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') 
                  }} />
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="recommendations" className="mt-4">
              <ScrollArea className="h-[400px] w-full rounded-md border p-4">
                <div className="prose prose-sm max-w-none">
                  <div dangerouslySetInnerHTML={{ 
                    __html: sections.recommendations.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') 
                  }} />
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="questions" className="mt-4">
              <ScrollArea className="h-[400px] w-full rounded-md border p-4">
                <div className="prose prose-sm max-w-none">
                  <div dangerouslySetInnerHTML={{ 
                    __html: sections.questions.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') 
                  }} />
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="path" className="mt-4">
              <ScrollArea className="h-[400px] w-full rounded-md border p-4">
                <div className="prose prose-sm max-w-none">
                  <div dangerouslySetInnerHTML={{ 
                    __html: sections.path.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') 
                  }} />
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}

// Export the processing function for use in other components
export { AutoDocumentAssessment as default }
export type { AssessmentData }
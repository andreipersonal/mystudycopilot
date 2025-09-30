'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Progress } from '@/components/ui/progress'
import { Label } from '@/components/ui/label'
import { Send, Bot, User, Loader2, MessageCircle, BookOpen, Brain, Target, FileUp, Upload, CheckCircle, X, FileText, Plus } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { validateFile, getAcceptAttribute } from '@/lib/fileValidation'

interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  documentId?: string
}

interface UploadedDocument {
  id: string
  name: string
  content: string
  uploadedAt: Date
  analyzed: boolean
}

interface UnifiedAITutorProps {
  initialDocumentContext?: string
}

export function UnifiedAITutor({ initialDocumentContext }: UnifiedAITutorProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [uploadedDocuments, setUploadedDocuments] = useState<UploadedDocument[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [dragActive, setDragActive] = useState(false)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()

  // Auto-scroll to bottom when new messages are added
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight
    }
  }, [messages])

  // Initialize with welcome message
  useEffect(() => {
    if (messages.length === 0) {
      const welcomeMessage: Message = {
        id: 'welcome',
        role: 'assistant',
        content: `👋 **Welcome to your AI Study Tutor!**

I'm here to help you learn more effectively. Here's what I can do:

📚 **Document Analysis**: Upload PDFs and I'll analyze them instantly
💡 **Interactive Learning**: Ask questions about your materials
🎯 **Personalized Help**: Get explanations tailored to your level
📝 **Study Guidance**: Receive study tips and learning strategies

**Get started by:**
- Uploading a document using the upload area below
- Or asking me any study-related question

What would you like to learn about today?`,
        timestamp: new Date()
      }
      setMessages([welcomeMessage])
    }
  }, [messages.length])

  const analyzeDocument = useCallback(async (document: UploadedDocument) => {
    if (document.analyzed) return
    
    const analyzingMessage: Message = {
      id: `analyzing-${document.id}-${Date.now()}`,
      role: 'system',
      content: `🔄 **Analyzing "${document.name}"...** This may take a moment.`,
      timestamp: new Date(),
      documentId: document.id
    }
    setMessages(prev => [...prev, analyzingMessage])
    
    try {

      const response = await fetch('/api/ai-tutor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: "Analyze the OCR-extracted text from this uploaded photo/document. Identify what type of content this is (textbook, notes, homework, etc.) and provide specific insights based on the actual text content. Focus on the specific subject matter, key information, and actionable study recommendations based on what was actually extracted.",
          context: document.content,
          conversationHistory: [],
          isDocumentAnalysis: true
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        
        if (response.status === 429) {
          throw new Error(`AI service is experiencing high demand. Please try again in ${errorData.retryAfter || 60} seconds.`)
        } else if (response.status === 503) {
          throw new Error('AI service is temporarily unavailable. Please try again later.')
        } else {
          throw new Error(errorData.error || 'Failed to analyze document')
        }
      }

      const data = await response.json()

      // Remove analyzing message and add analysis result
      setMessages(prev => {
        const filtered = prev.filter(msg => msg.id !== analyzingMessage.id)
        const analysisMessage: Message = {
          id: `analysis-${document.id}-${Date.now()}`,
          role: 'assistant',
          content: `📄 **Analysis of "${document.name}" Complete!**\n\n${data.response}\n\n💡 **Ready to help!** Feel free to ask me any questions about this document, or upload additional materials for analysis!`,
          timestamp: new Date(),
          documentId: document.id
        }
        return [...filtered, analysisMessage]
      })
      
      // Mark document as analyzed
      setUploadedDocuments(prev => 
        prev.map(doc => 
          doc.id === document.id ? { ...doc, analyzed: true } : doc
        )
      )

      toast({
        title: "Document Analyzed!",
        description: `"${document.name}" has been analyzed and is ready for questions.`,
      })
    } catch (error) {
      console.error('Error analyzing document:', error)
      
      // Remove analyzing message and add error message
      setMessages(prev => {
        const filtered = prev.filter(msg => msg.id !== analyzingMessage.id)
        const errorMessage: Message = {
          id: `error-${document.id}-${Date.now()}`,
          role: 'system',
          content: `⚠️ **Analysis Error for "${document.name}"** - Failed to analyze document, but you can still ask questions about it.`,
          timestamp: new Date(),
          documentId: document.id
        }
        return [...filtered, errorMessage]
      })
      
      toast({
        title: "Analysis Error",
        description: `Failed to analyze "${document.name}". You can still ask questions about it.`,
        variant: "destructive",
      })
    }
  }, [toast])

  // Handle initial document context if provided
  useEffect(() => {
    if (initialDocumentContext && uploadedDocuments.length === 0) {
      const initialDoc: UploadedDocument = {
        id: 'initial-doc',
        name: 'Initial Document',
        content: initialDocumentContext,
        uploadedAt: new Date(),
        analyzed: false
      }
      setUploadedDocuments([initialDoc])
      analyzeDocument(initialDoc)
    }
  }, [initialDocumentContext, uploadedDocuments.length, analyzeDocument])

  const handleFileUpload = useCallback(async (file: File) => {
    // Use standardized file validation
    const validationResult = validateFile(file)
    
    if (!validationResult.isValid) {
      toast({
        title: "File Validation Error",
        description: validationResult.error,
        variant: "destructive",
      })
      return
    }

    // Check for duplicate file names
    const isDuplicate = uploadedDocuments.some(doc => doc.name === file.name)
    if (isDuplicate) {
      const confirmUpload = window.confirm(
        `A document named "${file.name}" already exists. Do you want to upload it again?`
      )
      if (!confirmUpload) {
        return
      }
    }

    // Create unique document ID and set uploading state
    const documentId = `doc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    setIsUploading(true)
    setUploadProgress(0)

    // Add immediate upload status message
    const uploadingMessage: Message = {
      id: `uploading-${documentId}`,
      role: 'system',
      content: `📤 **Uploading "${file.name}"...** Processing document.`,
      timestamp: new Date(),
      documentId
    }
    setMessages(prev => [...prev, uploadingMessage])

    try {
      // Simulate upload progress for better UX
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 200)

      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/process-document', {
        method: 'POST',
        body: formData
      })

      clearInterval(progressInterval)
      setUploadProgress(100)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error occurred' }))
        throw new Error(errorData.error || `Upload failed with status: ${response.status}`)
      }

      const responseData = await response.json()
      
      if (!responseData.documentContext) {
        throw new Error('No document content extracted')
      }

      // Create new document entry with the pre-generated ID
      const newDocument: UploadedDocument = {
        id: documentId,
        name: file.name,
        content: responseData.documentContext,
        uploadedAt: new Date(),
        analyzed: false
      }

      // Add document to state
      setUploadedDocuments(prev => [...prev, newDocument])
      
      // Store document context and dispatch event for other components
      sessionStorage.setItem('documentContextText', responseData.documentContext)
      window.dispatchEvent(new CustomEvent('documentUploaded'))

      // Replace uploading message with success message
      setMessages(prev => {
        const filtered = prev.filter(msg => msg.id !== uploadingMessage.id)
        const successMessage: Message = {
          id: `uploaded-${documentId}`,
          role: 'system',
          content: `✅ **"${file.name}" uploaded successfully!** Starting analysis...`,
          timestamp: new Date(),
          documentId
        }
        return [...filtered, successMessage]
      })

      // Start document analysis (this will handle its own messaging)
      await analyzeDocument(newDocument)

      toast({
        title: "Upload Successful!",
        description: `"${file.name}" has been uploaded and is being analyzed.`,
      })
    } catch (error) {
      console.error('Error uploading file:', error)
      
      // Replace uploading message with error message
      setMessages(prev => {
        const filtered = prev.filter(msg => msg.id !== uploadingMessage.id)
        const errorMessage: Message = {
          id: `upload-error-${documentId}`,
          role: 'system',
          content: `❌ **Upload failed for "${file.name}"** - ${error instanceof Error ? error.message : 'Unknown error occurred'}`,
          timestamp: new Date(),
          documentId
        }
        return [...filtered, errorMessage]
      })
      
      toast({
        title: "Upload Error",
        description: error instanceof Error ? error.message : "Failed to upload file. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsUploading(false)
      setUploadProgress(0)
      // Reset file input to allow re-uploading the same file
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }, [uploadedDocuments, toast, setIsUploading, setUploadProgress, setMessages, setUploadedDocuments, analyzeDocument, fileInputRef])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
    
    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0) {
      handleFileUpload(files[0])
    }
  }, [handleFileUpload])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
  }, [])

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFileUpload(files[0])
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim() || isLoading) return

    // Prevent submission during upload operations
    if (isUploading) {
      toast({
        title: "Please Wait",
        description: "Please wait for the current document upload to complete before asking questions.",
        variant: "default",
      })
      return
    }

    const userMessage: Message = {
      id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      role: 'user',
      content: inputValue.trim(),
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setIsLoading(true)

    try {
      // Get current messages state to ensure we have the latest conversation
      const currentMessages = [...messages, userMessage]
      
      // Prepare conversation history (last 10 messages for context, excluding system messages)
      const conversationHistory = currentMessages
        .filter(msg => msg.role !== 'system')
        .slice(-10)
        .map(msg => ({
          role: msg.role,
          content: msg.content
        }))

      // Combine all document contexts with better formatting
      const combinedContext = uploadedDocuments.length > 0
        ? uploadedDocuments
            .map(doc => `=== Document: ${doc.name} ===\n${doc.content}`)
            .join('\n\n')
        : ''

      const response = await fetch('/api/ai-tutor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: userMessage.content,
          context: combinedContext,
          conversationHistory
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error occurred' }))
        throw new Error(errorData.error || `Request failed with status: ${response.status}`)
      }

      const data = await response.json()

      if (!data.response) {
        throw new Error('No response received from AI tutor')
      }

      const assistantMessage: Message = {
        id: `assistant-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        role: 'assistant',
        content: data.response,
        timestamp: new Date()
      }

      setMessages(prev => [...prev, assistantMessage])
    } catch (error) {
      console.error('Error getting AI tutor response:', error)
      
      const errorMessage: Message = {
        id: `error-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        role: 'system',
        content: `❌ **Error**: ${error instanceof Error ? error.message : 'Failed to get response from AI tutor. Please try again.'}`,
        timestamp: new Date()
      }
      
      setMessages(prev => [...prev, errorMessage])
      
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to get response from AI tutor. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const removeDocument = (documentId: string) => {
    setUploadedDocuments(prev => prev.filter(doc => doc.id !== documentId))
    setMessages(prev => prev.filter(msg => msg.documentId !== documentId))
    toast({
      title: "Document Removed",
      description: "Document and related messages have been removed.",
    })
  }

  return (
    <Card className="shadow-lg border-tiffanyBlue/20">
      <CardHeader className="pb-4">
        <div className="flex items-center space-x-3">
          <div className="bg-tiffanyBlue/10 p-2 rounded-full">
            <Bot className="h-6 w-6 text-tiffanyBlue" />
          </div>
          <div>
            <CardTitle className="text-xl">AI Study Tutor</CardTitle>
            <CardDescription>
              Upload documents and chat with your personal learning assistant
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Uploaded Documents Display */}
        {uploadedDocuments.length > 0 && (
          <div className="space-y-2">
            <Label className="text-sm font-medium">Uploaded Documents ({uploadedDocuments.length})</Label>
            <div className="flex flex-wrap gap-2">
              {uploadedDocuments.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center gap-2 bg-muted px-3 py-1 rounded-full text-sm"
                >
                  <FileText className="h-3 w-3" />
                  <span className="truncate max-w-32">{doc.name}</span>
                  {doc.analyzed ? (
                    <CheckCircle className="h-3 w-3 text-green-500" />
                  ) : (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground"
                    onClick={() => removeDocument(doc.id)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* File Upload Area */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Upload New Document</Label>
          <div
            className={cn(
              "border-2 border-dashed rounded-lg p-4 text-center transition-colors cursor-pointer",
              dragActive
                ? "border-tiffanyBlue bg-tiffanyBlue/5"
                : "border-muted-foreground/25 hover:border-muted-foreground/50",
              isUploading && "pointer-events-none opacity-50"
            )}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
          >
            {isUploading ? (
              <div className="space-y-2">
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-tiffanyBlue" />
                <p className="text-sm font-medium">Uploading and processing...</p>
                <Progress value={uploadProgress} className="w-full max-w-xs mx-auto" />
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-center">
                  <FileUp className="h-8 w-8 text-muted-foreground" />
                  <Plus className="h-4 w-4 text-tiffanyBlue ml-1" />
                </div>
                <div>
                  <p className="text-sm font-medium">Drop files here or click to upload</p>
                  <p className="text-xs text-muted-foreground">Supports: PDF, DOCX, DOC, Images (max 25MB for images, 10MB for documents)</p>
                </div>
              </div>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept={getAcceptAttribute()}
            onChange={handleFileInputChange}
            className="hidden"
          />
        </div>

        {/* Chat Messages */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Chat with AI Tutor</Label>
          <ScrollArea className="h-96 w-full border rounded-lg p-4" ref={scrollAreaRef}>
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    "flex gap-3",
                    message.role === 'user' ? "justify-end" : "justify-start"
                  )}
                >
                  {message.role !== 'user' && (
                    <Avatar className="h-8 w-8 flex-shrink-0">
                      <AvatarFallback className={cn(
                        "text-xs",
                        message.role === 'system' ? "bg-blue-100 text-blue-600" : "bg-tiffanyBlue/10 text-tiffanyBlue"
                      )}>
                        {message.role === 'system' ? '📄' : <Bot className="h-4 w-4" />}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <div
                    className={cn(
                      "rounded-lg px-4 py-2 max-w-[80%] whitespace-pre-wrap",
                      message.role === 'user'
                        ? "bg-tiffanyBlue text-white ml-auto"
                        : message.role === 'system'
                        ? "bg-blue-50 text-blue-900 border border-blue-200"
                        : "bg-muted"
                    )}
                  >
                    {message.content}
                  </div>
                  {message.role === 'user' && (
                    <Avatar className="h-8 w-8 flex-shrink-0">
                      <AvatarFallback className="bg-gray-100">
                        <User className="h-4 w-4" />
                      </AvatarFallback>
                    </Avatar>
                  )}
                </div>
              ))}
              {isLoading && (
                <div className="flex gap-3 justify-start">
                  <Avatar className="h-8 w-8 flex-shrink-0">
                    <AvatarFallback className="bg-tiffanyBlue/10 text-tiffanyBlue">
                      <Bot className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="bg-muted rounded-lg px-4 py-2 flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="text-sm">AI Tutor is thinking...</span>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="flex space-x-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask a question about your documents or any topic..."
            disabled={isLoading}
            className="flex-1"
          />
          <Button
            type="submit"
            disabled={!inputValue.trim() || isLoading}
            className="bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
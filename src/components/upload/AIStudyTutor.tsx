'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Send, Bot, User, Loader2, MessageCircle, BookOpen, Brain, Target } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface AIStudyTutorProps {
  documentContext?: string
}

export function AIStudyTutor({ documentContext: propDocumentContext }: AIStudyTutorProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [currentDocumentContext, setCurrentDocumentContext] = useState<string | null>(null)
  const [isAnalyzingDocument, setIsAnalyzingDocument] = useState(false)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const { toast } = useToast()

  // Use prop documentContext if available, otherwise check sessionStorage
  const documentContext = propDocumentContext || currentDocumentContext

  // Auto-scroll to bottom when new messages are added
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight
    }
  }, [messages])

  // Function to analyze uploaded document
  const analyzeUploadedDocument = useCallback(async (documentText: string) => {
    if (isAnalyzingDocument) return
    
    setIsAnalyzingDocument(true)
    
    try {
      const response = await fetch('/api/ai-tutor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: "Analyze the OCR-extracted text from this uploaded photo/document. Identify what type of content this is (textbook, notes, homework, etc.) and provide specific insights based on the actual text content. Focus on the specific subject matter, key information, and actionable study recommendations based on what was actually extracted.",
          context: documentText,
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

      const analysisMessage: Message = {
        id: 'document-analysis-' + Date.now(),
        role: 'assistant',
        content: `📄 **Document Analysis Complete!**

${data.response}

💡 **Ready to help!** Feel free to ask me any questions about your uploaded document, or I can explain any concepts in more detail!`,
        timestamp: new Date()
      }

      setMessages(prev => {
        // Remove welcome message if it exists and add analysis
        const filteredMessages = prev.filter(msg => msg.id !== 'welcome')
        return [...filteredMessages, analysisMessage]
      })

      toast({
        title: "Document Analyzed!",
        description: "Your AI tutor has analyzed the uploaded document and is ready to help.",
      })
    } catch (error) {
      console.error('Error analyzing document:', error)
      toast({
        title: "Analysis Error",
        description: "Failed to analyze the uploaded document. You can still ask questions about it.",
        variant: "destructive",
      })
    } finally {
      setIsAnalyzingDocument(false)
    }
  }, [isAnalyzingDocument, toast])

  // Check for uploaded document context
  useEffect(() => {
    const checkForDocumentContext = () => {
      const storedContext = sessionStorage.getItem('documentContextText')
      if (storedContext && storedContext !== currentDocumentContext) {
        setCurrentDocumentContext(storedContext)
        // Auto-analyze the document when new content is detected
        analyzeUploadedDocument(storedContext)
      }
    }

    // Check immediately on mount
    checkForDocumentContext()
    
    // Listen for storage events from other tabs/components
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'documentContextText' && e.newValue) {
        checkForDocumentContext()
      }
    }
    
    // Listen for custom events from same tab
    const handleDocumentUpload = () => {
      checkForDocumentContext()
    }
    
    window.addEventListener('storage', handleStorageChange)
    window.addEventListener('documentUploaded', handleDocumentUpload)
    
    return () => {
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('documentUploaded', handleDocumentUpload)
    }
  }, [currentDocumentContext, analyzeUploadedDocument])

  // Initial welcome message
  useEffect(() => {
    if (messages.length === 0 && !documentContext) {
      const welcomeMessage: Message = {
        id: 'welcome',
        role: 'assistant',
        content: `👋 Hi! I'm your AI Study Tutor. I'm here to help you with:

• **Analyzing uploaded documents** and providing key insights
• **Answering questions** about your study materials
• **Explaining complex concepts** in simple terms  
• **Providing study recommendations** tailored to you
• **Interactive quizzing** to test your knowledge

📝 **Upload a document** and I'll automatically analyze it to provide:
- Summary of main topics
- Key concepts to focus on  
- Relevant study questions
- Personalized learning guidance

What would you like to learn about today?`,
        timestamp: new Date()
      }
      setMessages([welcomeMessage])
    }
  }, [messages.length, documentContext])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue.trim(),
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setIsLoading(true)

    try {
      // Prepare conversation history (last 10 messages for context)
      const conversationHistory = messages.slice(-10).map(msg => ({
        role: msg.role,
        content: msg.content
      }))

      const response = await fetch('/api/ai-tutor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: userMessage.content,
          context: documentContext,
          conversationHistory
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to get response from AI tutor')
      }

      const data = await response.json()

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response,
        timestamp: new Date()
      }

      setMessages(prev => [...prev, assistantMessage])
    } catch (error) {
      console.error('Error getting AI tutor response:', error)
      toast({
        title: "Error",
        description: "Failed to get response from AI tutor. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const formatMessage = (content: string) => {
    // Simple formatting for better readability
    return content
      .split('\n')
      .map((line, index) => {
        if (line.trim().startsWith('•') || line.trim().startsWith('-')) {
          return <li key={index} className="ml-4">{line.trim().substring(1).trim()}</li>
        }
        if (line.trim().startsWith('**') && line.trim().endsWith('**')) {
          return <p key={index} className="font-semibold mt-2 mb-1">{line.trim().slice(2, -2)}</p>
        }
        if (line.trim() === '') {
          return <br key={index} />
        }
        return <p key={index} className="mb-1">{line}</p>
      })
  }

  if (!isExpanded) {
    return (
      <Card className="shadow-lg border-tiffanyBlue/20">
        <CardHeader className="pb-4">
          <div className="flex items-center space-x-3">
            <div className="bg-tiffanyBlue/10 p-2 rounded-full">
              <Bot className="h-6 w-6 text-tiffanyBlue" />
            </div>
            <div>
              <CardTitle className="text-xl">Meet Your AI Study Tutor</CardTitle>
              <CardDescription>
                Get personalized help from our AI tutor anytime you need it
                {documentContext && " based on your uploaded document"}
              </CardDescription>
              {documentContext && (
                <div className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full mt-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  Document Loaded
                </div>
              )}
              {isAnalyzingDocument && (
                <div className="flex items-center gap-1 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-full mt-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                  Analyzing...
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="flex items-start space-x-3">
              <MessageCircle className="h-5 w-5 text-tiffanyBlue mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="font-medium">Ask questions about your study materials</h4>
                <p className="text-sm text-muted-foreground">Get instant answers and clarifications</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <BookOpen className="h-5 w-5 text-tiffanyBlue mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="font-medium">Get explanations for complex concepts</h4>
                <p className="text-sm text-muted-foreground">Break down difficult topics step-by-step</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <Brain className="h-5 w-5 text-tiffanyBlue mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="font-medium">Practice with interactive quizzing</h4>
                <p className="text-sm text-muted-foreground">Test your knowledge with AI-generated questions</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <Target className="h-5 w-5 text-tiffanyBlue mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="font-medium">Receive personalized study recommendations</h4>
                <p className="text-sm text-muted-foreground">Get tailored advice for your learning goals</p>
              </div>
            </div>
          </div>
          <Button 
            onClick={() => setIsExpanded(true)}
            className="w-full bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany"
          >
            <Bot className="mr-2 h-4 w-4" />
            Start Chatting with AI Tutor
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="shadow-lg border-tiffanyBlue/20">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-tiffanyBlue/10 p-2 rounded-full">
              <Bot className="h-6 w-6 text-tiffanyBlue" />
            </div>
            <div>
              <CardTitle className="text-xl">AI Study Tutor</CardTitle>
              <CardDescription>
                Your personal learning assistant
              </CardDescription>
            </div>
          </div>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setIsExpanded(false)}
          >
            Minimize
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Chat Messages */}
          <ScrollArea className="h-96 w-full border rounded-lg p-4" ref={scrollAreaRef}>
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex items-start space-x-3 ${
                    message.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {message.role === 'assistant' && (
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-tiffanyBlue/10">
                        <Bot className="h-4 w-4 text-tiffanyBlue" />
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      message.role === 'user'
                        ? 'bg-tiffanyBlue text-white ml-auto'
                        : 'bg-muted'
                    }`}
                  >
                    <div className="text-sm">
                      {message.role === 'assistant' ? formatMessage(message.content) : message.content}
                    </div>
                    <div className="text-xs opacity-70 mt-1">
                      {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  {message.role === 'user' && (
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-primary/10">
                        <User className="h-4 w-4" />
                      </AvatarFallback>
                    </Avatar>
                  )}
                </div>
              ))}
              {isLoading && (
                <div className="flex items-start space-x-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-tiffanyBlue/10">
                      <Bot className="h-4 w-4 text-tiffanyBlue" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="bg-muted rounded-lg p-3">
                    <div className="flex items-center space-x-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span className="text-sm">AI Tutor is thinking...</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          {/* Input Form */}
          <form onSubmit={handleSubmit} className="flex space-x-2">
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask me anything about your studies..."
              disabled={isLoading}
              className="flex-1"
            />
            <Button 
              type="submit" 
              disabled={!inputValue.trim() || isLoading}
              className="bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </form>
        </div>
      </CardContent>
    </Card>
  )
}

export default AIStudyTutor;
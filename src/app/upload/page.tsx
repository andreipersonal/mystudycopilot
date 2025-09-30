'use client'

import { useState, useEffect } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { UploadForm } from '@/components/upload/UploadForm'
import { AutoDocumentAssessment } from '@/components/upload/AutoDocumentAssessment'
import { UnifiedAITutor } from '@/components/upload/UnifiedAITutor'
import { Upload, Target, Bot } from '@/lib/icons'

export default function UploadPage() {
  const [activeTab, setActiveTab] = useState('ai-tutor')
  const [documentContext, setDocumentContext] = useState<string>('')
  const [isDocumentProcessed, setIsDocumentProcessed] = useState(false)

  // Track if user manually switched tabs to prevent auto-switching
  const [userManuallyChangedTab, setUserManuallyChangedTab] = useState(false)

  // Auto-switch to assessment tab when document is processed (for legacy upload)
  // But only if user hasn't manually changed tabs
  useEffect(() => {
    if (isDocumentProcessed && documentContext && activeTab === 'upload' && !userManuallyChangedTab) {
      setActiveTab('assessment')
    }
  }, [isDocumentProcessed, documentContext, activeTab, userManuallyChangedTab])

  const handleDocumentProcessed = (context: string) => {
    setDocumentContext(context)
    setIsDocumentProcessed(true)
  }

  const handleTabChange = (value: string) => {
    // Mark that user manually changed tabs to prevent auto-switching
    setUserManuallyChangedTab(true)
    setActiveTab(value)
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">AI Study Assistant</h1>
        <p className="text-muted-foreground">
          Upload documents and chat with your AI tutor in one unified interface, or use legacy tools for specific tasks
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="ai-tutor" className="flex items-center gap-2">
            <Bot className="h-4 w-4" />
            AI Tutor (Recommended)
          </TabsTrigger>
          <TabsTrigger value="upload" className="flex items-center gap-2">
            <Upload className="h-4 w-4" />
            Legacy Upload
          </TabsTrigger>
          <TabsTrigger value="assessment" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            Assessment
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ai-tutor" className="mt-6">
          <UnifiedAITutor initialDocumentContext={documentContext} />
        </TabsContent>

        <TabsContent value="upload" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Legacy Document Upload</CardTitle>
              <CardDescription>
                Upload your study materials (PDF, DOCX, TXT) for analysis using the legacy system
              </CardDescription>
            </CardHeader>
            <CardContent>
              <UploadForm />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="assessment" className="mt-6">
          <AutoDocumentAssessment 
            onAssessmentComplete={(data) => {
              setDocumentContext(data.documentContext)
              setIsDocumentProcessed(true)
            }}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}

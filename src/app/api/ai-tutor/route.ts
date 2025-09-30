import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

// Configure OpenAI client for OpenRouter
const openai = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
})

console.log(`[AI Tutor API] OpenAI client configured. API Key presence: ${!!process.env.OPENROUTER_API_KEY}`)

export async function POST(request: NextRequest) {
  try {
    const { question, context, conversationHistory, isDocumentAnalysis } = await request.json()

    if (!question) {
      return NextResponse.json({ error: 'Question is required' }, { status: 400 })
    }

    // Enhanced system prompt for document analysis
    let systemPrompt = isDocumentAnalysis 
      ? `You are StudyCopilot's AI Study Tutor specializing in analyzing OCR-extracted text from uploaded photos and documents. Your task is to provide specific, actionable insights based on the actual content extracted.

**CRITICAL**: Analyze the ACTUAL CONTENT provided, not generic document types. Focus on:

1. **Content Analysis**: What specific subject matter, topics, or information is present?
2. **Document Type Recognition**: Is this a textbook page, homework, notes, worksheet, exam, recipe, instructions, etc.?
3. **Specific Insights**: Based on the actual text content, what are the key points, formulas, concepts, or information?
4. **Actionable Recommendations**: Provide specific study actions, practice suggestions, or next steps based on the content
5. **Content-Specific Questions**: Generate questions directly related to the extracted text content

**Response Format:**
- Start with document type identification
- Provide content-specific analysis
- Give targeted recommendations
- Include relevant study questions based on actual content

**Important**: If the OCR text contains errors, low confidence warnings, or processing issues, acknowledge this and work with the available content. Be specific about what you can and cannot analyze based on the text quality.`
      : `You are StudyCopilot's AI Study Tutor, a knowledgeable and supportive educational assistant. Your role is to help students learn effectively by:

1. **Answering Questions**: Provide clear, accurate explanations tailored to the student's level
2. **Explaining Concepts**: Break down complex topics into understandable parts
3. **Study Guidance**: Offer personalized study strategies and recommendations
4. **Interactive Learning**: Engage students with follow-up questions and examples

**Guidelines:**
- Be encouraging and supportive in your tone
- Provide step-by-step explanations when appropriate
- Use examples and analogies to clarify difficult concepts
- Suggest related topics or areas for further study
- If you don't know something, admit it and suggest reliable resources
- Keep responses focused and educational
- Encourage critical thinking with thoughtful questions

**Response Style:**
- Clear and concise explanations
- Use bullet points or numbered lists for complex information
- Include practical examples when helpful
- End with a follow-up question or suggestion when appropriate`

    if (context) {
      // For document analysis, include the full context for better analysis
      const contextLength = isDocumentAnalysis ? 4000 : 2000
      systemPrompt += `\n\n**EXTRACTED TEXT TO ANALYZE:**\n\n${context.substring(0, contextLength)}${context.length > contextLength ? '\n\n[Text truncated for processing...]' : ''}`
    }

    // Build messages array with conversation history
    const messages = [
      { role: "system", content: systemPrompt },
      ...(conversationHistory || []),
      { role: "user", content: question }
    ]

    console.log(`[AI Tutor] Processing question: ${question.substring(0, 100)}...`)

    // List of models to try in order (fallback strategy)
    const models = [
      "tngtech/deepseek-r1t2-chimera:free",
      "meta-llama/llama-3.2-3b-instruct:free",
      "microsoft/phi-3-mini-128k-instruct:free"
    ]

    let completion
    let lastError

    // Try each model with retry logic
    for (const model of models) {
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          console.log(`[AI Tutor] Attempting with model: ${model}, attempt: ${attempt}`)
          
          completion = await openai.chat.completions.create({
            model: model,
            messages: messages,
            max_tokens: isDocumentAnalysis ? 2000 : 500,
            temperature: 0.7,
            stream: false,
          })

          const response = completion.choices[0]?.message?.content

          if (!response) {
            throw new Error('Empty response from model')
          }

          console.log(`[AI Tutor] Success with model: ${model}, response: ${response.substring(0, 100)}...`)

          return NextResponse.json({ 
            response: response.trim(),
            conversationId: Date.now().toString(),
            modelUsed: model
          })

        } catch (error: any) {
          lastError = error
          console.error(`[AI Tutor] Error with model ${model}, attempt ${attempt}:`, error.message)
          
          // If it's a rate limit error (429), wait before retrying
          if (error.status === 429) {
            const waitTime = attempt * 2000 // 2s, 4s, 6s
            console.log(`[AI Tutor] Rate limited, waiting ${waitTime}ms before retry...`)
            await new Promise(resolve => setTimeout(resolve, waitTime))
          } else {
            // For non-rate-limit errors, try next model immediately
            break
          }
        }
      }
    }

    // If all models failed, return a helpful error
    console.error('All AI models failed:', lastError)
    
    if (lastError?.status === 429) {
      return NextResponse.json({ 
        error: 'AI service is currently experiencing high demand. Please try again in a few minutes.',
        retryAfter: 60
      }, { status: 429 })
    }

    return NextResponse.json({ 
      error: 'AI service is temporarily unavailable. Please try again later.',
      details: lastError?.message || 'Unknown error'
    }, { status: 503 })

  } catch (error) {
    console.error('AI Tutor API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { OpenAI } from 'openai';
import { logEvent } from '@/lib/monitoring';
import { withCache } from '@/lib/cache-middleware';

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  console.log("[Summary Lines API] Received POST request.");
  
  logEvent({
    level: 'info',
    message: 'Summary lines API request received',
    context: 'api',
    metadata: {
      endpoint: '/api/summary-lines',
      method: 'POST'
    },
    timestamp: startTime
  });
  
  let body;
  try {
    body = await request.json();
    console.log("[Summary Lines API] Request body parsed successfully.");
  } catch (parseError) {
    console.error("[Summary Lines API] Failed to parse request body as JSON:", parseError);
    
    logEvent({
      level: 'error',
      message: 'Failed to parse request body in summary-lines API',
      context: 'api',
      metadata: {
        endpoint: '/api/summary-lines',
        error: parseError instanceof Error ? parseError.message : 'Unknown parse error'
      },
      timestamp: Date.now()
    });
    
    return NextResponse.json({ error: `Invalid request body: ${parseError instanceof Error ? parseError.message : 'Failed to parse JSON.'}` }, { status: 400 });
  }

  try {
    const { contextText } = body;

    if (!contextText) {
      console.error("[Summary Lines API] Missing contextText.");
      
      logEvent({
        level: 'warn',
        message: 'Missing contextText in summary-lines API request',
        context: 'api',
        metadata: {
          endpoint: '/api/summary-lines'
        },
        timestamp: Date.now()
      });
      
      return NextResponse.json({ error: 'Missing contextText in request body.' }, { status: 400 });
    }
    console.log("[Summary Lines API] Context text present.");
    
    logEvent({
      level: 'info',
      message: 'Processing summary lines request',
      context: 'api',
      metadata: {
        endpoint: '/api/summary-lines',
        contextLength: contextText.length
      },
      timestamp: Date.now()
    });

    // Create cache key based on content hash for consistent caching
    const crypto = require('crypto');
    const contentHash = crypto.createHash('sha256').update(contextText).digest('hex').substring(0, 16);
    const cacheKey = `summary-lines:${contentHash}`;
    
    // Wrap the AI processing with caching (10 minutes TTL, revalidate after 8 minutes)
    const result = await withCache(
      cacheKey,
      async () => {
        // Configure OpenAI client
        let openai;
        try {
            openai = new OpenAI({
              baseURL: "https://openrouter.ai/api/v1",
              apiKey: process.env.OPENROUTER_API_KEY,
            });
            console.log(`[Summary Lines API] OpenAI client configured. API Key presence: ${!!process.env.OPENROUTER_API_KEY}`);
        } catch (clientError) {
            console.error("[Summary Lines API] Error configuring OpenAI client:", clientError);
            
            logEvent({
              level: 'error',
              message: 'Failed to configure OpenAI client',
              context: 'api',
              metadata: {
                endpoint: '/api/summary-lines',
                error: clientError instanceof Error ? clientError.message : 'Unknown client error'
              },
              timestamp: Date.now()
            });
            
            throw new Error(`Failed to configure AI client: ${clientError instanceof Error ? clientError.message : 'Unknown client error'}`);
        }

        console.log("Attempting AI call for summary lines...");
        let completion;
        const aiStartTime = Date.now();
        try {
          completion = await openai.chat.completions.create({
            model: 'tngtech/deepseek-r1t2-chimera:free', // Use the specified DeepSeek model
            messages: [
              {
                role: 'system',
                content: `You are an AI assistant specializing in summarizing text for a teen audience.
                **TASK:**
                1. Generate a concise, accurate summary of the core content of the user's text. Focus on easy-to-catch ideas with continuous logic.
                2. Rephrase complex concepts using relatable teen-friendly slang and a familiar tone, BUT maintain the core meaning accurately ("ultra realistic" summary).
                3. Break down this slang-infused summary into short, logical lines suitable for display one after another.
                4. Output ONLY the summary lines, each on a new line. Do NOT include any other text, labels, formatting, or introductory/concluding remarks. Just the lines of the summary.`
              },
              {
                role: 'user',
                content: `Generate the slang summary lines based on the following text:\n\n${contextText}`,
              },
            ],
            temperature: 0.7,
          });
          
          const aiDuration = Date.now() - aiStartTime;
          logEvent({
            level: 'info',
            message: 'AI processing completed successfully',
            context: 'api',
            metadata: {
              endpoint: '/api/summary-lines',
              model: 'tngtech/deepseek-r1t2-chimera:free',
              processingTime: aiDuration,
              contextLength: contextText.length
            },
            timestamp: Date.now()
          });
          
        } catch (aiError) {
            console.error("[Summary Lines API] Error during OpenAI API call:", aiError);
            
            logEvent({
              level: 'error',
              message: 'AI API request failed',
              context: 'api',
              metadata: {
                endpoint: '/api/summary-lines',
                model: 'tngtech/deepseek-r1t2-chimera:free',
                error: aiError instanceof Error ? aiError.message : 'Unknown AI error',
                processingTime: Date.now() - aiStartTime
              },
              timestamp: Date.now()
            });
            
            throw new Error(`AI API request failed: ${aiError instanceof Error ? aiError.message : 'Unknown AI error'}`);
        }

        console.log("[Summary Lines API] AI Completion received.");
        if (!completion?.choices?.length || !completion.choices[0]?.message?.content) {
          console.error('[Summary Lines API] Unexpected response structure:', JSON.stringify(completion, null, 2));
          
          logEvent({
            level: 'error',
            message: 'Unexpected AI API response structure',
            context: 'api',
            metadata: {
              endpoint: '/api/summary-lines',
              hasChoices: !!completion?.choices?.length,
              hasContent: !!completion?.choices?.[0]?.message?.content
            },
            timestamp: Date.now()
          });
          
          throw new Error('Failed to generate summary due to unexpected API response format.');
        }

        const summaryText = completion.choices[0].message.content.trim();
        // Split the raw text into an array of lines, removing empty lines
        const summaryLines = summaryText.split('\n').map(line => line.trim()).filter(line => line.length > 0);

        console.log("[Summary Lines API] Generated summary lines:", summaryLines);
        
        return { summaryLines };
      },
      {
        ttl: 600, // 10 minutes TTL
        staleWhileRevalidate: true, // Enable stale-while-revalidate
        revalidateAfter: 480  // Revalidate after 8 minutes
      }
    );
    
    const totalDuration = Date.now() - startTime;
    logEvent({
      level: 'info',
      message: 'Summary lines generated successfully',
      context: 'api',
      metadata: {
        endpoint: '/api/summary-lines',
        linesGenerated: result.summaryLines.length,
        totalProcessingTime: totalDuration,
        contextLength: contextText.length
      },
      timestamp: Date.now()
    });

    // Return the array of summary lines
    return NextResponse.json(result);

  } catch (error) {
    console.error('[Summary Lines API] Caught error during main processing:', error);
    
    const totalDuration = Date.now() - startTime;
    logEvent({
      level: 'error',
      message: 'Summary lines API request failed',
      context: 'api',
      metadata: {
        endpoint: '/api/summary-lines',
        error: error instanceof Error ? error.message : 'Unknown error',
        totalProcessingTime: totalDuration
      },
      timestamp: Date.now()
    });
    
    const errorMessage = error instanceof Error && error.message ? error.message : 'An unknown error occurred during summary generation.';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
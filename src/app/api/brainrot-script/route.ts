import { NextResponse } from 'next/server';
import { OpenAI } from 'openai';

// Helper function to get a generic background description
const getBackgroundDescription = (backgroundType: string): string => {
    switch (backgroundType) {
        case 'minecraft': return "a fast-paced Minecraft parkour or gameplay video";
        case 'nature': return "dynamic, visually interesting nature scenes (e.g., waterfalls, time-lapses)";
        case 'space': return "captivating space visuals like nebulae, galaxies, or planet fly-bys";
        case 'paint1': return "dynamic abstract paint mixing visuals"; // Keep paint options if needed elsewhere
        case 'paint2': return "slow-motion paint drop visuals";
        case 'paint3': return "colorful paint splash visuals";
        default: return "a visually engaging video background"; // Fallback
    }
};

export async function POST(request: Request) {
  console.log("[Brainrot API] Received POST request.");
  let body;
  try {
    body = await request.json();
    console.log("[Brainrot API] Request body parsed successfully:", body);
  } catch (parseError) {
    console.error("[Brainrot API] Failed to parse request body as JSON:", parseError);
    return NextResponse.json({ error: `Invalid request body: ${parseError instanceof Error ? parseError.message : 'Failed to parse JSON.'}` }, { status: 400 });
  }

  try {
    console.log("[Brainrot API] Request body keys:", body ? Object.keys(body) : 'null/undefined');
    // Destructure parameters needed for the dual-output prompt
    const { contextText, backgroundType = 'minecraft', narrationStyle = 'casual', includeSummary = false } = body;

    if (!contextText) {
      console.error("[Brainrot API] Missing contextText.");
      return NextResponse.json({ error: 'Missing contextText in request body.' }, { status: 400 });
    }
    console.log("[Brainrot API] Context text present. Narration Style:", narrationStyle);

    const backgroundDesc = getBackgroundDescription(backgroundType);
    // Determine narration description based on style
    const narrationDesc = narrationStyle === 'casual'
        ? "Use a very casual, energetic, slightly chaotic, and attention-grabbing narration style suitable for TikTok/brainrot content. Use slang and keep sentences short."
        : "Use a clear, concise, and informative narration style."; // Only casual/formal expected now

    // Configure OpenAI client for OpenRouter
    let openai;
    try {
        openai = new OpenAI({
          baseURL: "https://openrouter.ai/api/v1",
          apiKey: process.env.OPENROUTER_API_KEY,
        });
        console.log(`[Brainrot API] OpenAI client configured. API Key presence: ${!!process.env.OPENROUTER_API_KEY}`);
    } catch (clientError) {
        console.error("[Brainrot API] Error configuring OpenAI client:", clientError);
        throw new Error(`Failed to configure AI client: ${clientError instanceof Error ? clientError.message : 'Unknown client error'}`);
    }

    console.log("Attempting AI call for script plan and analytical summary...");
    let completion;
    try {
      // Reverted prompt: Asks for BOTH script plan AND analytical summary
      const systemPrompt = `You are an AI assistant tasked with two objectives based on the provided text:
        1.  Generate a plan for a 'brainrot' style TikTok video using "${backgroundDesc}" background.
        2.  Generate a concise, analytical summary of the text's core content.

        **FIRST, generate the VIDEO PLAN:**
        The goal is to present core concepts from the text in a highly stimulating way, followed by a clear summary sequence within the video itself.
        Follow this structure precisely:

        **VIDEO PLAN START**

        **SEGMENT 1: Split-Screen Gameplay (~15-25 seconds)**\n* VISUAL: Split screen. Top: fast-paced Minecraft parkour. Bottom: engaging mobile game (e.g., Subway Surfers).\n* EDITING: Extremely rapid cuts. Interject short meme sound effects & visual gags. High energy.\n* IMPORTANT: Start video DIRECTLY with gameplay. NO text overlay.\n* AUDIO: High-energy phonk/trending TikTok audio + gameplay sounds + meme SFX. No narration.
        **SEGMENT 2: Summary Sequence (within video, ~6 seconds per line)**\n* TRANSITION: Hard cut/glitch to black screen.\n* VISUAL: Plain black background.\n* SUMMARY POINTS (Derived from user text, prefix each point with '• '):\n    - • [AI generates Point 1 text here]\n    - • [... continue for all points ...]\n* TEXT DISPLAY INSTRUCTIONS: Show ONLY ONE line at a time, centered. Font: Clear, VERY SMALL, bold, white sans-serif. Animation: Slow typewriter effect. Timing: Each line visible EXACTLY 6 seconds before replace.\n* AUDIO: Gameplay audio cuts abruptly. Silence or subtle neutral music.
        **VIDEO PLAN END**

        ---
        **SECOND, generate the ANALYTICAL SUMMARY:**
        Provide a concise, objective summary (main arguments, findings, conclusions). Start directly. Prefix each distinct idea/point with '• '. No conversational language or markers like [], ().

        **ANALYTICAL SUMMARY START**\n• [AI generates first summary point here]\n• [AI generates second summary point here]\n...\n**ANALYTICAL SUMMARY END**

        Output the entire response as a single block of text, clearly separating sections with the markers. ${narrationDesc}`; // Append narration style guidance

      const userPromptContent = `Generate the video plan and analytical summary based on the following text:\n\n${contextText}`;

      completion = await openai.chat.completions.create({
        model: 'tngtech/deepseek-r1t2-chimera:free', // Use the specified DeepSeek model
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPromptContent },
        ],
        temperature: 0.7,
      });
    } catch (aiError) {
        console.error("[Brainrot API] Error during OpenAI API call:", aiError);
        throw new Error(`AI API request failed: ${aiError instanceof Error ? aiError.message : 'Unknown AI error'}`);
    }

    console.log("[Brainrot API] AI Completion received (first 500 chars):", JSON.stringify(completion, null, 2).substring(0, 500) + "...");
    if (!completion?.choices?.length || !completion.choices[0]?.message?.content) {
      console.error('Unexpected response structure from OpenRouter (Brainrot Script):', JSON.stringify(completion, null, 2));
      throw new Error('Failed to generate script due to unexpected API response format.');
    }
    const fullResponse = completion.choices[0].message.content.trim();
    console.log("[Brainrot API] Full AI Response Content for Parsing:", fullResponse);

    // --- Parse Script and Summary from AI Response ---
    // Make regex more tolerant to whitespace around markers and content
    const scriptMatch = fullResponse.match(/\*\*VIDEO PLAN START\*\*\s*(.*?)\s*\*\*VIDEO PLAN END\*\*/s);
    const summaryMatch = fullResponse.match(/\*\*ANALYTICAL SUMMARY START\*\*\s*(.*?)\s*\*\*ANALYTICAL SUMMARY END\*\*/s);

    const scriptContent = scriptMatch?.[1]?.trim() ?? null;
    let summaryContent = summaryMatch?.[1]?.trim() ?? null;

    // Fallback: Try to extract summary points if markers are missing
    if (summaryContent === null) {
      // Try to find lines starting with bullet points after VIDEO PLAN END
      const fallbackSummary = fullResponse.split("**VIDEO PLAN END**")[1];
      if (fallbackSummary) {
        const bulletLines = fallbackSummary.split('\n').map(l => l.trim()).filter(l => l.startsWith('•'));
        if (bulletLines.length > 0) {
          summaryContent = bulletLines.join('\n');
        }
      }
    }

    // Check if parsing failed for either part
    if (scriptContent === null || summaryContent === null) {
        const scriptFound = !!scriptMatch;
        const summaryFound = !!summaryMatch || !!summaryContent;
        const errorDetail = `Script marker found: ${scriptFound}, Summary marker found: ${summaryFound}`;
        console.error(`[Brainrot API] Parsing failed. ${errorDetail}. Full AI Response was:`, fullResponse); // Log the full response on parsing failure
        // Return 500 status with a clear error message in the standard format, but include any partial data
        return NextResponse.json({
            error: `Failed to parse AI response. AI output did not contain expected markers. (${errorDetail})`,
            script: scriptContent,
            summary: summaryContent
        }, { status: 500 });
    }
    // --- End Parsing ---

    // Return both parts as JSON
    console.log("[Brainrot API] Successfully parsed script and summary.");
    return NextResponse.json({
        script: scriptContent,
        summary: summaryContent
    });

  } catch (error) { // This catch block handles errors from client config, AI call, or unexpected issues
    console.error('[Brainrot API] Caught error during main processing:', error);
    const errorMessage = error instanceof Error && error.message ? error.message : 'An unknown error occurred during script/summary generation.';
    return NextResponse.json(
      { error: errorMessage, script: null, summary: null },
      { status: 500 }
    );
  }
}
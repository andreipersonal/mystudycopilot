import { NextResponse } from 'next/server';
import { OpenAI } from 'openai';

// Configure OpenAI client for OpenRouter
let openai: OpenAI;
try {
    openai = new OpenAI({
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: process.env.OPENROUTER_API_KEY, // Ensure this env var is set
    });
    console.log(`[Mindmap API] OpenAI client configured. API Key presence: ${!!process.env.OPENROUTER_API_KEY}`);
} catch (clientError) {
    console.error("[Mindmap API] Error configuring OpenAI client:", clientError);
}

export async function POST(request: Request) {
  console.log("[Mindmap API] Received POST request for DOT code.");
  let body;
  try {
    body = await request.json();
    console.log("[Mindmap API] Request body parsed successfully.");
  } catch (parseError) {
    console.error("[Mindmap API] Failed to parse request body as JSON:", parseError);
    return NextResponse.json({ error: `Invalid request body: ${parseError instanceof Error ? parseError.message : 'Failed to parse JSON.'}` }, { status: 400 });
  }

  try {
    const { contextText } = body;

    if (!contextText) {
      console.error("[Mindmap API] Missing contextText.");
      return NextResponse.json({ error: 'Missing contextText in request body.' }, { status: 400 });
    }
    console.log("[Mindmap API] Context text present.");

    if (!openai) {
         throw new Error("OpenAI client is not initialized.");
    }

    console.log("Attempting AI call for Graphviz DOT mind map structure...");
    let completion;
    try {
      // Updated prompt requesting Graphviz DOT output
      const systemPrompt = `Analyze the provided document text to create a hierarchical mind map structure.
      1.  Identify the single, central concept or main idea sentence.
      2.  Identify 3-4 primary branches (key supporting ideas or themes) that radiate from the central concept.
      3.  For each primary branch, identify 2-4 detailed sub-points or elaborations based *only* on the provided text. Add tertiary points if logical and directly supported by the text.
      4.  Generate the output ONLY as valid Graphviz DOT language code representing this hierarchy.
      5.  Use standard node shapes (e.g., ellipse for sub-points, box or rounded box for branches/center).
      6.  Clearly label each node with the corresponding concept/idea/sub-point text. Use concise labels.
      7.  Define all edges (connections) between related nodes (center-to-branch, branch-to-subpoint, subpoint-to-subpoint if applicable).
      8.  Explicitly set the color for ALL edges to Tiffany Blue using 'color="#0ABAB5"'.
      9.  Structure the DOT code logically (e.g., define nodes first, then edges).
      Example Snippet:
      digraph MindMap {
        graph [bgcolor="transparent"]; // Optional: set background
        node [shape=box, style=rounded, fontname="sans-serif"]; // Default node style
        edge [color="#0ABAB5"]; // Default edge color

        Center [label="Central Idea"];
        Branch1 [label="Branch 1"];
        Sub1a [label="Sub-point 1a", shape=ellipse];
        Sub1b [label="Sub-point 1b", shape=ellipse];

        Center -> Branch1;
        Branch1 -> Sub1a;
        Branch1 -> Sub1b;
        // ... other branches and sub-points
      }
      Do not include any introductory text, explanations, or markdown formatting outside the DOT code block. Start directly with 'digraph MindMap {'.`;

      const userPromptContent = `Generate the Graphviz DOT code for a hierarchical mind map based on the following text:\n\n${contextText}`;

      completion = await openai.chat.completions.create({
        model: 'tngtech/deepseek-r1t2-chimera:free', // Use the specified DeepSeek model
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPromptContent },
        ],
        temperature: 0.4, // Slightly lower temperature for structured output
        // Cannot request JSON when asking for DOT code directly
      });
    } catch (aiError) {
        console.error("[Mindmap API] Error during OpenAI API call:", aiError);
        throw new Error(`AI API request failed: ${aiError instanceof Error ? aiError.message : 'Unknown AI error'}`);
    }

    console.log("[Mindmap API] AI Completion received.");
    if (!completion?.choices?.length || !completion.choices[0]?.message?.content) {
      console.error('Unexpected response structure from AI (Mindmap DOT):', JSON.stringify(completion, null, 2));
      throw new Error('Failed to generate mind map DOT code due to unexpected API response format.');
    }

    let dotCode = completion.choices[0].message.content.trim();
    console.log("[Mindmap API] Raw AI Response Content (DOT Code):", dotCode);

    // Basic validation: Check if it looks like DOT code
    if (!dotCode.startsWith('digraph') || !dotCode.includes('->') || !dotCode.endsWith('}')) {
        console.warn("[Mindmap API] AI response doesn't look like valid DOT code:", dotCode.substring(0, 200) + "...");
        // Attempt to extract if wrapped in markdown
        const dotMatch = dotCode.match(/```dot([\s\S]*?)```/);
        if (dotMatch && dotMatch[1]) {
            dotCode = dotMatch[1].trim();
            console.log("[Mindmap API] Extracted DOT code from markdown block.");
            if (!dotCode.startsWith('digraph') || !dotCode.includes('->') || !dotCode.endsWith('}')) {
                 throw new Error("Extracted content still doesn't look like valid DOT code.");
            }
        } else {
            throw new Error("AI response did not contain valid Graphviz DOT code.");
        }
    }

    console.log("[Mindmap API] Successfully generated DOT code.");
    // Return the DOT code as a string within a JSON object
    return NextResponse.json({ dotCode: dotCode });

  } catch (error) {
    console.error('[Mindmap API] Caught error during main processing:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred during mind map generation.';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
import { NextResponse } from 'next/server';
import { OpenAI } from 'openai';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { question, selectedAnswer, correctAnswer, contextText } = body;

    // Basic validation
    if (!question || !selectedAnswer || !correctAnswer || !contextText) {
      return NextResponse.json({ error: 'Missing required fields for explanation.' }, { status: 400 });
    }

    const isCorrect = selectedAnswer === correctAnswer;
    
    // Enhanced prompts for comprehensive explanations
    const systemPrompt = isCorrect
      ? 'You are an educational assistant that provides comprehensive explanations for correct quiz answers. Your explanations should be detailed, educational, and directly reference the source material to reinforce learning.'
      : 'You are an educational assistant that provides comprehensive explanations for incorrect quiz answers. Your explanations should clearly articulate why the selected answer is wrong, why the correct answer is right, and provide detailed educational context from the source material to facilitate student understanding.';

    const explanationFocus = isCorrect
      ? `The student correctly answered "${selectedAnswer}" to the question "${question}". 

Please provide a comprehensive explanation that:
1. Confirms why "${selectedAnswer}" is correct
2. References specific information from the provided context that supports this answer
3. Provides additional educational context to reinforce understanding
4. Explains the concept in detail to enhance learning

Base your explanation entirely on the provided context and make it educational and complete.`
      : `The student incorrectly answered "${selectedAnswer}" to the question "${question}". The correct answer is "${correctAnswer}".

Please provide a comprehensive explanation that:
1. Clearly explains why "${selectedAnswer}" is incorrect, referencing specific information from the context
2. Thoroughly explains why "${correctAnswer}" is the correct answer, with detailed supporting evidence from the context
3. Provides educational context about the underlying concepts to help the student understand their mistake
4. Offers additional relevant information from the source material to facilitate complete understanding

Base your explanation entirely on the provided context and ensure it is coherent, complete, and educational.`;

    // Configure OpenAI client for OpenRouter
    const openai = new OpenAI({
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: process.env.OPENROUTER_API_KEY,
    });

    // Generate explanation using OpenAI/OpenRouter
    const completion = await openai.chat.completions.create({
      model: 'tngtech/deepseek-r1t2-chimera:free', // Use the specified DeepSeek model
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: `Context from the document: """${contextText}"""

${explanationFocus}`
        }
      ],
      temperature: 0.2, // Lower temperature for more factual, consistent explanations
      max_tokens: 400, // Increased token limit for comprehensive explanations
    });

    // Extract explanation
    if (!completion?.choices?.length || !completion.choices[0]?.message?.content) {
      console.error('Unexpected response structure from OpenRouter for explanation:', JSON.stringify(completion, null, 2));
      throw new Error('Failed to generate explanation due to unexpected API response format.');
    }
    const explanation = completion.choices[0].message.content.trim();

    return NextResponse.json({ explanation });

  } catch (error) {
    console.error('Error generating explanation:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate explanation.' },
      { status: 500 }
    );
  }
}
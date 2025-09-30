'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { BackButton } from '@/components/ui/back-button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { AlertCircle, CheckCircle2, Loader2, HelpCircle } from 'lucide-react';
import Link from 'next/link';
import '@/styles/quiz-styles.css';

// --- Data Structures ---
type QuestionType = 'multiple-choice' | 'short-answer' | 'fill-in-the-blank';

interface BaseQuestion {
  id: string;
  type: QuestionType;
  questionText: string;
  instructions: string;
  correctAnswer: string | string[];
  explanation: string;
}

interface MultipleChoiceQuestion extends BaseQuestion {
  type: 'multiple-choice';
  options: string[];
  correctAnswer: string;
}

interface ShortAnswerQuestion extends BaseQuestion {
  type: 'short-answer' | 'fill-in-the-blank';
}

type TestQuestion = MultipleChoiceQuestion | ShortAnswerQuestion;

interface TestData {
  title: string;
  questions: TestQuestion[];
}
// --- End Data Structures ---

export default function TestPage(): JSX.Element {
  // --- State Variables ---
  const [test, setTest] = useState<TestData | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [showFeedback, setShowFeedback] = useState<Record<string, boolean>>({});
  const [feedbackCorrectness, setFeedbackCorrectness] = useState<Record<string, boolean>>({});
  const [score, setScore] = useState(0);
  const [isTestComplete, setIsTestComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [contextText, setContextText] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState<Record<string, boolean>>({});
  const [isGeneratingNewTest, setIsGeneratingNewTest] = useState(false); // Added state

  // --- Effects ---
  // Load initial data
  useEffect(() => {
    setLoading(true);
    const storedTestData = sessionStorage.getItem('generatedTest');
    const storedContext = sessionStorage.getItem('documentContextText');

    if (storedTestData) {
      try {
        const parsedTest: TestData = JSON.parse(storedTestData);
        if (parsedTest?.questions?.length > 0) {
          setTest(parsedTest);
          // Initialize states based on loaded test
          const initialAnswers: Record<string, string> = {};
          const initialFeedback: Record<string, boolean> = {};
          const initialExplanations: Record<string, boolean> = {};
          parsedTest.questions.forEach(q => {
              initialAnswers[q.id] = '';
              initialFeedback[q.id] = false;
              initialExplanations[q.id] = false;
          });
          setUserAnswers(initialAnswers);
          setShowFeedback(initialFeedback);
          setShowExplanation(initialExplanations);
        } else {
          setError("Failed to load valid test data.");
          console.error('Invalid test data structure', parsedTest);
        }
      } catch (e) {
        console.error("Error parsing test data:", e);
        setError("Failed to load test data.");
      }
    } else {
      setError("No test data found. Please upload a document first.");
    }

    if (storedContext) {
        setContextText(storedContext);
    } else {
        console.warn("Document context text not found.");
    }

    setLoading(false);
  }, []);

  // --- Event Handlers ---
  const handleAnswerChange = (questionId: string, value: string) => {
    if (!showFeedback[questionId]) { // Allow change only before submitting test
        setUserAnswers(prev => ({ ...prev, [questionId]: value }));
    }
  };

  const checkShortAnswer = (userAnswer: string, correctAnswer: string | string[]): boolean => {
      const userAnswerProcessed = userAnswer.trim().toLowerCase();
      if (Array.isArray(correctAnswer)) {
          return correctAnswer.some(ans => ans.trim().toLowerCase() === userAnswerProcessed);
      } else {
          return correctAnswer.trim().toLowerCase() === userAnswerProcessed;
      }
  };

  const handleSubmitTest = () => {
    if (!test) return;
    let currentScore = 0;
    const feedbackMap: Record<string, boolean> = {};
    const correctnessMap: Record<string, boolean> = {};

    test.questions.forEach(q => {
      const userAnswer = userAnswers[q.id];
      let isCorrect = false;
      if (q.type === 'multiple-choice') {
        isCorrect = userAnswer === q.correctAnswer;
      } else if (q.type === 'short-answer' || q.type === 'fill-in-the-blank') {
        isCorrect = checkShortAnswer(userAnswer, q.correctAnswer);
      }
      if (isCorrect) currentScore++;
      feedbackMap[q.id] = true;
      correctnessMap[q.id] = isCorrect;
    });

    setScore(currentScore);
    setShowFeedback(feedbackMap); // Show feedback for all after submission
    setFeedbackCorrectness(correctnessMap);
    setIsTestComplete(true);
    setCurrentQuestionIndex(0); // Reset index for review mode
  };

  // Function to regenerate the test (passing setters explicitly)
  const handleGenerateNewTest = async (
      setTestState: React.Dispatch<React.SetStateAction<TestData | null>>,
      setCurrentQuestionIndexState: React.Dispatch<React.SetStateAction<number>>,
      setUserAnswersState: React.Dispatch<React.SetStateAction<Record<string, string>>>, // Corrected setter name
      setShowFeedbackState: React.Dispatch<React.SetStateAction<Record<string, boolean>>>,
      setFeedbackCorrectnessState: React.Dispatch<React.SetStateAction<Record<string, boolean>>>,
      setScoreState: React.Dispatch<React.SetStateAction<number>>,
      setIsTestCompleteState: React.Dispatch<React.SetStateAction<boolean>>,
      setShowExplanationState: React.Dispatch<React.SetStateAction<Record<string, boolean>>>,
      setIsGeneratingNewTestState: React.Dispatch<React.SetStateAction<boolean>>,
      setErrorState: React.Dispatch<React.SetStateAction<string | null>>
  ) => {
    if (!contextText) {
        setErrorState("Cannot generate new test: Original document context is missing.");
        return;
    }
    setIsGeneratingNewTestState(true);
    setErrorState(null);

    try {
        const response = await fetch('/api/tests', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contextText: contextText })
        });

        if (!response.ok) {
            let apiErrorMsg = `API error: ${response.statusText}`;
            try { const errorData = await response.json(); apiErrorMsg = errorData.error || apiErrorMsg; } catch (_) {}
            throw new Error(apiErrorMsg);
        }

        const responseData = await response.json();
        const newTest = responseData.test as TestData;

        if (newTest?.questions?.length > 0) {
            // Reset state for the new test
            setTestState(newTest);
            setCurrentQuestionIndexState(0);
            // Re-initialize answer/feedback states for the new test
            const initialAnswers: Record<string, string> = {};
            const initialFeedback: Record<string, boolean> = {};
            const initialExplanations: Record<string, boolean> = {};
            newTest.questions.forEach(q => {
                initialAnswers[q.id] = '';
                initialFeedback[q.id] = false;
                initialExplanations[q.id] = false;
            });
            setUserAnswersState(initialAnswers); // Use correct setter
            setShowFeedbackState(initialFeedback);
            setFeedbackCorrectnessState({}); // Reset correctness
            setScoreState(0);
            setIsTestCompleteState(false); // Go back to question view
            setShowExplanationState(initialExplanations);
            sessionStorage.setItem('generatedTest', JSON.stringify(newTest));
        } else {
            throw new Error("Received invalid or empty test data from API.");
        }
    } catch (err) {
        console.error("Error generating new test:", err);
        setErrorState(err instanceof Error ? err.message : "Failed to generate a new test.");
        setIsTestCompleteState(true); // Stay on results page on error
    } finally {
        setIsGeneratingNewTestState(false);
    }
  };

   const toggleExplanation = (questionId: string) => {
    setShowExplanation(prev => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  // --- Render Logic ---

  if (loading) {
      return (
          <div className="container py-12 md:py-16 text-center">
              <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
              <p className="mt-4">Loading test...</p>
          </div>
      );
  }

  if (error) {
    return (
      <div className="container py-12 md:py-16 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-destructive mb-4" />
        <h1 className="text-2xl font-bold mb-2">Error Loading Test</h1>
        <p className="text-muted-foreground mb-6">{error}</p>
        <Link href="/upload">
          <Button className="bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate">Upload New Document</Button>
        </Link>
      </div>
    );
  }

  if (!test) {
    return (
        <div className="container py-12 md:py-16 text-center">
            <p>Test data could not be loaded.</p>
             <Link href="/upload">
                <Button className="bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate">Upload Document</Button>
            </Link>
        </div>
    );
  }

  // Display results if test is complete
  if (isTestComplete) {
     return (
      <div className="container py-12 md:py-16">
        <Card id="test-card-container" className="w-full max-w-3xl mx-auto mb-8"> {/* Added ID */}
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Test Complete!</CardTitle>
            <CardDescription>{test.title}</CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-4xl font-bold mb-4">
              Your Score: {score} / {test.questions.length}
            </p>
            <p className="text-lg mb-6">
              ({((score / test.questions.length) * 100).toFixed(0)}%)
            </p>
             <p className="text-sm text-muted-foreground mb-6">Review your answers below.</p>
             {/* Generate Another Test Button */}
             <Button
                onClick={() => handleGenerateNewTest(
                    setTest,
                    setCurrentQuestionIndex,
                    setUserAnswers, // Pass correct setter
                    setShowFeedback,
                    setFeedbackCorrectness,
                    setScore,
                    setIsTestComplete,
                    setShowExplanation, // Pass correct setter
                    setIsGeneratingNewTest,
                    setError
                )}
                disabled={isGeneratingNewTest || !contextText}
                className="mr-2 bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate"
             >
                {isGeneratingNewTest ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {isGeneratingNewTest ? 'Generating...' : 'Generate Another Test'}
             </Button>
            <Link href="/upload">
                <Button variant="outline" className="border-tiffanyBlue hover:bg-transparent hover:text-tiffanyBlue neon-button neon-tiffany">Upload New Document</Button>
            </Link>
          </CardContent>
        </Card>

        {/* Review Section */}
        <div className="space-y-6 max-w-3xl mx-auto">
            {test.questions.map((q, index) => (
                 <Card key={q.id} className={`w-full ${feedbackCorrectness[q.id] ? 'border-green-400' : 'border-red-400'} border-2`}>
                    <CardHeader>
                        <CardTitle>Question {index + 1}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-lg font-medium mb-4">{q.questionText}</p>
                        <p className="text-sm mb-2"><strong>Your Answer:</strong> <span className={feedbackCorrectness[q.id] ? 'text-green-700' : 'text-red-700'}>{userAnswers[q.id] || '(Not answered)'}</span></p>
                        {!feedbackCorrectness[q.id] && (
                             <p className="text-sm mb-4"><strong>Correct Answer:</strong> {Array.isArray(q.correctAnswer) ? q.correctAnswer.join(' / ') : q.correctAnswer}</p>
                        )}
                         <Button variant="link" size="sm" onClick={() => toggleExplanation(q.id)} className="p-0 h-auto text-tiffanyBlue">
                            {showExplanation[q.id] ? 'Hide Explanation' : 'Show Explanation'}
                         </Button>
                         {showExplanation[q.id] && (
                            <div className="mt-2 p-3 bg-muted/50 rounded text-sm">
                                {q.explanation}
                            </div>
                         )}
                    </CardContent>
                 </Card>
            ))}
        </div>
      </div>
    );
  }

  // Main Test View (Question by Question)
  const currentQuestion = test.questions[currentQuestionIndex] as TestQuestion;
  const progressValue = ((currentQuestionIndex + 1) / test.questions.length) * 100;

  return (
    <div className="container py-12 md:py-16 flex justify-center relative">
      <div className="absolute top-4 left-4 z-10">
        <BackButton size="sm" />
      </div>
      <Card id="test-card-container" className="w-full max-w-2xl"> {/* Added ID */}
        <CardHeader>
          <CardTitle>Question {currentQuestionIndex + 1} of {test.questions.length}</CardTitle>
          <CardDescription>{test.title}</CardDescription>
          <Progress value={progressValue} className="mt-4" />
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-lg font-medium">{currentQuestion.questionText}</p>
          <p className="text-sm text-muted-foreground italic">{currentQuestion.instructions}</p>

          {/* Render input based on question type */}
          {currentQuestion.type === 'multiple-choice' && (
            <RadioGroup
              value={userAnswers[currentQuestion.id] ?? ''}
              onValueChange={(value) => handleAnswerChange(currentQuestion.id, value)}
            >
              {(currentQuestion as MultipleChoiceQuestion).options.map((option, index) => {
                const optionId = `${currentQuestion.id}-option-${index}`;
                return (
                  <div key={optionId} className={`flex items-center space-x-2 p-3 rounded-md border`}>
                    <RadioGroupItem value={option} id={optionId} className="h-6 w-6" />
                    <Label htmlFor={optionId} className="flex-1">
                      {option}
                    </Label>
                  </div>
                );
              })}
            </RadioGroup>
          )}

          {(currentQuestion.type === 'short-answer' || currentQuestion.type === 'fill-in-the-blank') && (
             <Input
                id={currentQuestion.id}
                value={userAnswers[currentQuestion.id] ?? ''}
                onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                placeholder="Type your answer here..."
                className="bg-white text-black border border-gray-300"
             />
          )}

          {/* Navigation / Submit */}
          <div className="flex justify-between mt-6">
             <Button
                onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
                disabled={currentQuestionIndex === 0}
                variant="outline"
             >
                Previous
             </Button>

             {currentQuestionIndex < test.questions.length - 1 ? (
                 <Button
                    onClick={() => setCurrentQuestionIndex(prev => Math.min(test.questions.length - 1, prev + 1))}
                 >
                    Next
                 </Button>
             ) : (
                 <Button onClick={handleSubmitTest}>
                    Submit Test
                 </Button>
             )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
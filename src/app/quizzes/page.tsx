'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { BackButton } from '@/components/ui/back-button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import Link from 'next/link';
import '@/styles/quiz-styles.css'; // Assuming quiz-specific styles might be added

// Structure for quiz question including related concept
interface QuizQuestionWithConcept {
  question: string;
  options: string[];
  correctAnswer: string;
  relatedConcept: string;
}

// Structure for the entire quiz
interface QuizWithConcepts {
  title: string;
  questions: QuizQuestionWithConcept[];
}

export default function QuizzesPage(): JSX.Element {
  const [quiz, setQuiz] = useState<QuizWithConcepts | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [score, setScore] = useState(0);
  const [isQuizComplete, setIsQuizComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [isFetchingExplanation, setIsFetchingExplanation] = useState(false);
  const [contextText, setContextText] = useState<string | null>(null); // Store context for explanation API

  // Effect to load quiz data and context text from sessionStorage
  useEffect(() => {
    setLoading(true);
    const storedQuizData = sessionStorage.getItem('generatedQuiz');
    const storedContext = sessionStorage.getItem('documentContextText'); // Load context

    if (storedQuizData) {
      try {
        const parsedQuiz: QuizWithConcepts = JSON.parse(storedQuizData);
        // Validate structure including relatedConcept
        if (
            parsedQuiz?.questions?.length > 0 &&
            parsedQuiz.questions.every(q => typeof q.relatedConcept === 'string')
           ) {
            setQuiz(parsedQuiz);
        } else {
            setError("Failed to load valid quiz data or data is missing related concepts.");
            console.error('Invalid quiz data structure in sessionStorage', parsedQuiz);
        }
      } catch (e) {
        console.error("Error parsing quiz data:", e);
        setError("Failed to load quiz data.");
      }
    } else {
      setError("No quiz data found. Please upload a document first.");
    }

    // Set context text state
    if (storedContext) {
        setContextText(storedContext);
    } else {
        console.warn("Document context text not found in sessionStorage. Explanations might not work.");
    }

    setLoading(false);
  }, []); // Empty dependency array ensures this runs only once on mount

  const handleAnswerSelect = (value: string) => {
    if (!showFeedback) {
      setSelectedAnswer(value);
    }
  };

  // Updated submit handler to fetch explanation
  const handleSubmitAnswer = async () => {
    if (!selectedAnswer || !quiz) return; // Early exit

    const currentQuestion = quiz.questions[currentQuestionIndex];
    const isCorrect = selectedAnswer === currentQuestion.correctAnswer;

    setShowFeedback(true); // Show correct/incorrect feedback immediately
    if (isCorrect) {
      setScore(score + 1);
    }

    // Fetch explanation only if context text is available
    if (contextText) {
        setIsFetchingExplanation(true);
        setExplanation(null); // Clear previous explanation
        try {
            const response = await fetch('/api/explain-answer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    question: currentQuestion.question,
                    selectedAnswer: selectedAnswer,
                    correctAnswer: currentQuestion.correctAnswer,
                    contextText: contextText
                })
            });
            if (!response.ok) {
                let apiErrorMsg = `API error: ${response.statusText}`;
                try {
                    const errorData = await response.json();
                    apiErrorMsg = errorData.error || apiErrorMsg;
                } catch (_) { /* Ignore */ }
                throw new Error(apiErrorMsg);
            }
            const data = await response.json();
            setExplanation(data.explanation || "Could not retrieve explanation.");

        } catch (err) {
            console.error("Error fetching explanation:", err);
            setExplanation(`Sorry, couldn't fetch an explanation: ${err instanceof Error ? err.message : 'Unknown error'}`);
        } finally {
            setIsFetchingExplanation(false);
        }
    } else {
        setExplanation("Explanation unavailable: document context was not loaded.");
    }
  };

  const handleNextQuestion = () => {
    setShowFeedback(false);
    setSelectedAnswer(null);
    setExplanation(null); // Clear explanation
    if (quiz && currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      setIsQuizComplete(true);
    }
  };

  const handleRestartQuiz = () => {
    setCurrentQuestionIndex(0);
    setSelectedAnswer(null);
    setShowFeedback(false);
    setScore(0);
    setIsQuizComplete(false);
    setExplanation(null);
  };

  // --- Render Logic ---

  if (loading) {
      return (
          <div className="container py-12 md:py-16 text-center">
              <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
              <p className="mt-4">Loading quiz...</p>
          </div>
      );
  }

  if (error) {
    return (
      <div className="container py-12 md:py-16 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-destructive mb-4" />
        <h1 className="text-2xl font-bold mb-2">Error Loading Quiz</h1>
        <p className="text-muted-foreground mb-6">{error}</p>
        <Link href="/upload">
          <Button className="bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate">Upload New Document</Button>
        </Link>
      </div>
    );
  }

  if (!quiz) {
    return (
        <div className="container py-12 md:py-16 text-center">
            <p>Quiz data could not be loaded.</p>
             <Link href="/upload">
                <Button className="bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate">Upload Document</Button>
            </Link>
        </div>
    );
  }

  // Type assertion after null check
  const currentQuestion = quiz.questions[currentQuestionIndex] as QuizQuestionWithConcept;
  const progressValue = ((currentQuestionIndex + 1) / quiz.questions.length) * 100;

  if (isQuizComplete) {
    return (
      <div className="container py-12 md:py-16 flex justify-center">
        <Card id="quiz-card-container" className="w-full max-w-2xl">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Quiz Complete!</CardTitle>
            <CardDescription>{quiz.title}</CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-4xl font-bold mb-4">
              Your Score: {score} / {quiz.questions.length}
            </p>
            <p className="text-lg mb-6">
              ({((score / quiz.questions.length) * 100).toFixed(0)}%)
            </p>
            <div className="flex justify-center space-x-4">
                <Button 
  onClick={handleRestartQuiz}
  className="bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate"
>
  Try Again
</Button>
                <Link href="/upload">
                    <Button variant="outline" className="border-tiffanyBlue hover:bg-transparent hover:text-tiffanyBlue neon-button neon-tiffany">Upload New Document</Button>
                </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Main Quiz View
  return (
    <div className="container py-12 md:py-16 flex justify-center relative">
      <div className="absolute top-4 left-4 z-10">
        <BackButton size="sm" />
      </div>
      <Card id="quiz-card-container" className="w-full max-w-2xl"> {/* Added ID */}
        <CardHeader>
          <CardTitle>Question {currentQuestionIndex + 1} of {quiz.questions.length}</CardTitle>
          <CardDescription>{quiz.title}</CardDescription>
          <Progress value={progressValue} className="mt-4" />
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-lg font-medium">{currentQuestion.question}</p>
          <RadioGroup
            value={selectedAnswer ?? ''}
            onValueChange={handleAnswerSelect}
            disabled={showFeedback}
          >
            {currentQuestion.options.map((option, index) => {
              const optionId = `option-${index}`;
              let feedbackClass = '';
              if (showFeedback) {
                if (option === currentQuestion.correctAnswer) {
                  feedbackClass = 'text-green-600 font-bold';
                } else if (option === selectedAnswer) {
                  feedbackClass = 'text-red-600 line-through';
                }
              }
              return (
                <div key={optionId} className={`quiz-option-target flex items-center space-x-2 p-3 rounded-md border transition-colors ${showFeedback && option === selectedAnswer ? 'bg-muted' : ''}`}>
                  <RadioGroupItem value={option} id={optionId} className="h-6 w-6" />
                  <Label htmlFor={optionId} className={`flex-1 ${feedbackClass}`}>
                    {option}
                  </Label>
                  {showFeedback && option === currentQuestion.correctAnswer && <CheckCircle2 className="h-5 w-5 text-green-600" />}
                  {showFeedback && option === selectedAnswer && option !== currentQuestion.correctAnswer && <AlertCircle className="h-5 w-5 text-red-600" />}
                </div>
              );
            })}
          </RadioGroup>

          {/* Enhanced Feedback Section Wrapper */}
          <div className="min-h-[12rem]">
            {showFeedback && (
              <div className={`p-6 rounded-lg shadow-sm ${selectedAnswer === currentQuestion.correctAnswer ? 'bg-green-50 border-2 border-green-200' : 'bg-red-50 border-2 border-red-200'}`}>
                {/* Correct/Incorrect Header */}
                <div className="flex items-center mb-3">
                  {selectedAnswer === currentQuestion.correctAnswer ? (
                    <CheckCircle2 className="h-6 w-6 text-green-600 mr-2" />
                  ) : (
                    <AlertCircle className="h-6 w-6 text-red-600 mr-2" />
                  )}
                  <p className={`text-lg font-semibold ${selectedAnswer === currentQuestion.correctAnswer ? 'text-green-800' : 'text-red-800'}`}>
                    {selectedAnswer === currentQuestion.correctAnswer ? 'Correct!' : 'Incorrect'}
                  </p>
                </div>
                
                {/* Show Correct Answer if Incorrect */}
                {selectedAnswer !== currentQuestion.correctAnswer && (
                  <div className="mb-4 p-3 bg-white rounded-md border border-red-200">
                    <p className="text-sm font-medium text-red-800 mb-1">Correct Answer:</p>
                    <p className="text-red-700 font-medium">{currentQuestion.correctAnswer}</p>
                  </div>
                )}
                
                {/* Related Concept */}
                <div className="mb-4 p-3 bg-white rounded-md border border-gray-200">
                  <p className="text-sm font-medium text-gray-800 mb-1">Related Concept:</p>
                  <p className="text-gray-700">{currentQuestion?.relatedConcept || 'N/A'}</p>
                </div>
                
                {/* Enhanced Explanation Section */}
                <div className="mt-4 p-4 bg-white rounded-md border border-gray-200">
                  <h4 className="text-sm font-semibold text-gray-800 mb-3 flex items-center">
                    <span className="mr-2">📚</span>
                    Detailed Explanation
                  </h4>
                  {(() => { // Use IIFE for clearer conditional logic
                    if (isFetchingExplanation) {
                      return (
                        <div className="flex items-center space-x-3 text-sm text-gray-600 italic py-4">
                          <Loader2 className="h-5 w-5 animate-spin text-tiffanyBlue" />
                          <span>Generating comprehensive explanation from your document...</span>
                        </div>
                      );
                    } else if (explanation) {
                      // Enhanced explanation display
                      return (
                        <div className="prose prose-sm max-w-none">
                          <div className={`text-sm leading-relaxed ${selectedAnswer === currentQuestion.correctAnswer ? 'text-green-800' : 'text-red-800'}`}>
                            {explanation.split('\n').map((paragraph, index) => (
                              paragraph.trim() && (
                                <p key={index} className="mb-3 last:mb-0">
                                  {paragraph.trim()}
                                </p>
                              )
                            ))}
                          </div>
                        </div>
                      );
                    } else if (!contextText) {
                      return (
                        <div className="text-center py-4">
                          <p className="text-sm text-amber-600 italic bg-amber-50 p-3 rounded-md border border-amber-200">
                            ⚠️ Explanation unavailable: Document context was not loaded properly. Please try uploading your document again.
                          </p>
                        </div>
                      );
                    } else {
                      return (
                        <div className="text-center py-4">
                          <p className="text-sm text-gray-500 italic">
                            Explanation will appear here after processing...
                          </p>
                        </div>
                      );
                    }
                  })()}
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end mt-4">
            {!showFeedback ? (
              <Button 
                onClick={handleSubmitAnswer} 
                disabled={!selectedAnswer || isFetchingExplanation}
                className="bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate"
              >
                Submit Answer
              </Button>
            ) : (
              <Button 
                onClick={handleNextQuestion}
                className="bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate"
              >
                {currentQuestionIndex < quiz.questions.length - 1 ? 'Next Question' : 'Finish Quiz'}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
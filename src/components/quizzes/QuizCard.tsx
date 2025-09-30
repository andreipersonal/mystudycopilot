import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ListChecks, Brain, BookOpen, Clock, Award } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

// Define the quiz type structure
export interface QuizCardProps {
  id?: string;
  title: string;
  description?: string;
  questionCount?: number;
  difficulty?: 'easy' | 'medium' | 'hard';
  timeEstimate?: string;
  category?: string;
  onClick?: () => void;
}

const QuizCard: React.FC<QuizCardProps> = ({
  id,
  title,
  description = 'Test your knowledge with this interactive quiz',
  questionCount = 5,
  difficulty = 'medium',
  timeEstimate = '5-10 min',
  category = 'General',
  onClick,
}) => {
  // Map difficulty to color
  const difficultyColor = {
    easy: 'text-green-500',
    medium: 'text-yellow-500',
    hard: 'text-red-500'
  }[difficulty];

  // Map category to icon
  const categoryIcon = {
    'General': <BookOpen className="h-5 w-5 text-tiffanyBlue" />,
    'Science': <Brain className="h-5 w-5 text-tiffanyBlue" />,
    'History': <Clock className="h-5 w-5 text-tiffanyBlue" />,
    'Math': <Award className="h-5 w-5 text-tiffanyBlue" />,
    'default': <ListChecks className="h-5 w-5 text-tiffanyBlue" />
  }[category] || <ListChecks className="h-5 w-5 text-tiffanyBlue" />;

  return (
    <Card className="h-full w-[280px] transition-all bg-gray-900 border-gray-800 text-white hover:border-tiffanyBlue/50 overflow-hidden">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start mb-2">
          <div className="p-2 bg-gray-800 rounded-md">
            {categoryIcon}
          </div>
          <div className="flex items-center space-x-1">
            <span className={`text-sm font-medium ${difficultyColor}`}>{difficulty}</span>
          </div>
        </div>
        <CardTitle className="text-xl line-clamp-2">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <CardDescription className="text-base text-gray-300 line-clamp-2">
          {description}
        </CardDescription>
        
        <div className="flex justify-between text-sm text-gray-400">
          <div className="flex items-center">
            <ListChecks className="h-4 w-4 mr-1" />
            <span>{questionCount} questions</span>
          </div>
          <div className="flex items-center">
            <Clock className="h-4 w-4 mr-1" />
            <span>{timeEstimate}</span>
          </div>
        </div>
        
        <Button 
          className="w-full bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate" 
          onClick={onClick}
        >
          Start Quiz
        </Button>
      </CardContent>
    </Card>
  );
};

export default QuizCard;
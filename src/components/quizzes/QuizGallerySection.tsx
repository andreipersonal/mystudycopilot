'use client';

import QuizGallery from './QuizGallery';
import QuizCard, { QuizCardProps } from './QuizCard';
import { useRouter } from 'next/navigation';

// Sample quiz data for the gallery
const sampleQuizzes: QuizCardProps[] = [
  {
    id: 'sample-1',
    title: 'Introduction to Biology',
    description: 'Test your knowledge of basic biological concepts and principles',
    questionCount: 10,
    difficulty: 'easy',
    timeEstimate: '5-10 min',
    category: 'Science'
  },
  {
    id: 'sample-2',
    title: 'World History: Ancient Civilizations',
    description: 'Explore the wonders of ancient Egypt, Greece, Rome, and more',
    questionCount: 15,
    difficulty: 'medium',
    timeEstimate: '10-15 min',
    category: 'History'
  },
  {
    id: 'sample-3',
    title: 'Algebra Fundamentals',
    description: 'Practice solving equations and understanding algebraic concepts',
    questionCount: 12,
    difficulty: 'hard',
    timeEstimate: '15-20 min',
    category: 'Math'
  },
  {
    id: 'sample-4',
    title: 'Chemistry Basics',
    description: 'Learn about elements, compounds, and chemical reactions',
    questionCount: 8,
    difficulty: 'medium',
    timeEstimate: '8-12 min',
    category: 'Science'
  },
  {
    id: 'sample-5',
    title: 'Literature Classics',
    description: 'Test your knowledge of famous literary works and authors',
    questionCount: 10,
    difficulty: 'medium',
    timeEstimate: '10-15 min',
    category: 'General'
  },
  {
    id: 'sample-6',
    title: 'Computer Science Fundamentals',
    description: 'Explore basic concepts in programming and computer science',
    questionCount: 12,
    difficulty: 'hard',
    timeEstimate: '15-20 min',
    category: 'Science'
  }
];

export function QuizGallerySection() {
  const router = useRouter();

  // Handle quiz selection
  const handleQuizSelect = (quizId: string) => {
    // In a real app, this would navigate to the specific quiz
    // For now, just redirect to the upload page to create a new quiz
    router.push('/upload');
  };

  // Create quiz cards to pass to the QuizGallery
  const quizCards = sampleQuizzes.map((quiz, i) => (
    <QuizCard
      key={i}
      {...quiz}
      onClick={() => handleQuizSelect(quiz.id || '')}
    />
  ));

  return (
    <section className="pt-16 pb-32 md:pt-24 md:pb-48 bg-black text-white">
      <div className="container">
        <div className="flex flex-col items-center text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4 text-white">
            Explore Our <span className="text-tiffanyBlue">Quizzes</span>
          </h2>
          <p className="text-lg text-gray-300 max-w-[800px]">
            Browse through our collection of interactive quizzes or upload your own documents to create custom quizzes.
          </p>
        </div>
        <div className="-mt-32">
          <QuizGallery items={quizCards} autoplay={true} pauseOnHover={true} />
        </div>
      </div>
    </section>
  );
}
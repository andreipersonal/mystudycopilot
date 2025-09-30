'use client';

import { useRouter } from 'next/navigation';
import { Button } from './button';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BackButtonProps {
  href?: string;
  className?: string;
  children?: React.ReactNode;
  variant?: 'default' | 'outline' | 'ghost' | 'link' | 'destructive' | 'secondary';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

export function BackButton({ 
  href = '/upload', 
  className, 
  children, 
  variant = 'outline',
  size = 'default'
}: BackButtonProps) {
  const router = useRouter();

  const handleClick = () => {
    router.push(href);
  };

  return (
    <Button
      onClick={handleClick}
      variant={variant}
      size={size}
      className={cn(
        'flex items-center gap-2 transition-all duration-200',
        'hover:scale-105 focus:scale-105',
        'border-tiffanyBlue/20 hover:border-tiffanyBlue/40',
        'hover:bg-tiffanyBlue/10 focus:bg-tiffanyBlue/10',
        'text-foreground hover:text-tiffanyBlue',
        'focus:ring-2 focus:ring-tiffanyBlue/20 focus:ring-offset-2',
        className
      )}
      aria-label="Go back to upload page"
    >
      <ArrowLeft className="h-4 w-4" />
      {children || 'Back to Upload'}
    </Button>
  );
}
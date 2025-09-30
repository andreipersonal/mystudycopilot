'use client';

import { useRouter } from 'next/navigation';
import SplashScreen from '@/components/splash/SplashScreen';

const SplashPage = () => {
  const router = useRouter();

  const handleEnter = () => {
    router.push('/');
  };

  return <SplashScreen onEnter={handleEnter} />;
};

export default SplashPage;
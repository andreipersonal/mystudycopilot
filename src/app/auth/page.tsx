'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import { AlertCircle, Mail, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '../../contexts/AuthContext';
import { motion, AnimatePresence } from "framer-motion";
import Confetti from 'react-confetti';
import useWindowSize from 'react-use/lib/useWindowSize';
import { AuthGuard } from '../../components/auth/AuthGuard';
import { createClient } from '../../lib/supabase/client';

const validatePassword = (password: string): string | null => {
    if (password.length < 8) {
        return 'Password must be at least 8 characters long.';
    }
    if (!/[A-Z]/.test(password)) {
        return 'Password must contain at least one uppercase letter.';
    }
    if (!/[a-z]/.test(password)) {
        return 'Password must contain at least one lowercase letter.';
    }
    if (!/\d/.test(password)) {
        return 'Password must contain at least one number.';
    }
    return null;
};

export default function AuthPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginWithPassword, register, refreshAuthStatus, user, isLoading } = useAuth();
  const [isLoadingEmailLogin, setIsLoadingEmailLogin] = useState(false);
  const [isLoadingSignUp, setIsLoadingSignUp] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [signUpError, setSignUpError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [signUpSuccess, setSignUpSuccess] = useState<string | null>(null);
  const [showSplash, setShowSplash] = useState(false);
  const [splashPhase, setSplashPhase] = useState<'closed' | 'open' | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const { width, height } = useWindowSize();
  
  // Initialize Supabase client
  const supabase = createClient();

  // Get redirect URL from search params
  const redirectUrl = searchParams.get('redirect') || '/dashboard';

  const [loginFormData, setLoginFormData] = useState({
    email: '',
    password: ''
  });

  const [signUpFormData, setSignUpFormData] = useState({
    email: '',
    password: '',
    confirmPassword: ''
  });

  const handleLoginInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setLoginFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSignUpInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setSignUpFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Prevent multiple simultaneous login attempts
    if (isLoadingEmailLogin) {
      console.log('Login already in progress, ignoring duplicate request');
      return;
    }
    
    setIsLoadingEmailLogin(true);
    setLoginError(null);
    setSignUpError(null);
    
    try {
      console.log('Starting login attempt...');
      const { success, error } = await loginWithPassword(loginFormData);
      
      if (!success) {
        console.log('Login failed:', error);
        setLoginError(error || 'Login failed. Please check your credentials.');
      } else {
        console.log('Login successful, starting splash animation');
        
        // Start phase 1 (closed starburst)
        setSplashPhase('closed');
        setShowSplash(true);

        // Use a single timeout chain to prevent overlapping timeouts
        const splashTimeout = setTimeout(() => {
          setSplashPhase('open');
          
          const hideTimeout = setTimeout(async () => {
            setShowSplash(false);
            setSplashPhase(null);
            setIsLoadingEmailLogin(false);
            
            try {
              // Get current user data to check subscription tier
              const { data: { user: authUser }, error } = await supabase.auth.getUser();
              if (error || !authUser) {
                console.error('Error getting user after login:', error);
                router.push('/dashboard');
                return;
              }

              // Fetch user profile to get subscription tier
              const { data: profile, error: profileError } = await supabase
                .from('profiles')
                .select('subscription_tier')
                .eq('uuid', authUser.id)
                .single();

              if (profileError) {
                console.error('Error fetching user profile:', profileError);
                router.push('/dashboard');
                return;
              }

              // Check if user is on free tier (first-time user needing payment)
              const subscriptionTier = profile?.subscription_tier;
              if (!subscriptionTier || subscriptionTier === 'free') {
                console.log('First-time user detected, redirecting to payment');
                
                // Create Stripe checkout session for first-time user
                try {
                  const checkoutResponse = await fetch('/api/stripe/create-checkout-session', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                      priceId: 'price_1QSvKdRuGl6OdVJCYvQGhzJy', // Premium plan price ID
                      customerId: `cus_${authUser.id}`,
                      successUrl: `${window.location.origin}/dashboard?session_id={CHECKOUT_SESSION_ID}`,
                      cancelUrl: `${window.location.origin}/dashboard`,
                    }),
                  });

                  if (checkoutResponse.ok) {
                    const { url } = await checkoutResponse.json();
                    if (url) {
                      console.log('Redirecting to Stripe checkout:', url);
                      window.location.href = url; // Direct redirect to Stripe
                      return;
                    }
                  }
                } catch (checkoutError) {
                  console.error('Error creating checkout session:', checkoutError);
                }
              }
              
              // Default redirect to specified URL or dashboard for existing paid users or if payment setup fails
              console.log('Redirecting to:', redirectUrl);
              router.push(redirectUrl);
            } catch (error) {
              console.error('Error during post-login redirect logic:', error);
              router.push(redirectUrl);
            }
          }, 800); // Duration for phase 2
          
          // Store timeout for cleanup
          return () => clearTimeout(hideTimeout);
        }, 600); // Duration for phase 1
        
        // Store timeout for cleanup
        return () => clearTimeout(splashTimeout);
      }
    } catch (error) {
      console.error('Unexpected error during login:', error);
      setLoginError('An unexpected error occurred. Please try again.');
    } finally {
      // Only set loading to false if login failed
      if (!showSplash) {
        setIsLoadingEmailLogin(false);
      }
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoadingSignUp(true);
    setSignUpError(null);
    setLoginError(null);
    setSignUpSuccess(null);
    setShowConfetti(false); // Reset confetti
    // Use a standard email validation regex
    const emailRegex = /^[\w\-\.]+@([\w-]+\.)+[\w-]{2,4}$/;
    if (!emailRegex.test(signUpFormData.email)) {
      setSignUpError('Please enter a valid email address');
      setIsLoadingSignUp(false);
      return;
    }
    const passwordValidationError = validatePassword(signUpFormData.password);
    if (passwordValidationError) {
        setSignUpError(passwordValidationError);
        setIsLoadingSignUp(false);
        return;
    }
    if (signUpFormData.password !== signUpFormData.confirmPassword) {
      setSignUpError('Passwords do not match');
      setIsLoadingSignUp(false);
      return;
    }
    const { success: registerSuccess, error: registerError } = await register(signUpFormData);
    if (!registerSuccess) {
        if (registerError?.includes('User already registered')) {
             setSignUpError('An account with this email already exists. Please sign in.');
        } else if (registerError?.includes('Password should be at least 6 characters')) {
             setSignUpError('Password is too short (minimum 6 characters required by Supabase).');
        } else {
            setSignUpError(registerError || 'Sign up failed. Please try again.');
        }
        setIsLoadingSignUp(false);
    } else {
        // Registration successful
        // Supabase handles email confirmation flow if enabled.
        // The onAuthStateChange listener in AuthContext will handle the session update.
        setSignUpSuccess('Account created successfully! Please check your email to verify your account (if required) or try signing in.');
        setSignUpSuccess('Account created successfully! Please check your email to verify your account (if required) or try signing in.');
        setSignUpFormData({ email: '', password: '', confirmPassword: '' }); // Clear the form
        setShowConfetti(true); // Trigger confetti on success
        setIsLoadingSignUp(false); // Set loading false after success
        // Navigation will be handled by AuthGuard or context state changes elsewhere
    }
    // setIsLoadingSignUp(false); // Ensure loading state is managed in all branches
  };

  // Effect to turn off confetti after a delay
  useEffect(() => {
    if (showConfetti) {
      const timer = setTimeout(() => setShowConfetti(false), 3000); // Shortened duration to 3 seconds
      return () => clearTimeout(timer);
    }
  }, [showConfetti]);

  // Effect to reset loading states when user is authenticated
  useEffect(() => {
    if (user && !isLoading) {
      console.log('User authenticated, resetting loading states');
      setIsLoadingEmailLogin(false);
      setIsLoadingSignUp(false);
    }
  }, [user, isLoading]);

  return (
      <AuthGuard publicOnly={true}>
        {/* Wrap content with AuthGuard */}
        <div className="py-12 md:py-16 relative">
          {/* Confetti Overlay */}
          {showConfetti && (
            <Confetti
              width={width}
              height={height}
              recycle={false}
              numberOfPieces={100} // Further reduced for smaller visual footprint
              gravity={0.06} // Slower fall (already good)
              friction={0.98} // Gentler horizontal movement (already good)
              // Center the source horizontally and vertically
              confettiSource={{
                x: width / 2,
                y: height / 2, // Centered vertically
                w: 10, // Small source area
                h: 10
              }}
            />
          )}

          {/* Splash Screen */}
          {/* New Starburst Splash Screen */}
          <AnimatePresence>
            {showSplash && splashPhase && (
              <motion.div
                key="starburst-splash"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm"
                // style={{ pointerEvents: 'none' }} // Allow interaction if needed later
              >
                {/* Use motion.div for phase transitions */}
                <motion.div
                  key={splashPhase} // Re-trigger animation on phase change
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} // Smooth cubic bezier
                  className="relative w-64 h-64 md:w-80 md:h-80"
                >
                  {/* Placeholder for Starburst - Replace with actual SVG/Image components */}
                  {splashPhase === 'closed' && (
                    <div
                      className="absolute inset-0 rounded-full bg-gradient-radial from-white/80 via-cyan-400/50 to-transparent shadow-lg"
                      style={{ boxShadow: '0 0 80px 20px rgba(0, 255, 255, 0.3)' }}
                    >
                      {/* Inner static core */}
                       <div className="absolute inset-[40%] rounded-full bg-white"></div>
                    </div>
                  )}
                  {splashPhase === 'open' && (
                    <div
                      className="absolute inset-0"
                      style={{
                        backgroundImage: `
                          radial-gradient(circle at center, rgba(255, 255, 255, 0.8) 5%, transparent 15%),
                          conic-gradient(
                            from 0deg at 50% 50%,
                            rgba(0, 255, 255, 0.6) 0deg,
                            rgba(0, 200, 255, 0.4) 60deg,
                            rgba(0, 150, 255, 0.2) 120deg,
                            rgba(0, 100, 255, 0.1) 180deg,
                            rgba(0, 150, 255, 0.2) 240deg,
                            rgba(0, 200, 255, 0.4) 300deg,
                            rgba(0, 255, 255, 0.6) 360deg
                          )
                        `,
                        maskImage: `radial-gradient(circle at center, black 5%, transparent 70%)`,
                        animation: 'spin 5s linear infinite'
                      }}
                    >
                      {/* Optional inner glow or element */}
                      <div className="absolute inset-[20%] rounded-full bg-white/50 blur-xl"></div>
                    </div>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="container max-w-md mx-auto">
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Login</TabsTrigger>
                <TabsTrigger value="signup">Sign Up</TabsTrigger>
              </TabsList>
              <TabsContent value="login">
                <Card>
                  <CardHeader>
                    <CardTitle as="h1">Login</CardTitle>
                    <CardDescription>
                      Enter your email below to login to your account.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {loginError && (
                      <div className="flex items-center p-3 bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-700 rounded-md">
                        <AlertCircle className="h-5 w-5 text-red-500 dark:text-red-400 mr-2" />
                        <p className="text-sm text-red-700 dark:text-red-300">{loginError}</p>
                      </div>
                    )}
                    <form onSubmit={handleEmailLogin} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="login-email">Email</Label>
                        <div className="relative">
                          <Mail className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="login-email"
                            name="email"
                            type="email"
                            placeholder="m@example.com"
                            required
                            value={loginFormData.email}
                            onChange={handleLoginInputChange}
                            className="pl-8"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="login-password">Password</Label>
                          <Link href="/auth/forgot-password" className="text-sm text-blue-600 hover:underline dark:text-blue-400">
                            Forgot password?
                          </Link>
                        </div>
                        <div className="relative">
                          <Lock className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="login-password"
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={loginFormData.password}
                            onChange={handleLoginInputChange}
                            className="pl-8 pr-10" // Added pr-10 for eye icon
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground focus:outline-none"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                          >
                            {showPassword ? <EyeOff /> : <Eye />}
                          </button>
                        </div>
                      </div>
                      <Button type="submit" className="w-full" disabled={isLoadingEmailLogin}>
                        {isLoadingEmailLogin ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Please wait
                          </>
                        ) : (
                          'Login'
                        )}
                      </Button>
                    </form>
                  </CardContent>
                  {/* <CardFooter className="text-center text-sm">
                    Don't have an account?{' '}
                    <Link href="#" onClick={() => document.querySelector('[data-state="inactive"][value="signup"]')?.click()} className="underline ml-1">
                      Sign up
                    </Link>
                  </CardFooter> */}
                </Card>
              </TabsContent>
              <TabsContent value="signup">
                <Card>
                  <CardHeader>
                    <CardTitle as="h1">Sign Up</CardTitle>
                    <CardDescription>
                      Enter your information to create an account.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {signUpError && (
                      <div className="flex items-center p-3 bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-700 rounded-md">
                        <AlertCircle className="h-5 w-5 text-red-500 dark:text-red-400 mr-2" />
                        <p className="text-sm text-red-700 dark:text-red-300">{signUpError}</p>
                      </div>
                    )}
                    {signUpSuccess && (
                      <div className="flex items-center p-3 bg-green-100 dark:bg-green-900/30 border border-green-400 dark:border-green-700 rounded-md">
                        {/* You can add a success icon here if you like */}
                        <p className="text-sm text-green-700 dark:text-green-300">{signUpSuccess}</p>
                      </div>
                    )}
                    <form onSubmit={handleSignUpSubmit} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="signup-email">Email</Label>
                        <div className="relative">
                          <Mail className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="signup-email"
                            name="email"
                            type="email"
                            placeholder="name@example.com"
                            required
                            value={signUpFormData.email}
                            onChange={handleSignUpInputChange}
                            className="pl-8"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="signup-password">Password</Label>
                        <div className="relative">
                          <Lock className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="signup-password"
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={signUpFormData.password}
                            onChange={handleSignUpInputChange}
                            className="pl-8 pr-10" // Added pr-10 for eye icon
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground focus:outline-none"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                          >
                            {showPassword ? <EyeOff /> : <Eye />}
                          </button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="confirm-password">Confirm Password</Label>
                        <div className="relative">
                          <Lock className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="confirm-password"
                            name="confirmPassword"
                            type={showConfirmPassword ? 'text' : 'password'}
                            required
                            value={signUpFormData.confirmPassword}
                            onChange={handleSignUpInputChange}
                            className="pl-8 pr-10" // Added pr-10 for eye icon
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground focus:outline-none"
                            aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                          >
                            {showConfirmPassword ? <EyeOff /> : <Eye />}
                          </button>
                        </div>
                      </div>
                      <Button type="submit" className="w-full" disabled={isLoadingSignUp}>
                        {isLoadingSignUp ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Creating Account...
                          </>
                        ) : (
                          'Sign Up'
                        )}
                      </Button>
                    </form>
                  </CardContent>
                  {/* <CardFooter className="text-center text-sm">
                    Already have an account?{' '}
                    <Link href="#" onClick={() => document.querySelector('[data-state="inactive"][value="login"]')?.click()} className="underline ml-1">
                      Login
                    </Link>
                  </CardFooter> */}
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </AuthGuard>
    );
}
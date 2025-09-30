'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '../../components/ui/button'; // Relative path
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../../components/ui/card'; // Relative path
import { Input } from '../../components/ui/input'; // Relative path
import { Label } from '../../components/ui/label'; // Relative path
import { AlertCircle, Mail, Lock } from 'lucide-react'; // Removed User icon
import { useAuth } from '../../contexts/AuthContext'; // Relative path
import Link from 'next/link';
import { AuthGuard } from '../../components/auth/AuthGuard'; // Relative path

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    // name: '', // Removed name field
    email: '',
    password: '',
    confirmPassword: ''
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    // Basic client-side validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError('Please enter a valid email address');
      setIsLoading(false);
      return;
    }
    if (formData.password.length < 8) { // Enforce minimum length
        setError('Password must be at least 8 characters long.');
        setIsLoading(false);
        return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setIsLoading(false);
      return;
    }


    try {
      // Call register function from context (now using Supabase)
      const result = await register({
        // name: formData.name, // Removed name - pass it if needed for metadata
        email: formData.email,
        password: formData.password
      });

      if (!result.success) {
        // Handle specific Supabase error for existing user if needed
        if (result.error?.includes('User already registered')) {
             setError('An account with this email already exists. Please sign in.');
        } else if (result.error?.includes('Password should be at least 6 characters')) {
             setError('Password is too short (minimum 6 characters required by Supabase).'); // Example specific error
        }
         else {
            setError(result.error || 'Registration failed. Please try again.');
        }
      } else {
        // Registration successful, user might be auto-logged in by AuthContext listener
        // Redirect to dashboard
        router.push('/dashboard'); // Updated redirect path
      }
    } catch (err) {
      console.error('Registration error:', err);
      setError('An unexpected error occurred during registration.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    // Wrap the entire page content with AuthGuard for public-only routes
    <AuthGuard publicOnly={true}>
      <div className="py-12 md:py-16">
        <div className="container">
          <div className="max-w-md mx-auto">
            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-2xl font-bold">Create Your Account</CardTitle>
                <CardDescription>
                  Sign up with your email and password to get started
                </CardDescription>
              </CardHeader>
              <form onSubmit={handleSubmit}>
                <CardContent className="space-y-4">
                  {error && (
                    <div className="bg-destructive/15 p-3 rounded-md flex items-start space-x-3 text-sm">
                      <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Removed Full Name Input Section */}

                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <div className="relative">
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        placeholder="your.email@example.com"
                        required
                        value={formData.email}
                        onChange={handleInputChange}
                        disabled={isLoading}
                      />
                      <Mail className="absolute right-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">Password (min. 8 characters)</Label>
                    <div className="relative">
                      <Input
                        id="password"
                        name="password"
                        type="password"
                        placeholder="••••••••"
                        required
                        minLength={8} // Keep minLength for basic client-side check
                        value={formData.password}
                        onChange={handleInputChange}
                        disabled={isLoading}
                      />
                      <Lock className="absolute right-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirm Password</Label>
                    <div className="relative">
                      <Input
                        id="confirmPassword"
                        name="confirmPassword"
                        type="password"
                        placeholder="••••••••"
                        required
                        value={formData.confirmPassword}
                        onChange={handleInputChange}
                        disabled={isLoading}
                      />
                      <Lock className="absolute right-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex flex-col space-y-4">
                  <Button
                    type="submit"
                    className="w-full bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Creating Account...' : 'Create Account'}
                  </Button>

                  <p className="text-sm text-center mt-4">
                    Already have an account?{' '}
                    <Link href="/auth" className="text-tiffanyBlue hover:underline">
                      Sign in
                    </Link>
                  </p>
                </CardFooter>
              </form>
            </Card>
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}
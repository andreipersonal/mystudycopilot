'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertCircle, Mail, Lock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function AccountLinking() {
  const { user, isLoading } = useAuth();
  const [isLinking, setIsLinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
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
    setIsLinking(true);
    setError(null);
    setSuccess(null);

    try {
      // Call the register endpoint to link account
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: user?.fullname || 'User',
          email: formData.email,
          password: formData.password,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.error || 'Failed to link account');
      } else {
        setSuccess('Account linked successfully!');
        setFormData({ email: '', password: '' });
      }
    } catch (error) {
      console.error('Account linking error:', error);
      setError('An error occurred while linking your account');
    } finally {
      setIsLinking(false);
    }
  };

  // Don't show the component if user is not logged in
  if (isLoading || !user) {
    return null;
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="text-xl font-semibold">Link Another Account</CardTitle>
        <CardDescription>
          Connect an email/password login to your existing account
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
          
          {success && (
            <div className="bg-green-500/15 p-3 rounded-md flex items-start space-x-3 text-sm">
              <div className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5">✓</div>
              <span>{success}</span>
            </div>
          )}
          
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
              />
              <Mail className="absolute right-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="••••••••"
                required
                value={formData.password}
                onChange={handleInputChange}
              />
              <Lock className="absolute right-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <Button 
            type="submit" 
            className="w-full bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white"
            disabled={isLinking}
          >
            {isLinking ? 'Linking...' : 'Link Account'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
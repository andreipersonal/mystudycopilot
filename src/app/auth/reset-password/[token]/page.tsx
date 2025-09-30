'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '../../../../components/ui/button'; // Relative path
import { Input } from '../../../../components/ui/input'; // Relative path
import { Label } from '../../../../components/ui/label'; // Relative path
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../../components/ui/card'; // Relative path
import { useToast } from '../../../../hooks/use-toast'; // Relative path

export default function ResetPasswordPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const token = params?.token as string; // Extract token from URL

  // Note: With Supabase Auth, this page might not be needed if Supabase handles
  // the password update UI via its own flow after the email link is clicked.
  // However, we keep the PUT request logic here for now, assuming it might
  // still be called by a custom flow or if Supabase redirects back here.
  // If using Supabase's default reset flow, this page might just show a success/error message
  // after Supabase handles the update on its end.

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError('Invalid or missing reset token in the link.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    // TODO: Add stricter password validation here (reuse validatePassword function?)
    if (password.length < 6) { // Basic length check (Supabase default min is 6)
        setError('Password must be at least 6 characters long.');
        return;
    }

    setIsLoading(true);

    try {
      // This API endpoint might be deprecated if using Supabase default reset flow
      const response = await fetch('/api/auth/reset-password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to reset password.');
      }

      toast({
        title: 'Success',
        description: 'Your password has been reset successfully. Please log in.',
      });
      router.push('/auth'); // Redirect to login page on success

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(errorMessage);
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Reset Your Password</CardTitle>
          <CardDescription>Enter your new password below.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">New Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Resetting...' : 'Reset Password'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
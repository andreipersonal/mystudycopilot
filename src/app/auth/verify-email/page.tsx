'use client';

import React, { useState } from 'react';
import { Button } from '../../../components/ui/button'; // Relative path
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../../../components/ui/card'; // Relative path
import { useAuth } from '../../../contexts/AuthContext'; // Relative path
import { useToast } from '../../../hooks/use-toast'; // Relative path
import { Loader2, MailCheck } from 'lucide-react';
import { AuthGuard } from '../../../components/auth/AuthGuard'; // Relative path

export default function VerifyEmailPage() {
  const { user, resendVerificationEmail, logout, isLoading: isAuthLoading } = useAuth();
  const { toast } = useToast();
  const [isResending, setIsResending] = useState(false);
  const [resendStatus, setResendStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const handleResendClick = async () => {
    setIsResending(true);
    setResendStatus('idle');
    const result = await resendVerificationEmail();
    if (result.success) {
      setResendStatus('success');
      toast({
        title: 'Verification Email Sent',
        description: 'Please check your inbox (and spam folder).',
      });
    } else {
      setResendStatus('error');
      toast({
        title: 'Error Sending Email',
        description: result.error || 'Could not resend verification email. Please try again later.',
        variant: 'destructive',
      });
    }
    setIsResending(false);
  };

  // Note: This page should only be reachable if the user is logged in but not verified.
  // The AuthGuard handles redirecting verified users away.
  // We wrap it anyway to handle the loading state cleanly.
  return (
    // Use AuthGuard to ensure user is loaded, but don't require verification here
    <AuthGuard>
        <div className="flex items-center justify-center min-h-[calc(100vh-200px)] py-12">
            <Card className="w-full max-w-md">
                <CardHeader className="text-center">
                    <MailCheck className="mx-auto h-12 w-12 text-tiffanyBlue mb-4" />
                    <CardTitle className="text-2xl">Verify Your Email</CardTitle>
                    <CardDescription>
                        A verification link has been sent to{' '}
                        <span className="font-medium text-foreground">{user?.email || 'your email address'}</span>.
                        Please click the link to activate your account.
                    </CardDescription>
                </CardHeader>
                <CardContent className="text-center space-y-4">
                    <p className="text-sm text-muted-foreground">
                        Didn't receive the email? Check your spam folder or click below to resend.
                    </p>
                    <Button
                        onClick={handleResendClick}
                        disabled={isResending || isAuthLoading}
                        className="w-full"
                    >
                        {isResending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        {isResending ? 'Sending...' : 'Resend Verification Email'}
                    </Button>
                    {resendStatus === 'success' && (
                        <p className="text-sm text-green-600">Verification email sent successfully!</p>
                    )}
                     {resendStatus === 'error' && (
                        <p className="text-sm text-destructive">Failed to send email. Please try again.</p>
                    )}
                </CardContent>
                <CardFooter className="flex justify-center">
                     <Button variant="outline" size="sm" onClick={logout} disabled={isAuthLoading}>
                        Log Out
                     </Button>
                </CardFooter>
            </Card>
        </div>
    </AuthGuard>
  );
}
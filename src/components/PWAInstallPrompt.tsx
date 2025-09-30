'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Download, X, Smartphone } from 'lucide-react';
import { canInstallPWA, installPWA, isPWAInstalled } from '@/lib/pwa';

interface PWAInstallPromptProps {
  className?: string;
}

export function PWAInstallPrompt({ className }: PWAInstallPromptProps) {
  const [showPrompt, setShowPrompt] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    // Check if PWA can be installed
    const checkInstallability = () => {
      if (canInstallPWA() && !isPWAInstalled()) {
        setShowPrompt(true);
      }
    };

    // Listen for install availability
    const handleInstallAvailable = () => {
      if (!isPWAInstalled()) {
        setShowPrompt(true);
      }
    };

    // Listen for install completion
    const handleInstallComplete = () => {
      setShowPrompt(false);
      setIsInstalling(false);
    };

    // Initial check
    checkInstallability();

    // Add event listeners
    window.addEventListener('pwa-install-available', handleInstallAvailable);
    window.addEventListener('pwa-install-complete', handleInstallComplete);

    return () => {
      window.removeEventListener('pwa-install-available', handleInstallAvailable);
      window.removeEventListener('pwa-install-complete', handleInstallComplete);
    };
  }, []);

  const handleInstall = async () => {
    setIsInstalling(true);
    try {
      const success = await installPWA();
      if (success) {
        setShowPrompt(false);
      }
    } catch (error) {
      console.error('PWA installation failed:', error);
    } finally {
      setIsInstalling(false);
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    // Store dismissal in localStorage to avoid showing again for a while
    localStorage.setItem('pwa-install-dismissed', Date.now().toString());
  };

  // Don't show if dismissed recently (24 hours)
  useEffect(() => {
    const dismissed = localStorage.getItem('pwa-install-dismissed');
    if (dismissed) {
      const dismissedTime = parseInt(dismissed);
      const now = Date.now();
      const dayInMs = 24 * 60 * 60 * 1000;
      
      if (now - dismissedTime < dayInMs) {
        setShowPrompt(false);
      }
    }
  }, []);

  if (!showPrompt) {
    return null;
  }

  return (
    <Card className={`fixed bottom-4 right-4 z-50 w-80 border-teal-500/20 bg-black/90 backdrop-blur-sm ${className}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-teal-400" />
            <CardTitle className="text-sm text-white">Install StudyCopilot</CardTitle>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDismiss}
            className="h-6 w-6 p-0 text-gray-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <CardDescription className="text-xs text-gray-300">
          Install our app for a better experience with offline access and push notifications.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="flex gap-2">
          <Button
            onClick={handleInstall}
            disabled={isInstalling}
            className="flex-1 bg-teal-600 hover:bg-teal-700 text-white text-xs h-8"
          >
            <Download className="h-3 w-3 mr-1" />
            {isInstalling ? 'Installing...' : 'Install'}
          </Button>
          <Button
            variant="outline"
            onClick={handleDismiss}
            className="border-gray-600 text-gray-300 hover:bg-gray-800 text-xs h-8"
          >
            Later
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default PWAInstallPrompt;
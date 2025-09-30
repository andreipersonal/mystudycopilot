'use client';

import React from 'react';
// Import AuthProvider
import { AuthProvider } from '../contexts/AuthContext'; // Use relative path

export function Providers({ children }: { children: React.ReactNode }) {
  // Wrap children with AuthProvider
  return <AuthProvider>{children}</AuthProvider>;
}
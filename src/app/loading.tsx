import React from 'react';
import { Loader2 } from '@/lib/icons';

// This is the root loading UI for the entire application.
// It will be shown automatically during page transitions.
export default function Loading() {
  return (
    <div className="flex justify-center items-center fixed inset-0 bg-background z-50">
      {/* Ensure this matches the loader style used elsewhere for consistency */}
      <Loader2 className="h-12 w-12 animate-spin text-tiffanyBlue" />
    </div>
  );
}
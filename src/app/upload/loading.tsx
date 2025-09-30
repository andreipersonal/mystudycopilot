import React from 'react';
import { Loader2 } from 'lucide-react';

// This component will be automatically shown by Next.js
// while the content of app/upload/page.tsx is loading.
export default function UploadLoading() {
  return (
    <div className="flex justify-center items-center h-[calc(100vh-200px)]"> {/* Adjust height as needed */}
      <Loader2 className="h-12 w-12 animate-spin text-tiffanyBlue" />
    </div>
  );
}
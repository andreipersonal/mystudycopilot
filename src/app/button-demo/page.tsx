'use client';

import { GitHubButton } from '@/components/ui/github-button';
import '@/styles/github-button.css';

export default function ButtonDemo() {
  return (
    <div className="container mx-auto py-12 px-4">
      <h1 className="text-3xl font-bold mb-8">GitHub Button Examples</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold mb-2">Default Button</h2>
          <GitHubButton />
          
          <h2 className="text-xl font-semibold mb-2 mt-6">Custom Star Count</h2>
          <GitHubButton />
          
          <h2 className="text-xl font-semibold mb-2 mt-6">Custom Text</h2>
          <GitHubButton>Follow on GitHub</GitHubButton>
        </div>
        
        <div className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold mb-2">With Link</h2>
          <GitHubButton>Visit Repository</GitHubButton>
          
          <h2 className="text-xl font-semibold mb-2 mt-6">No Star Count</h2>
          <GitHubButton>GitHub</GitHubButton>
          
          <h2 className="text-xl font-semibold mb-2 mt-6">Custom Width</h2>
          <GitHubButton className="max-w-xs">Star Repository</GitHubButton>
        </div>
      </div>
      
      <div className="mt-12 p-6 border rounded-lg bg-gray-50">
        <h2 className="text-xl font-semibold mb-4">Usage Example</h2>
        <pre className="bg-gray-800 text-white p-4 rounded overflow-x-auto">
          <code>{`import { GitHubButton } from '@/components/ui/github-button';
import '@/styles/github-button.css';

// Basic usage
<GitHubButton />

// With custom star count
<GitHubButton starCount={42} />

// With custom text
<GitHubButton>Follow on GitHub</GitHubButton>

// Without star count
<GitHubButton starCount={undefined}>GitHub</GitHubButton>`}</code>
        </pre>
      </div>
    </div>
  );
}
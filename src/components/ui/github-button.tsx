import React from 'react';

const GitHubButton = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  ({ className, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        // Base classes + Tailwind group utility for hover effect
        className={`
          flex overflow-hidden items-center text-sm font-medium outline-none /* Force remove outline */
          /* Removed focus-visible ring */ disabled:pointer-events-none
          disabled:opacity-50 text-white /* Removed shadow & hardcoded bg colors */
          h-9 px-4 py-2 whitespace-pre group relative w-full justify-center
          gap-2 rounded-md transition-all duration-300 ease-out
          hover:ring-2 hover:ring-white hover:ring-offset-2 /* Added white hover ring */
          ${className}
        `}
        {...props}
      >
        {/* Animated shine element */}
        <span className="absolute right-0 -mt-12 h-32 w-8 translate-x-12 rotate-12 bg-white opacity-10 transition-all duration-1000 ease-out group-hover:-translate-x-40" />

        {/* Button Content */}
        <div className="flex items-center">
          {/* Removed GitHub SVG */}
          {/* Use children prop for button text */}
          <span className="ml-1 text-white no-underline">{children}</span> {/* Explicitly remove underline */}
        </div>
        {/* Removed Star Count Div */}
      </button>
    );
  }
);

GitHubButton.displayName = "GitHubButton"; // Add display name

export { GitHubButton };
export default GitHubButton;
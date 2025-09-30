import React from 'react';

/**
 * SkipLink component provides keyboard-accessible navigation
 * Allows users to skip directly to main content
 * Follows WCAG 2.1 guidelines for accessibility
 */
const SkipLink: React.FC = () => {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 bg-blue-600 text-white px-4 py-2 rounded-md font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      tabIndex={0}
    >
      Skip to main content
    </a>
  );
};

export default SkipLink;
import Link from 'next/link'
import { Logo } from '@/components/layout/Logo'

export function Footer() {
  return (
    <footer role="contentinfo" className="w-full border-t bg-black text-white">
      <div className="container py-10 md:py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <Logo />
            <p className="text-sm text-gray-300 max-w-xs">
              StudyCopilot is an AI-powered learning platform that transforms your study materials into effective and engaging learning tools.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4 md:gap-8">
            <nav role="navigation" aria-label="Company links" className="space-y-3">
              <h2 className="text-sm font-medium text-white">Company</h2>
              <ul className="space-y-2">
                <li>
                  <Link href="/about" className="text-sm text-gray-300 hover:text-tiffanyBlue">
                    About
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="text-sm text-gray-300 hover:text-tiffanyBlue">
                    Contact
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="text-sm text-gray-300 hover:text-tiffanyBlue">
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="text-sm text-gray-300 hover:text-tiffanyBlue">
                    Terms
                  </Link>
                </li>
              </ul>
            </nav>
            <nav role="navigation" aria-label="Product links" className="space-y-3">
              <h2 className="text-sm font-medium text-white">Product</h2>
              <ul className="space-y-2">
                <li>
                  <Link href="/features" className="text-sm text-gray-300 hover:text-tiffanyBlue">
                    Features
                  </Link>
                </li>
                <li>
                  <Link href="/pricing" className="text-sm text-gray-300 hover:text-tiffanyBlue">
                    Pricing
                  </Link>
                </li>
                <li>
                  <Link href="/upload" className="text-sm text-gray-300 hover:text-tiffanyBlue">
                    Upload
                  </Link>
                </li>
                <li>
                  <Link href="/brainrot" className="text-sm text-gray-300 hover:text-tiffanyBlue">
                    Brainrot Videos
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>
        <div className="flex flex-col-reverse md:flex-row md:items-center justify-between mt-10 pt-5 border-t border-gray-800">
          <p className="text-xs text-gray-300 mt-4 md:mt-0">
            &copy; {new Date().getFullYear()} StudyCopilot. All rights reserved.
          </p>
          <nav role="navigation" aria-label="Social media links" className="flex items-center space-x-4">
            <Link href="#" className="text-gray-300 hover:text-tiffanyBlue">
              <span className="sr-only">Twitter</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"></path>
              </svg>
            </Link>
            <Link href="#" className="text-gray-300 hover:text-tiffanyBlue">
              <span className="sr-only">Instagram</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5"></rect>
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"></line>
              </svg>
            </Link>
            <Link href="#" className="text-gray-300 hover:text-tiffanyBlue">
              <span className="sr-only">GitHub</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"></path>
                <path d="M9 18c-4.51 2-5-2-7-2"></path>
              </svg>
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  )
}

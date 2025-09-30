'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
// import { Logo } from '@/components/layout/Logo' // Removed old logo import
// import { LiquidMetalLogoAdvanced } from '@/components/layout/LiquidMetalLogoAdvanced' // Removed old logo import
import TrueFocus from '@/components/effects/TrueFocus' // Added TrueFocus import
import { MainNav } from '@/components/layout/MainNav'
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetHeader } from '@/components/ui/sheet'
import { Menu, User, LogOut, Upload } from '@/lib/icons'
import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'

export function Header() {
  const [isOpen, setIsOpen] = useState(false)
  const { user, isAuthenticated, logout } = useAuth()

  const handleLogout = async () => {
    try {
      console.log('Header: Initiating logout...');
      await logout();
      console.log('Header: Logout completed');
    } catch (error) {
      console.error('Header: Logout error:', error);
      // Even if there's an error, close the mobile menu
    } finally {
      setIsOpen(false);
    }
  }

  return (
    <header role="banner" className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"> {/* Reverted background to theme variable */}
      <div className="container flex h-20 items-center justify-between"> {/* Reverted header height to original */}
        <div className="flex justify-center items-center mx-auto md:mx-0 bg-transparent"> {/* Removed space-x-1 */}
          <TrueFocus
            sentence="StudyCopilot" // Back to single sentence
            manualMode={true}
            // Removed borderColor and glowColor props
            blurAmount={0} // No initial blur
          />
        </div>
        <nav role="navigation" aria-label="Main navigation" className="hidden md:flex items-center space-x-4">
          <MainNav />
          {isAuthenticated ? (
            <div className="flex items-center space-x-2">
              <Link href="/dashboard">
                <Button variant="ghost" className="text-tiffanyBlue hover:text-tiffanyBlue/80">
                  Dashboard
                </Button>
              </Link>
              <Link href="/upload">
                <Button variant="ghost" className="text-tiffanyBlue hover:text-tiffanyBlue/80">
                  <Upload className="h-4 w-4 mr-2" />
                  Upload
                </Button>
              </Link>
              <Link href="/profile">
                <Button variant="ghost" className="text-tiffanyBlue hover:text-tiffanyBlue/80">
                  <User className="h-4 w-4 mr-2" />
                  Profile
                </Button>
              </Link>
              <Button 
                variant="ghost" 
                onClick={handleLogout}
                className="text-red-500 hover:text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          ) : (
            <Link href="/auth?redirect=/dashboard">
              <Button className="ml-4 bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany" data-testid="header-get-started-button">Get Started</Button>
            </Link>
          )}
        </nav>
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild className="md:hidden">
            <Button variant="ghost" size="icon" aria-label="Open navigation menu">
              <Menu className="h-6 w-6" />
              <span className="sr-only">Toggle menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-[240px] sm:w-[300px]">
            <SheetHeader>
              <SheetTitle>Navigation Menu</SheetTitle>
            </SheetHeader>
            <nav role="navigation" aria-label="Mobile navigation" className="flex flex-col gap-6 py-6">
              <MainNav className="flex flex-col space-y-3" />
              {isAuthenticated ? (
                <div className="flex flex-col space-y-3">
                  <Link href="/dashboard" onClick={() => setIsOpen(false)}>
                    <Button variant="ghost" className="w-full justify-start text-tiffanyBlue hover:text-tiffanyBlue/80">
                      Dashboard
                    </Button>
                  </Link>
                  <Link href="/upload" onClick={() => setIsOpen(false)}>
                    <Button variant="ghost" className="w-full justify-start text-tiffanyBlue hover:text-tiffanyBlue/80">
                      <Upload className="h-4 w-4 mr-2" />
                      Upload
                    </Button>
                  </Link>
                  <Link href="/profile" onClick={() => setIsOpen(false)}>
                    <Button variant="ghost" className="w-full justify-start text-tiffanyBlue hover:text-tiffanyBlue/80">
                      <User className="h-4 w-4 mr-2" />
                      Profile
                    </Button>
                  </Link>
                  <Button 
                    variant="ghost" 
                    onClick={handleLogout}
                    className="w-full justify-start text-red-500 hover:text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Logout
                  </Button>
                </div>
              ) : (
                <Link href="/auth?redirect=/dashboard" onClick={() => setIsOpen(false)}>
                  <Button className="w-full bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany" data-testid="mobile-get-started-button">Get Started</Button>
                </Link>
              )}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  )
}

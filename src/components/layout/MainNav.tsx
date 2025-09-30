import React from 'react'; // Explicit import workaround

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

interface MainNavProps {
  className?: string
}

export function MainNav({ className }: MainNavProps) {
  const pathname = usePathname()

  const routes = [
    {
      href: '/',
      label: 'Home',
      active: pathname === '/',
    },
    {
      href: '/features',
      label: 'Features',
      active: pathname === '/features',
    },
    // Removed Mind Map link
    {
      href: '/pricing',
      label: 'Pricing',
      active: pathname === '/pricing',
    },
    {
      href: '/about',
      label: 'About',
      active: pathname === '/about',
    },
    {
      href: '/contact',
      label: 'Contact',
      active: pathname === '/contact',
    },
  ]

  return (
    <nav className={cn('flex items-center space-x-6 lg:space-x-8', className)}>
      {routes.map((route) => (
        <Link
          key={route.href}
          href={route.href}
          className={cn(
            'text-sm font-medium transition-colors hover:text-tiffanyBlue text-shadow-none', // Added text-shadow-none
            route.active ? 'text-tiffanyBlue' : 'text-foreground' // Use theme foreground color
          )}
        >
          {route.label}
        </Link>
      ))}
    </nav>
  )
}
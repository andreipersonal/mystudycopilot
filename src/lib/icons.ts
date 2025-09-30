// Centralized icon library for optimized bundle size
// This file exports only the icons we actually use, reducing the bundle size
// compared to importing individual icons from lucide-react throughout the app

export {
  // Authentication & User
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogOut,
  
  // Navigation & UI
  Menu,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  X,
  Plus,
  
  // Status & Feedback
  CheckCircle,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Loader2,
  Check,
  Circle,
  
  // File & Upload
  FileUp,
  FileText,
  Upload,
  
  // Communication & AI
  Send,
  Bot,
  MessageCircle,
  
  // Learning & Education
  BookOpen,
  Brain,
  Target,
  ListChecks,
  Award,
  Book,
  
  // Media & Content
  Play,
  Film,
  
  // System & Monitoring
  Activity,
  Globe,
  Server,
  Database,
  MemoryStick,
  TrendingUp,
  RefreshCw,
  Shield,
  Bell,
  BellOff,
  
  // Business & Payment
  CreditCard,
  Receipt,
  Crown,
  
  // Time & Calendar
  Clock,
  Calendar,
  
  // Contact & Location
  Phone,
  MapPin,
  
  // Settings & Configuration
  Settings,
  
  // Miscellaneous
  Download,
  ExternalLink,
  Zap,
  Cpu,
  HelpCircle,
  MailCheck,
  Smartphone,
  Users,
  Sparkles
} from 'lucide-react'

// Icon size variants for consistent usage
export const iconSizes = {
  xs: 'h-3 w-3',
  sm: 'h-4 w-4', 
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
  xl: 'h-8 w-8',
  '2xl': 'h-12 w-12'
} as const

// Common icon classes for consistent styling
export const iconClasses = {
  primary: 'text-tiffanyBlue',
  muted: 'text-muted-foreground',
  destructive: 'text-destructive',
  success: 'text-green-600',
  warning: 'text-yellow-600',
  spinning: 'animate-spin'
} as const

// Helper function to combine icon size and class
export const getIconClass = (size: keyof typeof iconSizes, variant?: keyof typeof iconClasses) => {
  const sizeClass = iconSizes[size]
  const variantClass = variant ? iconClasses[variant] : ''
  return `${sizeClass} ${variantClass}`.trim()
}
'use client'

import { Loader2, CheckCircle2, AlertCircle, Search } from 'lucide-react'

type Status = 'idle' | 'searching' | 'fetching' | 'ready' | 'error'

interface StatusMessageProps {
  status: Status
  errorMessage?: string
}

const statusConfig = {
  idle: {
    icon: Search,
    message: 'Enter a channel name to get started',
    className: 'text-muted-foreground',
  },
  searching: {
    icon: Loader2,
    message: 'Searching for channel...',
    className: 'text-primary',
    spin: true,
  },
  fetching: {
    icon: Loader2,
    message: 'Fetching videos...',
    className: 'text-primary',
    spin: true,
  },
  ready: {
    icon: CheckCircle2,
    message: 'Ready to download',
    className: 'text-green-600 dark:text-green-500',
  },
  error: {
    icon: AlertCircle,
    message: 'An error occurred',
    className: 'text-destructive',
  },
}

export function StatusMessage({ status, errorMessage }: StatusMessageProps) {
  const config = statusConfig[status]
  const Icon = config.icon

  return (
    <div className={`flex items-center gap-2 text-sm ${config.className}`}>
      <Icon className={`h-4 w-4 ${'spin' in config && config.spin ? 'animate-spin' : ''}`} />
      <span>{status === 'error' && errorMessage ? errorMessage : config.message}</span>
    </div>
  )
}

import { Progress } from '@/components/ui/progress'
import { useEffect } from 'react'
import {
  sanitizePercentage,
  logError,
  createAppError,
} from '@/lib/error-handling'

interface VoteProgressProps {
  percentage: number
  option: 'yes' | 'no'
}

export default function VoteProgress({
  percentage,
  option,
}: VoteProgressProps) {
  // Sanitize percentage value using error handling utilities
  const safePercentage = sanitizePercentage(percentage, 0)

  // Debug logging to track percentage changes
  console.log(`📊 VoteProgress ${option} render:`, {
    percentage,
    safePercentage,
  })

  // Track percentage changes
  useEffect(() => {
    console.log(
      `🔄 VoteProgress ${option} percentage changed:`,
      percentage,
      '→',
      safePercentage
    )
  }, [percentage, safePercentage, option])

  // Log warnings for invalid props in development
  if (process.env.NODE_ENV === 'development' && percentage !== safePercentage) {
    logError(
      createAppError(
        'validation',
        `Invalid percentage: ${percentage}, sanitized to: ${safePercentage}`
      )
    )
  }

  return (
    <div className='w-full'>
      <Progress
        value={safePercentage}
        className='h-3 bg-gray-200 [&>div]:bg-gray-800'
      />
    </div>
  )
}

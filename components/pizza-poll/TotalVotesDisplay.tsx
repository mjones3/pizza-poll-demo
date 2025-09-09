import { Badge } from '@/components/ui/badge'
import { sanitizeNumber, logError, createAppError } from '@/lib/error-handling'

interface TotalVotesDisplayProps {
  totalVotes: number
}

export default function TotalVotesDisplay({
  totalVotes,
}: TotalVotesDisplayProps) {
  // Sanitize total votes value using error handling utilities
  const safeTotalVotes = sanitizeNumber(
    totalVotes,
    0,
    Number.MAX_SAFE_INTEGER,
    0
  )

  // Log warnings for invalid props in development
  if (process.env.NODE_ENV === 'development' && totalVotes !== safeTotalVotes) {
    logError(
      createAppError(
        'validation',
        `Invalid totalVotes: ${totalVotes}, sanitized to: ${safeTotalVotes}`
      )
    )
  }

  return (
    <div className='flex flex-col items-center gap-2'>
      <Badge variant='outline' className='text-base px-4 py-2'>
        <span className='mr-2'>📊</span>
        Total Votes: {safeTotalVotes.toLocaleString()}
      </Badge>
      {safeTotalVotes > 0 && (
        <div className='text-sm text-muted-foreground'>
          Live results updating in real-time
        </div>
      )}
    </div>
  )
}

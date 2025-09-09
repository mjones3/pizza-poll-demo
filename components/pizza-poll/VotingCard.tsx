import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import VoteProgress from './VoteProgress'
import { VotingCardProps } from '@/types/pizza-poll'
import {
  sanitizeNumber,
  sanitizePercentage,
  logError,
  createAppError,
} from '@/lib/error-handling'

export default function VotingCard({
  option,
  votes,
  totalVotes,
  percentage,
  hasVoted,
  userVote,
  isVoting,
  onVote,
}: VotingCardProps) {
  // Sanitize input values using error handling utilities
  const safeVotes = sanitizeNumber(votes, 0, Number.MAX_SAFE_INTEGER, 0)
  const safeTotalVotes = sanitizeNumber(
    totalVotes,
    0,
    Number.MAX_SAFE_INTEGER,
    0
  )
  const safeOption = option === 'yes' || option === 'no' ? option : 'yes'

  // Log warnings for invalid props in development
  if (process.env.NODE_ENV === 'development') {
    if (votes !== safeVotes) {
      logError(
        createAppError(
          'validation',
          `Invalid votes prop: ${votes}, sanitized to: ${safeVotes}`
        )
      )
    }
    if (totalVotes !== safeTotalVotes) {
      logError(
        createAppError(
          'validation',
          `Invalid totalVotes prop: ${totalVotes}, sanitized to: ${safeTotalVotes}`
        )
      )
    }
    if (option !== safeOption) {
      logError(
        createAppError(
          'validation',
          `Invalid option prop: ${option}, defaulted to: ${safeOption}`
        )
      )
    }
  }

  // Use server-calculated percentage with sanitization
  const safePercentage = sanitizePercentage(percentage, 0)

  // Determine button state and text
  const isDisabled = hasVoted || isVoting
  const isUserChoice = userVote === safeOption

  // Button text logic based on requirements with error handling
  const getButtonText = () => {
    try {
      if (isVoting) {
        return 'Voting...'
      }
      if (safeOption === 'yes' && userVote === 'yes') {
        return 'Voted'
      }
      return safeOption === 'yes' ? 'Yes' : 'No'
    } catch (error) {
      console.warn('Error getting button text:', error)
      return safeOption === 'yes' ? 'Yes' : 'No'
    }
  }

  // Handle vote click with comprehensive error handling
  const handleVote = () => {
    try {
      // Validate state before attempting vote
      if (hasVoted) {
        logError(
          createAppError('validation', 'Attempted to vote when already voted')
        )
        return
      }

      if (isVoting) {
        logError(
          createAppError(
            'validation',
            'Attempted to vote while voting in progress'
          )
        )
        return
      }

      if (!onVote || typeof onVote !== 'function') {
        logError(
          createAppError(
            'validation',
            'onVote callback is not available or not a function'
          )
        )
        return
      }

      // Validate option before calling
      if (safeOption !== 'yes' && safeOption !== 'no') {
        logError(
          createAppError('validation', `Invalid vote option: ${safeOption}`)
        )
        return
      }

      onVote(safeOption)
    } catch (error) {
      logError(
        error instanceof Error
          ? error
          : createAppError('unknown', 'Vote handling error')
      )
    }
  }

  return (
    <Card className='p-6 shadow-lg'>
      <div className='flex items-start gap-4 mb-4'>
        <div className='w-8 h-8 rounded-full border-2 border-gray-400 flex items-center justify-center flex-shrink-0 mt-1'>
          {safeOption === 'yes' ? (
            <div className='w-4 h-4 text-gray-600'>✓</div>
          ) : (
            <div className='w-4 h-4 text-gray-600'>✕</div>
          )}
        </div>
        <div className='flex-1'>
          <h3 className='text-xl font-bold text-gray-700 mb-1'>
            {safeOption.toUpperCase()}
          </h3>
          <p className='text-sm text-gray-600 mb-4'>
            Vote "{safeOption}" for ordering pizza.
          </p>
          <div className='text-2xl font-bold text-gray-700 mb-2'>
            {safePercentage}%
          </div>
          <VoteProgress percentage={safePercentage} option={safeOption} />
          <Button
            onClick={handleVote}
            disabled={isDisabled}
            className='mt-4 bg-gray-800 hover:bg-gray-700 text-white px-6'
          >
            Vote
          </Button>
        </div>
      </div>
    </Card>
  )
}

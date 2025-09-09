'use client'

import { useState, useEffect, useCallback } from 'react'

import VotingCard from './VotingCard'
import TotalVotesDisplay from './TotalVotesDisplay'
import ErrorBoundary from './ErrorBoundary'
import { Card } from '@/components/ui/card'
import { VoteState, ConnectionStatus } from '@/types/pizza-poll'
import { socketManager } from '@/lib/socket'
import {
  logError,
  createAppError,
  debounce,
  throttle,
} from '@/lib/error-handling'

function PizzaPollAppContent() {
  // Initialize with empty vote state
  const [voteState, setVoteState] = useState<VoteState>({
    yesVotes: 0,
    noVotes: 0,
    totalVotes: 0,
    yesPercentage: 0,
    noPercentage: 0,
  })

  const [userVote, setUserVote] = useState<'yes' | 'no' | null>(null)
  const [hasVoted, setHasVoted] = useState(false)
  const [isVoting, setIsVoting] = useState(false)
  const [voteTimeout, setVoteTimeout] = useState<NodeJS.Timeout | null>(null)
  // Connection status management
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>({
    isConnected: false,
    isConnecting: false,
    error: null,
  })

  // Debug: Log when voteState changes
  useEffect(() => {
    console.log('🔄 VoteState changed:', voteState)
  }, [voteState])

  // Initialize socket connection
  useEffect(() => {
    try {
      const socket = socketManager.connect()

      // Subscribe to connection status changes
      const unsubscribe = socketManager.onConnectionStatusChange(status => {
        setConnectionStatus(status)

        // Request current state when connected
        if (status.isConnected && !status.isConnecting) {
          socketManager.safeEmit('requestCurrentState')
        }
      })

      // Set up connection status listeners for backward compatibility
      const handleConnect = () => {
        // Request current state when connected
        socketManager.safeEmit('requestCurrentState')
      }

      const handleDisconnect = () => {
        // Connection status is now managed by SocketManager
      }

      const handleConnectError = (_error: Error) => {
        // Connection status is now managed by SocketManager
      }

      // Real-time vote update handlers with error handling
      const handleVoteUpdate = (data: VoteState) => {
        try {
          console.log('📊 VOTE UPDATE RECEIVED:', data)
          console.log('📊 Current state before update:', voteState)
          setVoteState(prevState => {
            console.log('📊 Updating state from:', prevState, 'to:', data)
            return { ...data }
          })

          // Clear any previous errors when receiving valid data
          setConnectionStatus(prev => ({
            ...prev,
            error: prev.error?.includes('Vote failed') ? null : prev.error,
          }))
        } catch (error) {
          console.error('Error processing vote update:', error)
        }
      }

      const handleCurrentState = (data: VoteState) => {
        try {
          console.log('Received current state:', data)
          setVoteState(data)

          // Clear any previous errors when receiving valid data
          setConnectionStatus(prev => ({
            ...prev,
            error: prev.error?.includes('Vote failed') ? null : prev.error,
          }))
        } catch (error) {
          console.error('Error processing current state:', error)
        }
      }

      const handleVoteConfirmed = (userVoteOption: 'yes' | 'no') => {
        try {
          console.log('Vote confirmed:', userVoteOption)
          setUserVote(userVoteOption)
          setHasVoted(true)
          setIsVoting(false)

          // Clear vote timeout if it exists
          if (voteTimeout) {
            clearTimeout(voteTimeout)
            setVoteTimeout(null)
          }

          // Clear any vote-related errors
          setConnectionStatus(prev => ({
            ...prev,
            error: prev.error?.includes('Vote') ? null : prev.error,
          }))
        } catch (error) {
          console.error('Error processing vote confirmation:', error)
          setIsVoting(false)
        }
      }

      const handleVoteError = (error: {
        message: string
        type?: string
        timestamp?: string
      }) => {
        try {
          logError(
            createAppError('server', error.message || 'Unknown vote error'),
            'Vote submission'
          )

          // Reset voting state on error to allow retry
          setHasVoted(false)
          setUserVote(null)
          setIsVoting(false)

          // Clear vote timeout if it exists
          if (voteTimeout) {
            clearTimeout(voteTimeout)
            setVoteTimeout(null)
          }

          // Provide user-friendly error messages
          let userMessage = error.message || 'Unable to process your vote'

          // Add helpful context based on error type
          if (error.message?.includes('already voted')) {
            userMessage = 'You have already cast your vote in this session.'
          } else if (error.message?.includes('connection')) {
            userMessage =
              'Connection issue. Please check your internet and try again.'
          } else if (error.message?.includes('server')) {
            userMessage =
              'Server is temporarily unavailable. Please try again in a moment.'
          }

          // Update connection status to show error
          setConnectionStatus(prev => ({
            ...prev,
            error: userMessage,
          }))
        } catch (processingError) {
          logError(
            processingError instanceof Error
              ? processingError
              : createAppError('unknown', 'Error processing vote error')
          )
          setIsVoting(false)
          setConnectionStatus(prev => ({
            ...prev,
            error: 'An unexpected error occurred. Please refresh the page.',
          }))
        }
      }

      // Attach event listeners
      socket.on('connect', handleConnect)
      socket.on('disconnect', reason => {
        console.log('🔌 Socket disconnected:', reason)
        handleDisconnect()
      })
      socket.on('connect_error', handleConnectError)

      // Real-time event listeners with safe handling
      socketManager.safeOn('voteUpdate', handleVoteUpdate)
      socketManager.safeOn('currentState', handleCurrentState)
      socketManager.safeOn('voteConfirmed', handleVoteConfirmed)
      socketManager.safeOn('voteError', handleVoteError)

      // Cleanup function
      return () => {
        unsubscribe() // Unsubscribe from connection status changes
        socket.off('connect', handleConnect)
        socket.off('disconnect', handleDisconnect)
        socket.off('connect_error', handleConnectError)
        socket.off('voteUpdate', handleVoteUpdate)
        socket.off('currentState', handleCurrentState)
        socket.off('voteConfirmed', handleVoteConfirmed)
        socket.off('voteError', handleVoteError)
      }
    } catch (error) {
      setConnectionStatus({
        isConnected: false,
        isConnecting: false,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to initialize connection',
      })
    }
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      console.log('🧹 PizzaPollApp cleanup - component unmounting')
      // Clear vote timeout if it exists
      if (voteTimeout) {
        clearTimeout(voteTimeout)
      }
      // Don't disconnect socket on cleanup - let it persist for the session
      // socketManager.disconnect()
    }
  }, [voteTimeout]) // Include voteTimeout as dependency

  // Handle vote submission with enhanced error handling and retry logic
  const handleVote = useCallback(
    (option: 'yes' | 'no') => {
      // Prevent multiple votes or voting while already processing
      if (hasVoted || isVoting || !connectionStatus.isConnected) {
        logError(
          createAppError(
            'validation',
            `Vote blocked: hasVoted=${hasVoted}, isVoting=${isVoting}, connected=${connectionStatus.isConnected}`
          )
        )
        return
      }

      const socket = socketManager.getSocket()
      if (!socket) {
        logError(
          createAppError('network', 'Socket not available for vote submission')
        )
        setConnectionStatus(prev => ({
          ...prev,
          error: 'Connection not available. Please try again.',
        }))
        return
      }

      try {
        // Set loading state
        setIsVoting(true)

        // Clear any previous errors
        setConnectionStatus(prev => ({
          ...prev,
          error: null,
        }))

        // Validate vote option before sending
        if (option !== 'yes' && option !== 'no') {
          throw new Error('Invalid vote option')
        }

        // Send vote to server using safe emit
        console.log(
          '🗳️ Sending vote:',
          option,
          'Socket connected:',
          socketManager.isConnected()
        )
        const success = socketManager.safeEmit('vote', option)
        console.log('📤 Vote emit result:', success)

        if (!success) {
          setIsVoting(false)
          setConnectionStatus(prev => ({
            ...prev,
            error: 'Failed to send vote. Please check your connection.',
          }))
          return
        }

        // Set timeout for vote response with exponential backoff
        const timeout = setTimeout(() => {
          logError(createAppError('network', 'Vote submission timeout'))
          setIsVoting(false)
          setConnectionStatus(prev => ({
            ...prev,
            error: 'Vote is taking longer than expected. Please try again.',
          }))
          setVoteTimeout(null)
        }, 30000) // 30 second timeout for better UX

        setVoteTimeout(timeout)

        // Note: We don't update local state here - we wait for server confirmation
        // The server will send back voteConfirmed and voteUpdate events
      } catch (error) {
        logError(
          error instanceof Error
            ? error
            : createAppError('unknown', 'Vote submission error')
        )
        setIsVoting(false)

        let userMessage = 'Failed to send vote. Please try again.'
        if (error instanceof Error) {
          if (error.message.includes('Invalid vote option')) {
            userMessage = 'Invalid voting option selected.'
          } else if (error.message.includes('network')) {
            userMessage = 'Network error. Please check your connection.'
          }
        }

        setConnectionStatus(prev => ({
          ...prev,
          error: userMessage,
        }))
      }
    },
    [hasVoted, isVoting, connectionStatus.isConnected, voteTimeout]
  )

  // Debounced version to prevent rapid clicking
  const debouncedHandleVote = useCallback(debounce(handleVote, 500), [
    handleVote,
  ])

  return (
    <ErrorBoundary>
      <div className='min-h-screen bg-background'>
        <div className='container mx-auto px-4 py-8'>
          {/* Main content matching prototype */}
          <div className='max-w-4xl mx-auto'>
            {/* Header card */}
            <Card className='mb-8 p-8 text-center shadow-lg'>
              <h1 className='text-4xl font-bold text-gray-700 mb-6'>
                Should we order pizza?
              </h1>
              <div className='inline-block bg-gray-200 px-4 py-2 rounded text-gray-700 font-medium'>
                Total votes: {voteState.totalVotes}
              </div>
            </Card>

            {/* Voting cards */}
            <div className='grid md:grid-cols-2 gap-6'>
              <VotingCard
                key={`yes-${voteState.totalVotes}-${voteState.yesPercentage}`}
                option='yes'
                votes={voteState.yesVotes}
                totalVotes={voteState.totalVotes}
                percentage={voteState.yesPercentage}
                hasVoted={hasVoted}
                userVote={userVote}
                isVoting={isVoting}
                onVote={debouncedHandleVote}
              />
              <VotingCard
                key={`no-${voteState.totalVotes}-${voteState.noPercentage}`}
                option='no'
                votes={voteState.noVotes}
                totalVotes={voteState.totalVotes}
                percentage={voteState.noPercentage}
                hasVoted={hasVoted}
                userVote={userVote}
                isVoting={isVoting}
                onVote={debouncedHandleVote}
              />
            </div>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  )
}

export default PizzaPollAppContent

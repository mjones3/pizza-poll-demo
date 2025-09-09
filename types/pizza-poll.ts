// Core vote data structure for backend and frontend synchronization
export interface VoteState {
  yesVotes: number
  noVotes: number
  totalVotes: number
  yesPercentage: number
  noPercentage: number
}

// Frontend client state management
export interface ClientState {
  voteState: VoteState
  userVote: 'yes' | 'no' | null
  hasVoted: boolean
  isConnected: boolean
  isLoading: boolean
}

// Socket.io event interfaces for type-safe communication
export interface ClientToServerEvents {
  vote: (option: 'yes' | 'no') => void
  requestCurrentState: () => void
}

export interface ServerToClientEvents {
  voteUpdate: (data: VoteState) => void
  currentState: (data: VoteState) => void
  voteConfirmed: (userVote: 'yes' | 'no') => void
  voteError: (error: {
    message: string
    type?: string
    timestamp?: string
  }) => void
}

// Component prop interfaces
export interface VotingCardProps {
  option: 'yes' | 'no'
  votes: number
  totalVotes: number
  percentage: number
  hasVoted: boolean
  userVote: 'yes' | 'no' | null
  isVoting: boolean
  onVote: (option: 'yes' | 'no') => void
}

export interface TotalVotesDisplayProps {
  totalVotes: number
}

export interface VoteProgressProps {
  percentage: number
  option: 'yes' | 'no'
}

// Backend vote storage model
export interface VoteStore {
  votes: {
    yes: number
    no: number
  }
  userSessions: Set<string> // Track users who have voted
}

// Vote option type for type safety
export type VoteOption = 'yes' | 'no'

// Connection status for UI feedback
export interface ConnectionStatus {
  isConnected: boolean
  isConnecting: boolean
  error: string | null
}

// Error handling types
export interface AppError {
  type: 'network' | 'validation' | 'server' | 'unknown'
  message: string
  timestamp?: string
  recoverable?: boolean
}

export interface ErrorHandlingConfig {
  maxRetries: number
  retryDelay: number
  enableLogging: boolean
  fallbackValues?: any
}

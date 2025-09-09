import { io, Socket } from 'socket.io-client'
import {
  ClientToServerEvents,
  ServerToClientEvents,
  ConnectionStatus,
  VoteState,
} from '@/types/pizza-poll'
import {
  validateVoteState,
  validateVoteOption,
  createAppError,
  logError,
  withRetry,
  debounce,
} from './error-handling'

// Enhanced data validation using error handling utilities
const sanitizeVoteState = (data: any): VoteState | null => {
  return validateVoteState(data)
}

// Socket.io client configuration with enhanced connection management
class SocketManager {
  private socket: Socket<ServerToClientEvents, ClientToServerEvents> | null =
    null
  private reconnectAttempts = 0
  private maxReconnectAttempts = 5
  private reconnectDelay = 1000
  private connectionStatusCallbacks: ((status: ConnectionStatus) => void)[] = []
  private isReconnecting = false
  private isOnline = true
  private onlineEventListener: (() => void) | null = null
  private offlineEventListener: (() => void) | null = null
  private isVoting = false

  connect(): Socket<ServerToClientEvents, ClientToServerEvents> {
    if (this.socket?.connected) {
      return this.socket
    }

    // Check if browser is online
    this.isOnline = navigator.onLine

    // Set up online/offline event listeners
    this.setupOnlineOfflineHandlers()

    // Don't attempt connection if offline
    if (!this.isOnline) {
      this.notifyConnectionStatus({
        isConnected: false,
        isConnecting: false,
        error: 'No internet connection. Please check your network.',
      })
      return this.socket!
    }

    // Notify connecting status
    this.notifyConnectionStatus({
      isConnected: false,
      isConnecting: true,
      error: null,
    })

    // Initialize socket connection with enhanced configuration
    const socketUrl =
      process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001'
    console.log('🔌 Connecting to socket server:', socketUrl)

    this.socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      timeout: 10000,
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: this.reconnectDelay,
      reconnectionDelayMax: 5000,
      // Enhanced connection options
      forceNew: false,
      autoConnect: true,
      randomizationFactor: 0.5,
    })

    this.setupEventHandlers()
    return this.socket
  }

  private setupEventHandlers(): void {
    if (!this.socket) return

    // Connection success
    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket?.id)
      this.reconnectAttempts = 0
      this.isReconnecting = false

      this.notifyConnectionStatus({
        isConnected: true,
        isConnecting: false,
        error: null,
      })
    })

    // Connection lost
    this.socket.on('disconnect', reason => {
      console.log('Socket disconnected:', reason)

      // Determine if this is a planned disconnect or error
      const isPlannedDisconnect = reason === 'io client disconnect'

      this.notifyConnectionStatus({
        isConnected: false,
        isConnecting: !isPlannedDisconnect,
        error: isPlannedDisconnect ? null : `Disconnected: ${reason}`,
      })
    })

    // Connection error with enhanced error handling
    this.socket.on('connect_error', error => {
      logError(
        createAppError('network', error.message || 'Connection failed'),
        'Socket connection error'
      )
      this.reconnectAttempts++

      const errorMessage = error.message || 'Connection failed'
      const hasReachedMaxAttempts =
        this.reconnectAttempts >= this.maxReconnectAttempts

      // Determine error type and provide appropriate user message
      let userFriendlyMessage = errorMessage
      if (errorMessage.includes('timeout')) {
        userFriendlyMessage =
          'Connection timeout. Please check your internet connection.'
      } else if (errorMessage.includes('refused')) {
        userFriendlyMessage = 'Server is unavailable. Please try again later.'
      } else if (errorMessage.includes('network')) {
        userFriendlyMessage = 'Network error. Please check your connection.'
      }

      this.notifyConnectionStatus({
        isConnected: false,
        isConnecting: !hasReachedMaxAttempts,
        error: hasReachedMaxAttempts
          ? `Connection failed after ${this.maxReconnectAttempts} attempts. ${userFriendlyMessage}`
          : `${userFriendlyMessage} (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`,
      })
    })

    // Reconnection attempt
    this.socket.io.on('reconnect_attempt', (attemptNumber: number) => {
      console.log('Attempting to reconnect...', attemptNumber)
      this.isReconnecting = true

      this.notifyConnectionStatus({
        isConnected: false,
        isConnecting: true,
        error: `Reconnecting... (attempt ${attemptNumber}/${this.maxReconnectAttempts})`,
      })
    })

    // Successful reconnection
    this.socket.io.on('reconnect', (attemptNumber: number) => {
      console.log('Socket reconnected after', attemptNumber, 'attempts')
      this.reconnectAttempts = 0
      this.isReconnecting = false

      this.notifyConnectionStatus({
        isConnected: true,
        isConnecting: false,
        error: null,
      })
    })

    // Reconnection error
    this.socket.io.on('reconnect_error', (error: Error) => {
      console.error('Socket reconnection error:', error)

      this.notifyConnectionStatus({
        isConnected: false,
        isConnecting: true,
        error: `Reconnection error: ${error.message}`,
      })
    })

    // Reconnection failed
    this.socket.io.on('reconnect_failed', () => {
      console.error('Socket reconnection failed after max attempts')
      this.isReconnecting = false

      this.notifyConnectionStatus({
        isConnected: false,
        isConnecting: false,
        error: `Failed to reconnect after ${this.maxReconnectAttempts} attempts`,
      })
    })
  }

  // Connection status management
  onConnectionStatusChange(
    callback: (status: ConnectionStatus) => void
  ): () => void {
    this.connectionStatusCallbacks.push(callback)

    // Return unsubscribe function
    return () => {
      const index = this.connectionStatusCallbacks.indexOf(callback)
      if (index > -1) {
        this.connectionStatusCallbacks.splice(index, 1)
      }
    }
  }

  private notifyConnectionStatus(status: ConnectionStatus): void {
    this.connectionStatusCallbacks.forEach(callback => {
      try {
        callback(status)
      } catch (error) {
        console.error('Error in connection status callback:', error)
      }
    })
  }

  // Set up online/offline event handlers
  private setupOnlineOfflineHandlers(): void {
    // Clean up existing listeners
    if (this.onlineEventListener) {
      window.removeEventListener('online', this.onlineEventListener)
    }
    if (this.offlineEventListener) {
      window.removeEventListener('offline', this.offlineEventListener)
    }

    // Online event handler
    this.onlineEventListener = () => {
      console.log('Browser came online')
      this.isOnline = true

      // Attempt to reconnect when coming back online
      if (!this.socket?.connected) {
        this.notifyConnectionStatus({
          isConnected: false,
          isConnecting: true,
          error: 'Connection restored. Reconnecting...',
        })

        // Delay reconnection slightly to ensure network is stable
        setTimeout(() => {
          if (this.socket) {
            this.socket.connect()
          } else {
            this.connect()
          }
        }, 1000)
      }
    }

    // Offline event handler
    this.offlineEventListener = () => {
      console.log('Browser went offline')
      this.isOnline = false

      this.notifyConnectionStatus({
        isConnected: false,
        isConnecting: false,
        error: 'No internet connection. Please check your network.',
      })
    }

    // Add event listeners
    window.addEventListener('online', this.onlineEventListener)
    window.addEventListener('offline', this.offlineEventListener)
  }

  // Manual reconnection method
  reconnect(): void {
    // Check if online first
    if (!navigator.onLine) {
      this.notifyConnectionStatus({
        isConnected: false,
        isConnecting: false,
        error: 'No internet connection. Please check your network.',
      })
      return
    }

    if (this.socket) {
      console.log('Manual reconnection triggered')
      this.socket.disconnect()
      this.socket.connect()
    } else {
      this.connect()
    }
  }

  disconnect(): void {
    console.log('🔌 SocketManager disconnect called, isVoting:', this.isVoting)

    // Don't disconnect if we're in the middle of voting
    if (this.isVoting) {
      console.log('🗳️ Preventing disconnect during active vote')
      return
    }

    // Clean up online/offline event listeners
    if (this.onlineEventListener) {
      window.removeEventListener('online', this.onlineEventListener)
      this.onlineEventListener = null
    }
    if (this.offlineEventListener) {
      window.removeEventListener('offline', this.offlineEventListener)
      this.offlineEventListener = null
    }

    if (this.socket) {
      console.log('🔌 Disconnecting socket:', this.socket.id)
      this.socket.disconnect()
      this.socket = null
      this.reconnectAttempts = 0
      this.isReconnecting = false

      this.notifyConnectionStatus({
        isConnected: false,
        isConnecting: false,
        error: null,
      })
    }
  }

  getSocket(): Socket<ServerToClientEvents, ClientToServerEvents> | null {
    return this.socket
  }

  isConnected(): boolean {
    return this.socket?.connected || false
  }

  getConnectionStatus(): ConnectionStatus {
    return {
      isConnected: this.isConnected(),
      isConnecting:
        this.isReconnecting || (!this.isConnected() && this.socket !== null),
      error: null, // Current error state is managed by callbacks
    }
  }

  // Safe event emission with error handling
  safeEmit(event: keyof ClientToServerEvents, ...args: any[]): boolean {
    try {
      if (!this.socket || !this.socket.connected) {
        console.warn(`Cannot emit ${event}: socket not connected`)
        this.notifyConnectionStatus({
          isConnected: false,
          isConnecting: false,
          error: 'Connection lost. Please try again.',
        })
        return false
      }

      // Validate vote option if it's a vote event
      if (event === 'vote' && args.length > 0) {
        if (!validateVoteOption(args[0])) {
          return false
        }
        // Set voting flag to prevent disconnection during vote
        this.isVoting = true
        console.log('🗳️ Setting voting flag to prevent disconnection')
      }

      console.log(`📤 Emitting ${event} with args:`, args)
      this.socket.emit(event as any, ...args)
      console.log(`✅ Successfully emitted ${event}`)
      return true
    } catch (error) {
      console.error(`Error emitting ${event}:`, error)
      this.notifyConnectionStatus({
        isConnected: false,
        isConnecting: false,
        error: error instanceof Error ? error.message : 'Communication error',
      })
      return false
    }
  }

  // Safe event listener setup with error handling
  safeOn<T extends keyof ServerToClientEvents>(
    event: T,
    handler: (...args: Parameters<ServerToClientEvents[T]>) => void
  ): void {
    if (!this.socket) return

    const safeHandler = (...args: any[]) => {
      try {
        console.log(`🎧 Socket received event: ${event}`, args[0])

        // Validate data for specific events
        if (event === 'voteUpdate' || event === 'currentState') {
          const sanitizedData = sanitizeVoteState(args[0])
          if (!sanitizedData) {
            console.error(`Invalid data received for ${event}:`, args[0])
            return
          }
          console.log(`✅ Calling handler for ${event} with:`, sanitizedData)
          ;(handler as any)(sanitizedData)

          // Clear voting flag when we receive vote update
          if (event === 'voteUpdate') {
            this.isVoting = false
            console.log('🗳️ Clearing voting flag after vote update received')
          }
        } else if (event === 'voteConfirmed') {
          if (!validateVoteOption(args[0])) {
            return
          }
          // Clear voting flag when vote is confirmed
          this.isVoting = false
          console.log('🗳️ Clearing voting flag after vote confirmed')
          ;(handler as any)(...args)
        } else if (event === 'voteError') {
          // Clear voting flag on error
          this.isVoting = false
          console.log('🗳️ Clearing voting flag after vote error')
          ;(handler as any)(...args)
        } else {
          ;(handler as any)(...args)
        }
      } catch (error) {
        console.error(`Error handling ${event}:`, error)
        // Don't crash the app, just log the error
      }
    }

    console.log(`🎧 Registering listener for: ${event}`)
    this.socket.on(event as any, safeHandler)
  }
}

// Export singleton instance
export const socketManager = new SocketManager()
export const socket = socketManager

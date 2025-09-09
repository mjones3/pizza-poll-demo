const express = require('express')
const { createServer } = require('http')
const { Server } = require('socket.io')

const app = express()
const server = createServer(app)
const io = new Server(server, {
  cors: {
    origin:
      process.env.NODE_ENV === 'production' ? false : ['http://localhost:3000'],
    methods: ['GET', 'POST'],
  },
})

const PORT = process.env.PORT || 3001

// In-memory vote storage
const voteStore = {
  votes: {
    yes: 0,
    no: 0,
  },
  userSessions: new Set(), // Track users who have voted
}

// Vote management functions
function getVoteState() {
  const totalVotes = voteStore.votes.yes + voteStore.votes.no
  let yesPercentage =
    totalVotes > 0 ? Math.round((voteStore.votes.yes / totalVotes) * 100) : 0
  let noPercentage =
    totalVotes > 0 ? Math.round((voteStore.votes.no / totalVotes) * 100) : 0

  // Ensure percentages add up to 100% when there are votes
  if (totalVotes > 0 && yesPercentage + noPercentage !== 100) {
    // Adjust the larger percentage to ensure they sum to 100
    if (voteStore.votes.yes >= voteStore.votes.no) {
      yesPercentage = 100 - noPercentage
    } else {
      noPercentage = 100 - yesPercentage
    }
  }

  return {
    yesVotes: voteStore.votes.yes,
    noVotes: voteStore.votes.no,
    totalVotes,
    yesPercentage,
    noPercentage,
  }
}

function validateVote(option) {
  const isValid = option === 'yes' || option === 'no'
  if (!isValid) {
    console.warn(`Invalid vote option received: ${option}`)
  }
  return isValid
}

function sanitizeVoteOption(option) {
  if (typeof option !== 'string') {
    throw new Error('Vote option must be a string')
  }

  const trimmed = option.trim().toLowerCase()
  if (trimmed !== 'yes' && trimmed !== 'no') {
    throw new Error('Vote option must be "yes" or "no"')
  }

  return trimmed
}

function hasUserVoted(sessionId) {
  return voteStore.userSessions.has(sessionId)
}

function addVote(option, sessionId) {
  // Sanitize and validate input
  const sanitizedOption = sanitizeVoteOption(option)

  if (!validateVote(sanitizedOption)) {
    throw new Error('Invalid vote option. Must be "yes" or "no"')
  }

  if (!sessionId || typeof sessionId !== 'string') {
    throw new Error('Invalid session ID')
  }

  if (hasUserVoted(sessionId)) {
    throw new Error('User has already voted')
  }

  // Safely increment vote count
  try {
    voteStore.votes[sanitizedOption]++
    voteStore.userSessions.add(sessionId)

    const newState = getVoteState()

    // Validate the resulting state
    if (
      newState.totalVotes < 0 ||
      newState.yesVotes < 0 ||
      newState.noVotes < 0
    ) {
      throw new Error('Vote state became invalid after update')
    }

    return newState
  } catch (error) {
    // Rollback on error
    if (voteStore.votes[sanitizedOption] > 0) {
      voteStore.votes[sanitizedOption]--
    }
    voteStore.userSessions.delete(sessionId)
    throw error
  }
}

// Middleware
app.use(express.json())

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Get current vote state endpoint (for debugging)
app.get('/votes', (req, res) => {
  res.json(getVoteState())
})

// Socket.io connection handling
io.on('connection', socket => {
  console.log(`Client connected: ${socket.id}`)

  // Send current state to newly connected client
  socket.emit('currentState', getVoteState())

  // Handle vote events from clients with comprehensive error handling
  socket.on('vote', option => {
    const startTime = Date.now()

    try {
      console.log(`Vote received from ${socket.id}: ${option}`)

      // Validate client connection
      if (!socket.connected) {
        throw new Error('Client is not connected')
      }

      // Rate limiting check (prevent spam voting)
      const now = Date.now()
      if (!socket.lastVoteAttempt) {
        socket.lastVoteAttempt = now
      } else if (now - socket.lastVoteAttempt < 1000) {
        throw new Error('Too many vote attempts. Please wait a moment.')
      }
      socket.lastVoteAttempt = now

      // Add the vote using socket.id as session identifier
      const updatedState = addVote(option, socket.id)

      // Validate the updated state before sending
      if (!updatedState || typeof updatedState !== 'object') {
        throw new Error('Invalid vote state generated')
      }

      // Send confirmation to the voting client
      socket.emit('voteConfirmed', option)

      // Broadcast updated vote state to all connected clients
      io.emit('voteUpdate', updatedState)

      const processingTime = Date.now() - startTime
      console.log(
        `Vote processed successfully in ${processingTime}ms. New state:`,
        updatedState
      )
    } catch (error) {
      const processingTime = Date.now() - startTime
      console.error(
        `Vote error for ${socket.id} after ${processingTime}ms:`,
        error.message
      )

      // Determine error type and provide appropriate message
      let userMessage = error.message
      if (error.message.includes('already voted')) {
        userMessage = 'You have already cast your vote.'
      } else if (error.message.includes('Invalid vote option')) {
        userMessage = 'Please select a valid voting option.'
      } else if (error.message.includes('Too many')) {
        userMessage = 'Please wait a moment before voting again.'
      } else if (error.message.includes('not connected')) {
        userMessage = 'Connection lost. Please refresh and try again.'
      } else {
        userMessage = 'Unable to process your vote. Please try again.'
      }

      // Send error back to client with user-friendly message
      socket.emit('voteError', {
        message: userMessage,
        type: 'vote_error',
        timestamp: new Date().toISOString(),
      })
    }
  })

  // Handle requests for current state (for reconnections)
  socket.on('requestCurrentState', () => {
    console.log(`Current state requested by ${socket.id}`)
    socket.emit('currentState', getVoteState())
  })

  // Handle client disconnection
  socket.on('disconnect', reason => {
    console.log(`Client disconnected: ${socket.id}, reason: ${reason}`)
    // Note: We don't remove votes on disconnect to maintain vote integrity
    // Users can only vote once per session, but votes persist
  })

  // Error handling for socket connections
  socket.on('error', error => {
    console.error(`Socket error for ${socket.id}:`, error)
  })

  // Connection error handling
  socket.on('connect_error', error => {
    console.error(`Connection error for ${socket.id}:`, error)
  })
})

// Global error handling
server.on('error', error => {
  console.error('Server error:', error)
})

// Graceful shutdown handling
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully')
  server.close(() => {
    console.log('Server closed')
    process.exit(0)
  })
})

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully')
  server.close(() => {
    console.log('Server closed')
    process.exit(0)
  })
})

server.listen(PORT, () => {
  console.log(`Socket.io server running on port ${PORT}`)
})

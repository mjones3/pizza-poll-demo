# Design Document

## Overview

The pizza polling application is a real-time voting system built with React/Next.js frontend using shadcn/ui components and a Node.js backend with Socket.io for real-time communication. The application allows users to vote once per session on whether to order pizza, with live updates of vote counts and percentages across all connected clients.

## Architecture

### System Architecture

```
┌─────────────────┐    WebSocket    ┌─────────────────┐    ┌─────────────────┐
│   React Client  │ ◄──────────────► │   Node.js API   │ ◄──► │   Vote Storage  │
│   (shadcn/ui)   │                  │   (Socket.io)   │      │  (In-memory)    │
└─────────────────┘                  └─────────────────┘      └─────────────────┘
```

### Technology Stack

- **Frontend**: Next.js 14 with TypeScript
- **UI Library**: shadcn/ui components
- **Styling**: Tailwind CSS
- **Real-time**: Socket.io client
- **Backend**: Node.js with Express
- **Real-time Server**: Socket.io
- **Data Storage**: In-memory store (can be upgraded to Redis/Database)
- **Package Manager**: bun (as per project requirements)

## Components and Interfaces

### Frontend Components

#### 1. PizzaPollApp (Main Container)
- Manages overall application state
- Handles Socket.io connection
- Coordinates between child components

#### 2. VotingCard Component
```typescript
interface VotingCardProps {
  option: 'yes' | 'no';
  votes: number;
  totalVotes: number;
  hasVoted: boolean;
  userVote: 'yes' | 'no' | null;
  onVote: (option: 'yes' | 'no') => void;
}
```

#### 3. TotalVotesDisplay Component
```typescript
interface TotalVotesDisplayProps {
  totalVotes: number;
}
```

#### 4. VoteProgress Component
```typescript
interface VoteProgressProps {
  percentage: number;
  option: 'yes' | 'no';
}
```

### Backend Interfaces

#### Socket Events
```typescript
// Client to Server
interface ClientToServerEvents {
  vote: (option: 'yes' | 'no') => void;
  requestCurrentState: () => void;
}

// Server to Client
interface ServerToClientEvents {
  voteUpdate: (data: VoteState) => void;
  currentState: (data: VoteState) => void;
  voteConfirmed: (userVote: 'yes' | 'no') => void;
}
```

#### Vote State Interface
```typescript
interface VoteState {
  yesVotes: number;
  noVotes: number;
  totalVotes: number;
  yesPercentage: number;
  noPercentage: number;
}
```

## Data Models

### Vote Storage Model
```typescript
interface VoteStore {
  votes: {
    yes: number;
    no: number;
  };
  userSessions: Set<string>; // Track users who have voted
}
```

### Client State Model
```typescript
interface ClientState {
  voteState: VoteState;
  userVote: 'yes' | 'no' | null;
  hasVoted: boolean;
  isConnected: boolean;
  isLoading: boolean;
}
```

## Error Handling

### Frontend Error Handling

1. **Connection Errors**
   - Display connection status indicator
   - Implement automatic reconnection logic
   - Show user-friendly error messages

2. **Vote Submission Errors**
   - Prevent double-voting through UI state
   - Handle network failures gracefully
   - Provide retry mechanisms

3. **State Synchronization Errors**
   - Implement state reconciliation on reconnect
   - Handle stale data scenarios

### Backend Error Handling

1. **Socket Connection Management**
   - Handle client disconnections gracefully
   - Clean up resources on disconnect
   - Implement connection rate limiting

2. **Vote Validation**
   - Validate vote options ('yes' or 'no' only)
   - Prevent duplicate votes from same session
   - Handle malformed requests

## Testing Strategy

### Frontend Testing

1. **Unit Tests**
   - Component rendering with different props
   - Vote calculation logic
   - State management functions
   - Socket event handlers

2. **Integration Tests**
   - Socket.io connection and event handling
   - Component interaction flows
   - Real-time update scenarios

3. **E2E Tests**
   - Complete voting flow
   - Multi-user voting scenarios
   - Real-time synchronization

### Backend Testing

1. **Unit Tests**
   - Vote storage operations
   - Percentage calculations
   - Session management

2. **Integration Tests**
   - Socket.io event handling
   - Client connection management
   - Vote state broadcasting

3. **Load Testing**
   - Multiple concurrent connections
   - High-frequency voting scenarios
   - Memory usage under load

### Test Data Scenarios

1. **Zero Votes State**: Both progress bars at 0%
2. **Single Vote**: 100% for chosen option
3. **Equal Votes**: 50/50 split
4. **Unequal Distribution**: Various percentage splits
5. **High Volume**: Stress testing with many votes

## Implementation Approach

### Phase 1: Basic Structure
- Set up Next.js project with shadcn/ui
- Create basic component structure
- Implement static UI layout

### Phase 2: Local State Management
- Add voting functionality without real-time
- Implement progress bar calculations
- Handle vote state changes

### Phase 3: Real-time Integration
- Set up Socket.io server
- Connect frontend to backend
- Implement real-time vote updates

### Phase 4: Polish and Testing
- Add error handling and loading states
- Implement comprehensive testing
- Optimize performance and user experience
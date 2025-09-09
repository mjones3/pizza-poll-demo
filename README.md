# Pizza Polling Application

An experiment in contract-first application development using AI-assisted coding.

## Project Overview

This project demonstrates how a complete real-time web application can be built from a single prompt and UI prototype. A UI was designed in Figma, and the entire application was developed using Kiro AI with minimal human intervention.

![Alt text](images/pizza-poll.png 'Prototype given to Kiro')

## The Original Prompt

The following single prompt was given to build the entire application:

> "Create a pizza polling application using shadcn/ui components. See the attached image for the ui layout. When a user loads the application in his browser, he has the option to vote yes or no to order pizza. The number in the "Total votes" field is the total number of votes that have been cast by all users. This number updates live as votes are cast by other users that are also using the application. When a user votes "Yes" the vote is submitted and the vote button is disabled and the text is changed to "Voted". The vote button for "No" is disabled as well but the text remains the same. The progress bar on both the yes and no cards is a representation of the percentage of votes "yes" and "no" of the total votes respectively. These progress bars update live as votes are cast by the current user or any other user casting votes."

## What Kiro Built

From this single prompt and UI prototype, Kiro AI automatically generated a complete full-stack application with the following technical architecture:

### Frontend (Next.js 15 + React)

- **Framework**: Next.js 15 with App Router
- **UI Components**: shadcn/ui component library (Card, Button, Progress, Badge)
- **Styling**: Tailwind CSS with custom design system
- **Real-time Communication**: Socket.io client with comprehensive error handling
- **State Management**: React hooks with optimistic updates
- **Type Safety**: Full TypeScript implementation with custom interfaces

### Backend (Node.js + Express)

- **Server**: Express.js with HTTP and WebSocket support
- **Real-time Engine**: Socket.io server for live vote broadcasting
- **Data Storage**: In-memory vote store with session tracking
- **Vote Processing**: Atomic vote operations with rollback capabilities
- **Rate Limiting**: Built-in spam protection and validation

### Key Technical Features

1. **Real-time Synchronization**: Live vote updates across all connected clients
2. **Session Management**: One vote per user session with persistent tracking
3. **Error Handling**: Comprehensive error boundaries and graceful degradation
4. **Hydration Safety**: Client-side rendering to prevent SSR mismatches
5. **Connection Resilience**: Automatic reconnection and offline detection
6. **Input Validation**: Server-side vote sanitization and validation
7. **Performance Optimization**: Debounced interactions and efficient re-rendering

### Architecture Highlights

- **Separation of Concerns**: Clean separation between UI, business logic, and data layers
- **Component Composition**: Reusable, testable React components
- **Event-Driven Design**: Socket.io events for decoupled real-time communication
- **Defensive Programming**: Extensive error handling and edge case management
- **Responsive Design**: Mobile-first approach with adaptive layouts

## Development Efficiency

**Total Kiro Credits Used**: 42 spec credits, 36 vibe credits

This represents the computational cost to transform a single prompt and UI mockup into a production-ready application with:

- Complete frontend and backend implementation
- Real-time functionality
- Error handling and edge cases
- Type safety and validation
- Responsive design
- Production deployment readiness

## Technology Stack

- **Frontend**: Next.js 15, React 18, TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Node.js, Express.js, Socket.io
- **Package Manager**: Bun (for optimal performance)
- **Development**: Hot reload, TypeScript compilation, ESLint

## Getting Started

### Prerequisites

- Node.js 18+ or Bun
- Modern web browser with WebSocket support

### Installation

1. Clone the repository
2. Install dependencies:

   ```bash
   bun install
   ```

3. Start the backend server:

   ```bash
   bun run server
   ```

4. Start the frontend development server:

   ```bash
   bun dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

The application will automatically connect to the WebSocket server and enable real-time voting.

## Project Structure

```
├── app/                    # Next.js App Router
├── components/
│   ├── ui/                # shadcn/ui components
│   └── pizza-poll/        # Application components
├── lib/                   # Utilities and configurations
├── server/                # Backend Express + Socket.io server
├── types/                 # TypeScript type definitions
└── .kiro/                 # Kiro AI project specifications
```

## Key Learnings

This project demonstrates:

1. **AI-Driven Development**: How modern AI can translate high-level requirements into working code
2. **Contract-First Design**: Starting with UI/UX specifications leads to better user experiences
3. **Full-Stack Coherence**: AI can maintain consistency across frontend and backend implementations
4. **Production Quality**: AI-generated code can include enterprise-grade error handling and optimization

## Future Enhancements

Potential improvements that could be added:

- User authentication and persistent voting history
- Vote analytics and reporting dashboard
- Multiple poll topics and categories
- Mobile app using React Native
- Database persistence (PostgreSQL/MongoDB)
- Deployment automation and scaling

---

_This project showcases the power of AI-assisted development in rapidly prototyping and building production-ready applications from minimal specifications._

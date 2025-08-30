# Overview

CodeArena is a real-time competitive programming platform that hosts LeetCode-style coding contests. It provides live coding challenges where participants compete against each other in real-time, with instant feedback from Judge0, live leaderboards, and comprehensive problem management. The platform is designed for developers to test their skills, climb rankings, and participate in timed programming contests.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

The frontend is built with React 18 and TypeScript, utilizing a modern component-based architecture:

- **Framework**: React with TypeScript for type safety and developer experience
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state management and caching
- **UI Framework**: shadcn/ui components built on Radix UI primitives for accessibility
- **Styling**: Tailwind CSS with CSS variables for theming and responsive design
- **Build Tool**: Vite for fast development and optimized production builds

The application follows a page-based routing structure with protected routes that require authentication. Key features include real-time code editing, live contest timers, and dynamic leaderboards.

## Backend Architecture

The backend uses Express.js with TypeScript in an ESM configuration:

- **Framework**: Express.js for RESTful API endpoints
- **Language**: TypeScript with ES modules for modern JavaScript features
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Real-time Communication**: WebSocket server for live contest updates
- **Code Execution**: Judge0 integration for running and evaluating code submissions
- **Session Management**: Express sessions with PostgreSQL storage

The API is structured around REST endpoints for CRUD operations with WebSocket connections for real-time features like live leaderboards and contest timers.

## Data Storage

The system uses PostgreSQL as the primary database with Drizzle ORM for schema management:

- **Database**: PostgreSQL for relational data storage
- **ORM**: Drizzle ORM with migrations for schema versioning
- **Session Storage**: PostgreSQL-backed session store for user authentication
- **Schema**: Strongly typed schema definitions shared between client and server

Key entities include users, contests, problems, test cases, submissions, and contest participants with proper relationships and constraints.

## Authentication & Authorization

Authentication is handled through Replit's OpenID Connect (OIDC) integration:

- **Provider**: Replit OIDC for seamless authentication in the Replit environment
- **Strategy**: Passport.js with OpenID Connect strategy
- **Session Management**: Secure HTTP-only cookies with PostgreSQL session storage
- **Authorization**: Role-based access with protected routes and middleware

The system automatically handles user creation and profile management through the OIDC flow.

# External Dependencies

## Core Services

- **Neon Database**: PostgreSQL hosting service for data persistence
- **Judge0**: External code execution service for running and evaluating submissions
- **Replit OIDC**: Authentication provider for user management

## Development & Build Tools

- **Vite**: Frontend build tool with HMR and optimization
- **Drizzle Kit**: Database migration and schema management tool
- **ESBuild**: Fast JavaScript bundling for production builds

## UI & Styling

- **Radix UI**: Accessible component primitives for form controls and interactions
- **Tailwind CSS**: Utility-first CSS framework for styling
- **Lucide React**: Icon library for consistent iconography

## Runtime Libraries

- **WebSocket (ws)**: Real-time bidirectional communication
- **React Hook Form**: Form state management with validation
- **Zod**: Runtime type validation for forms and API data
- **Date-fns**: Date manipulation and formatting utilities

The architecture prioritizes real-time functionality, type safety, and scalability while maintaining a clean separation between client and server concerns.
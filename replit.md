# FeedLoop - AI-Powered Feedback Platform

## Overview

FeedLoop is a comprehensive feedback management platform that revolutionizes how businesses collect, analyze, and respond to user feedback. The platform uses AI-powered psychological validation to make users feel genuinely heard while providing product teams with actionable business intelligence through a flexible credit-based system.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

The application uses a **React-based single-page application (SPA)** built with:

- **Vite** as the build tool and development server for fast hot-reloading and optimized production builds
- **TypeScript** for type safety across the entire codebase
- **Tailwind CSS** with shadcn/ui component library for consistent, accessible UI components
- **React Router (wouter)** for client-side routing with a lightweight footprint
- **TanStack Query** for server state management, caching, and synchronization
- **Zustand** for local state management with persistence capabilities

The frontend follows a component-based architecture with:
- Reusable UI components in `/components/ui/`
- Feature-specific components in `/components/dashboard/`
- Layout components for consistent structure
- Custom hooks for shared logic
- Store-based state management for auth and credits

### Backend Architecture

The backend implements a **RESTful API** using:

- **Express.js** with TypeScript for the web server framework
- **Node.js** runtime with ES modules for modern JavaScript features
- **JWT-based authentication** with bcrypt for password hashing
- **Middleware-based request processing** for logging, authentication, and error handling
- **Service layer pattern** separating business logic from route handlers

API design follows REST conventions with:
- `/api/auth/*` for authentication endpoints
- `/api/workspaces/*` for workspace management
- `/api/feedback/*` for feedback operations
- Consistent error handling and response formats

### Data Storage Solutions

The application uses **PostgreSQL** as the primary database with:

- **Drizzle ORM** for type-safe database operations and schema management
- **Neon Database** as the managed PostgreSQL provider
- **Schema-first approach** with shared types between frontend and backend
- **Migration support** through Drizzle Kit for database versioning

Database schema includes:
- User management with authentication
- Multi-tenant workspace architecture
- Feedback boards and feedback items
- AI analysis results and credit transactions
- User impact tracking

### Authentication and Authorization

Security is implemented through:

- **JWT tokens** for stateless authentication
- **Role-based access control** for workspace permissions
- **Bcrypt password hashing** for secure credential storage
- **Workspace-level isolation** ensuring data security between tenants
- **Token-based API authentication** with Bearer token format

### AI Integration Architecture

The platform integrates AI services through:

- **OpenAI API** as the primary AI provider using GPT-5
- **Provider-agnostic design** allowing for future integration of Claude, Gemini, etc.
- **Credit-based consumption model** for flexible AI usage pricing
- **Multiple AI intelligence levels** (Smart Acknowledgment, Context Analysis, Deep Intelligence)
- **Async processing** for AI operations to maintain responsive UI

AI features include:
- Smart acknowledgment generation for user responses
- Pattern detection across feedback submissions
- Context analysis for business impact assessment
- Deep intelligence for revenue impact and ROI analysis

## External Dependencies

### Core Infrastructure

- **Neon Database**: Managed PostgreSQL hosting with serverless scaling
- **OpenAI API**: GPT-5 model for AI-powered feedback analysis and response generation

### Payment Processing

- **Stripe**: Payment processing for credit purchases and subscription management
- **@stripe/stripe-js** and **@stripe/react-stripe-js**: Frontend Stripe integration

### Frontend Libraries

- **@radix-ui/***: Headless UI components for accessibility and functionality
- **@tanstack/react-query**: Server state management and caching
- **wouter**: Lightweight React router
- **zustand**: State management with persistence

### Development and Build Tools

- **Vite**: Build tool and development server
- **TypeScript**: Type checking and enhanced developer experience
- **Tailwind CSS**: Utility-first CSS framework
- **Drizzle Kit**: Database migration and schema management
- **ESBuild**: Fast JavaScript bundler for production builds

### Monitoring and Development

- **@replit/vite-plugin-runtime-error-modal**: Development error overlay
- **@replit/vite-plugin-cartographer**: Development tooling for Replit environment

The architecture prioritizes scalability, type safety, and developer experience while maintaining a clear separation of concerns between frontend, backend, and external services.
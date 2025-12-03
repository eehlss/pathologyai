# PathologyAI - Digital Pathology Platform

## Overview

PathologyAI is a state-of-the-art digital pathology platform focused on hematological analysis. The application provides comprehensive slide management, AI-powered analysis, visual question answering (VQA), and automation capabilities for blood films and other pathological specimens. It combines whole slide imaging support with multimodal AI to assist pathologists in diagnostic workflows.

The platform is designed for medical professionals to manage patient cases, upload and analyze pathology slides, interact with AI models through chat and VQA interfaces, and automate repetitive analysis tasks. The system emphasizes clinical precision, professional medical-grade aesthetics, and efficient diagnostic workflows.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript, using Vite as the build tool and bundler.

**UI Component System**: Shadcn/ui (New York variant) built on Radix UI primitives. This provides accessible, customizable components following healthcare design principles with clinical precision and professional restraint.

**Styling Approach**: Tailwind CSS with custom design tokens for medical-grade aesthetics. The design system uses:
- Inter font for clinical clarity and screen readability
- JetBrains Mono for technical data and measurements
- Consistent spacing primitives (2, 4, 6, 8, 12, 16) for precision
- Custom color system with light/dark mode support
- CSS variables for theming and component customization

**State Management**: TanStack Query (React Query) for server state management with aggressive caching strategies (staleTime: Infinity) to minimize redundant API calls. Local state managed through React hooks.

**Routing**: Wouter for lightweight, declarative routing without the overhead of React Router.

**Layout Structure**: 
- Fixed left sidebar (280px/16rem) for primary navigation
- Top header bar (h-16) with theme toggle and sidebar trigger
- Full viewport utilization with overflow handling for content areas
- Responsive design with mobile breakpoint at 768px

**Key Pages**:
- Dashboard: Overview statistics and recent activity
- Cases: Patient case management with CRUD operations
- Case Detail: Individual case view with associated slides and analyses
- Upload: Multi-file slide upload with metadata configuration
- Viewer: Full-screen slide viewer with annotation tools and image manipulation
- Chat: AI-powered conversational interface for pathology questions
- VQA: Visual Question Answering for targeted slide analysis
- Models: AI model registry and management
- Automation: Batch processing and workflow automation
- Settings: User preferences and application configuration

### Backend Architecture

**Server Framework**: Express.js running on Node.js with TypeScript.

**Architecture Pattern**: RESTful API with dedicated route handlers organized by resource type (cases, slides, analyses, annotations, chat messages, models, automation jobs).

**Build Process**: ESBuild for server-side bundling with selective dependency inclusion (allowlist) to optimize cold start times by reducing file system calls. Vite handles client-side bundling.

**Development vs Production**:
- Development: Vite middleware with HMR for rapid iteration
- Production: Pre-built static assets served by Express with fallback to index.html for SPA routing

**API Organization**:
- Authentication routes (`/api/auth/*`)
- Resource CRUD endpoints (`/api/cases`, `/api/slides`, `/api/analyses`, etc.)
- Specialized endpoints for stats, chat, VQA, and automation
- All routes protected with authentication middleware

### Authentication & Session Management

**Authentication Provider**: Replit Auth using OpenID Connect (OIDC) for single sign-on.

**Session Strategy**: Server-side sessions stored in PostgreSQL via connect-pg-simple with 7-day TTL. Sessions include user claims, access tokens, and refresh tokens.

**Security Features**:
- HTTP-only, secure cookies for session management
- Token refresh logic to maintain long-lived sessions
- Authentication middleware (`isAuthenticated`) protecting all API routes
- User profile synchronization with database on authentication

### Data Layer

**Database**: PostgreSQL accessed via Neon serverless driver with WebSocket connections.

**ORM**: Drizzle ORM for type-safe database queries and migrations. Schema definitions use Drizzle's declarative table syntax with Zod integration for validation.

**Schema Design**:
- `users`: User profiles synchronized with Replit Auth
- `sessions`: Server-side session storage
- `cases`: Patient cases with accession numbers and metadata
- `slides`: Individual slide images with stain types, magnification, and storage URLs
- `analyses`: AI-generated analysis results linked to slides
- `annotations`: User-created annotations on slides with coordinates and cell type classifications
- `chat_messages`: Conversational AI interaction history
- `model_registry`: Custom and built-in AI model configurations
- `automation_jobs`: Batch processing job tracking with status and progress

**Data Access Pattern**: Storage abstraction layer (`storage.ts`) provides repository-style methods for all database operations, encapsulating Drizzle queries and business logic.

**Relations**: Drizzle relations define one-to-many relationships (cases→slides, slides→analyses, slides→annotations) for efficient querying.

### AI Integration

**Primary AI Provider**: OpenAI API (configurable via environment variables for Replit AI integration or standard OpenAI).

**AI Capabilities**:
- Chat interface for general pathology questions
- Visual Question Answering (VQA) for image-based queries
- Automated slide analysis with cell type detection and morphology assessment
- Image enhancement suggestions
- Batch processing through automation jobs

**Model Registry**: System tracks both built-in models (gpt-4o, gpt-4o-mini) and custom model configurations with versioning and metadata.

### File Storage

**Storage Provider**: Google Cloud Storage for slide image persistence.

**Upload Flow**: Client uploads handled through dedicated upload endpoint with file type validation, metadata association, and optional AI-powered image enhancement.

**Image Processing**: Support for various magnification levels (4x, 10x, 20x, 40x, 100x) and stain types (H&E, Wright-Giemsa, Papanicolaou, etc.).

## External Dependencies

### Third-Party Services

**Google Cloud Storage**: Object storage for pathology slide images. Requires `@google-cloud/storage` SDK with service account credentials.

**Neon Database**: Serverless PostgreSQL database. Requires `@neondatabase/serverless` driver with WebSocket support (using `ws` package).

**OpenAI API**: AI model access for chat, VQA, and analysis features. Configurable to use Replit AI integration or direct OpenAI access.

**Replit Authentication**: OIDC-based authentication provider for user management and session handling.

### Key NPM Packages

**UI & Styling**:
- `@radix-ui/*`: Accessible UI primitives (20+ component packages)
- `tailwindcss`: Utility-first CSS framework
- `class-variance-authority`: Component variant management
- `lucide-react`: Icon library

**Data & State**:
- `@tanstack/react-query`: Server state management
- `drizzle-orm`: Type-safe ORM
- `drizzle-zod`: Schema validation integration
- `zod`: Runtime type validation

**Forms & Validation**:
- `react-hook-form`: Form state management
- `@hookform/resolvers`: Zod integration for forms

**File Uploads**:
- `@uppy/core`, `@uppy/dashboard`, `@uppy/react`, `@uppy/aws-s3`: File upload UI and S3 integration

**Authentication & Sessions**:
- `passport`: Authentication middleware
- `openid-client`: OIDC client implementation
- `express-session`: Session management
- `connect-pg-simple`: PostgreSQL session store

**Development Tools**:
- `vite`: Build tool and dev server
- `esbuild`: Server-side bundling
- `tsx`: TypeScript execution for dev server

### Environment Configuration

Required environment variables:
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Session encryption key
- `REPL_ID`: Replit identifier for OIDC
- `ISSUER_URL`: OIDC issuer endpoint (defaults to Replit)
- `AI_INTEGRATIONS_OPENAI_API_KEY` or `OPENAI_API_KEY`: OpenAI API credentials
- `AI_INTEGRATIONS_OPENAI_BASE_URL`: Optional custom OpenAI endpoint

### Database Migrations

Migrations managed through Drizzle Kit with schema definitions in `shared/schema.ts`. Migration files generated to `./migrations` directory. Push schema changes with `npm run db:push`.
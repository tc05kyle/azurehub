# Overview

DevHub is a comprehensive enterprise development platform (mydevteam.com) that serves as the main development portal with subdomain-based demo services. The platform features Office365/Azure AD integration demos, a robust developer API with IP-based access control for approved development machines, database storage, media management, and real-time webhook-driven dashboards for system status monitoring with email/SMS notifications.

**Key Features Completed:**
- Real-time system monitoring dashboard with WebSocket integration
- Developer machine registration and approval workflow
- Shared resource management with version control
- Webhook endpoint management and notification system
- Email notifications via SendGrid for system alerts
- Object storage integration for media and asset handling
- Interactive API testing interface with comprehensive endpoint documentation
- Database-driven architecture with PostgreSQL and Drizzle ORM
- IP-based access control and API key management

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for fast development and building
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent, modern UI components
- **State Management**: TanStack Query (React Query) for server state management and API caching
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation for type-safe form management
- **Theme System**: Custom theme provider supporting light/dark modes with CSS variables

## Backend Architecture
- **Framework**: Express.js with TypeScript running on Node.js
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **API Design**: RESTful API structure with rate limiting and IP whitelisting capabilities
- **Real-time Communication**: WebSocket server integration for live updates and notifications
- **File Storage**: Google Cloud Storage integration with Uppy for file upload handling
- **Authentication**: Designed for Office 365/Azure AD integration with API key management

## Data Storage Design
- **Primary Database**: PostgreSQL with comprehensive entity management:
  - Users with username/password authentication
  - API Keys with IP whitelisting and activity tracking
  - Developer Machines with approval workflow and heartbeat monitoring
  - Shared Resources with version control and access management
  - System Events with severity levels and acknowledgment tracking
  - Webhook Endpoints with event filtering and delivery tracking
  - Notifications with multiple delivery channels (email, SMS)
  - Contact Messages for lead management
  - API Request logs for analytics and monitoring
- **Schema Management**: Drizzle Kit for database migrations and schema evolution
- **Connection**: Neon Database serverless PostgreSQL for cloud deployment
- **Object Storage**: Google Cloud Storage integration for media and asset management

## Security & Access Control
- **Rate Limiting**: Express rate limiter with 100 requests per 15-minute window
- **IP Whitelisting**: Per-API key IP address restrictions
- **API Key Management**: Active/inactive status with comprehensive request logging
- **CORS Configuration**: Controlled cross-origin access for web application security

## Development & Deployment
- **Build System**: Vite for frontend bundling with esbuild for backend compilation
- **Development Tools**: Hot module replacement, runtime error overlays, and Replit integration
- **Code Quality**: TypeScript strict mode with comprehensive type checking
- **Asset Management**: Static file serving with proper caching strategies

# External Dependencies

## Cloud Services
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **Google Cloud Storage**: File storage and management with bucket-based organization
- **Microsoft Graph API**: Office 365 integration for user management, SharePoint, and Teams access
- **Azure Active Directory**: Enterprise authentication and single sign-on capabilities

## Frontend Libraries
- **shadcn/ui**: Complete component library built on Radix UI primitives
- **TanStack Query**: Server state management with intelligent caching and background updates
- **Uppy**: File upload handling with drag-and-drop, progress tracking, and cloud storage integration
- **Wouter**: Minimal routing solution for single-page application navigation
- **React Hook Form**: Performance-focused form library with minimal re-renders

## Backend Dependencies
- **Drizzle ORM**: Type-safe database toolkit with automatic query generation
- **Express Rate Limit**: API request throttling and abuse prevention
- **WebSocket (ws)**: Real-time bidirectional communication between client and server
- **Zod**: Runtime type validation for API requests and database schemas

## Development Tools
- **Vite**: Fast development server with hot module replacement
- **TypeScript**: Static type checking across full stack
- **Tailwind CSS**: Utility-first CSS framework with design system integration
- **PostCSS**: CSS processing with autoprefixer for cross-browser compatibility
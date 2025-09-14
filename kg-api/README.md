# Knowledge Ghost API

A TypeScript Elysia backend server with PostgreSQL and Prisma, powered by Bun.

## Prerequisites

- [Bun](https://bun.sh) installed on your system
- PostgreSQL database running

## Setup

1. **Install dependencies:**
   ```bash
   bun install
   ```

2. **Set up environment variables:**
   Create a `.env` file in the root directory:
   ```env
   DATABASE_URL="postgresql://username:password@localhost:5432/knowledge_ghost?schema=public"
   PORT=3001
   NODE_ENV=development
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   ```

3. **Set up the database:**
   ```bash
   # Push the schema to your database
   bun run db:push
   
   # Or run migrations (for production)
   bun run db:migrate
   ```

4. **Generate Prisma client:**
   ```bash
   bun run db:generate
   ```

## Development

Start the development server with hot reload:
```bash
bun run dev
```

The server will run on `http://localhost:3001`

## Available Scripts

- `bun run dev` - Start development server with hot reload (using Bun's built-in watch mode)
- `bun run build` - Build the TypeScript project
- `bun run start` - Start production server
- `bun run db:generate` - Generate Prisma client
- `bun run db:push` - Push schema changes to database
- `bun run db:migrate` - Run database migrations
- `bun run db:studio` - Open Prisma Studio

## API Endpoints

### Health Check
- `GET /health` - Server health check

### Users
- `GET /api/users` - Get all users with tenant information
- `GET /api/users/:id` - Get user by ID with tenant information
- `POST /api/users` - Create new user (requires tenantId, slackUserId)
- `PUT /api/users/:id` - Update user (email, displayName, role)
- `DELETE /api/users/:id` - Delete user

### Insights
- `GET /api/insights` - Get all insights ordered by creation date
- `GET /api/insights/:id` - Get insight by ID with tenant and citation information
- `POST /api/insights` - Create new insight (requires tenantId, kind, title, body)
- `PUT /api/insights/:id` - Update insight
- `DELETE /api/insights/:id` - Delete insight

## Database Schema

The database includes several models for a knowledge management system:
- **Tenant**: Multi-tenant support with Slack team integration
- **User**: Users with tenant association and Slack user integration
- **Insight**: Knowledge insights with categories (decision, howto, action, etc.)
- **Event**: Source events from Slack (messages, files, reactions)
- **Citation**: Links between insights and source events
- **Channel**: Slack channel information
- **Transformer**: Data processing pipeline configuration
- **AuditLog**: System activity logging

## Key Features

- **Type Safety**: Full TypeScript support with Elysia's type inference
- **Request Validation**: Automatic request/response validation using TypeBox
- **Multi-tenant**: Built-in support for multiple tenants
- **Slack Integration**: Native Slack workspace and user management
- **Fast Performance**: Optimized for Bun runtime with Elysia framework

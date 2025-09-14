import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { PrismaClient } from '@prisma/client';

import { userRoutes } from './routes/users';
import { insightRoutes } from './routes/insights';

const prisma = new PrismaClient();

const app = new Elysia()
  .use(cors())
  .get('/health', () => ({ 
    status: 'OK', 
    timestamp: new Date().toISOString() 
  }))
  .group('/api', (app) => 
    app
      .use(userRoutes)
      .use(insightRoutes)
  )
  .onError(({ code, error }) => {
    console.error(`Error ${code}:`, error.message);
    
    if (code === 'VALIDATION') {
      return { 
        error: 'Validation failed', 
        message: error.message 
      };
    }
    
    if (code === 'NOT_FOUND') {
      return { 
        error: 'Route not found' 
      };
    }

    return { 
      error: 'Internal server error',
      ...(process.env.NODE_ENV === 'development' && { 
        message: error.message,
        stack: error.stack 
      })
    };
  });

export { app, prisma };

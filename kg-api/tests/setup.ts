import { PrismaClient } from '@prisma/client';

declare global {
  var __PRISMA_CLIENT__: PrismaClient | undefined;
}

beforeAll(async () => {
  // Set test environment
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgresql://test:test@localhost:5432/test_knowledge_ghost?schema=public';
});

afterAll(async () => {
  // Clean up after tests
  if (global.__PRISMA_CLIENT__) {
    await global.__PRISMA_CLIENT__.$disconnect();
  }
});

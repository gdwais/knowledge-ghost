import request from 'supertest';
import { app } from '../../src/app';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.TEST_DATABASE_URL || 'postgresql://test:test@localhost:5432/test_knowledge_ghost?schema=public'
    }
  }
});

describe('User Routes', () => {
  beforeEach(async () => {
    // Clean up database before each test
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('GET /api/users', () => {
    it('should return empty array when no users exist', async () => {
      const response = await request(app)
        .get('/api/users')
        .expect(200);

      expect(response.body).toEqual([]);
    });

    it('should return users when they exist', async () => {
      // Create test user
      const user = await prisma.user.create({
        data: {
          email: 'test@example.com',
          name: 'Test User'
        }
      });

      const response = await request(app)
        .get('/api/users')
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0]).toMatchObject({
        id: user.id,
        email: 'test@example.com',
        name: 'Test User'
      });
    });
  });

  describe('POST /api/users', () => {
    it('should create a new user with valid data', async () => {
      const userData = {
        email: 'newuser@example.com',
        name: 'New User'
      };

      const response = await request(app)
        .post('/api/users')
        .send(userData)
        .expect(201);

      expect(response.body).toMatchObject(userData);
      expect(response.body.id).toBeDefined();
      expect(response.body.createdAt).toBeDefined();
    });

    it('should return 400 when email is missing', async () => {
      const userData = {
        name: 'User Without Email'
      };

      const response = await request(app)
        .post('/api/users')
        .send(userData)
        .expect(400);

      expect(response.body).toMatchObject({
        error: 'Email is required'
      });
    });

    it('should return 500 when creating user with duplicate email', async () => {
      // Create first user
      await prisma.user.create({
        data: {
          email: 'duplicate@example.com',
          name: 'First User'
        }
      });

      // Try to create user with same email
      const userData = {
        email: 'duplicate@example.com',
        name: 'Second User'
      };

      await request(app)
        .post('/api/users')
        .send(userData)
        .expect(500);
    });
  });

  describe('GET /api/users/:id', () => {
    it('should return user by id', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'getuser@example.com',
          name: 'Get User'
        }
      });

      const response = await request(app)
        .get(`/api/users/${user.id}`)
        .expect(200);

      expect(response.body).toMatchObject({
        id: user.id,
        email: 'getuser@example.com',
        name: 'Get User'
      });
    });

    it('should return 404 for non-existent user', async () => {
      const response = await request(app)
        .get('/api/users/non-existent-id')
        .expect(404);

      expect(response.body).toMatchObject({
        error: 'User not found'
      });
    });
  });

  describe('PUT /api/users/:id', () => {
    it('should update existing user', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'original@example.com',
          name: 'Original Name'
        }
      });

      const updateData = {
        email: 'updated@example.com',
        name: 'Updated Name'
      };

      const response = await request(app)
        .put(`/api/users/${user.id}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toMatchObject(updateData);
    });
  });

  describe('DELETE /api/users/:id', () => {
    it('should delete existing user', async () => {
      const user = await prisma.user.create({
        data: {
          email: 'delete@example.com',
          name: 'Delete User'
        }
      });

      await request(app)
        .delete(`/api/users/${user.id}`)
        .expect(204);

      // Verify user was deleted
      const deletedUser = await prisma.user.findUnique({
        where: { id: user.id }
      });
      expect(deletedUser).toBeNull();
    });
  });
});

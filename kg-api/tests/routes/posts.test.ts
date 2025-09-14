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

describe('Post Routes', () => {
  let testUser: any;

  beforeEach(async () => {
    // Clean up database before each test
    await prisma.post.deleteMany();
    await prisma.user.deleteMany();

    // Create a test user for posts
    testUser = await prisma.user.create({
      data: {
        email: 'testauthor@example.com',
        name: 'Test Author'
      }
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('GET /api/posts', () => {
    it('should return empty array when no posts exist', async () => {
      const response = await request(app)
        .get('/api/posts')
        .expect(200);

      expect(response.body).toEqual([]);
    });

    it('should return posts ordered by creation date (newest first)', async () => {
      // Create multiple posts
      const post1 = await prisma.post.create({
        data: {
          title: 'First Post',
          content: 'Content of first post',
          authorId: testUser.id,
          published: true
        }
      });

      await new Promise(resolve => setTimeout(resolve, 10)); // Small delay

      const post2 = await prisma.post.create({
        data: {
          title: 'Second Post',
          content: 'Content of second post',
          authorId: testUser.id,
          published: false
        }
      });

      const response = await request(app)
        .get('/api/posts')
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body[0].title).toBe('Second Post');
      expect(response.body[1].title).toBe('First Post');
    });
  });

  describe('POST /api/posts', () => {
    it('should create a new post with valid data', async () => {
      const postData = {
        title: 'New Post Title',
        content: 'This is the content of the new post',
        authorId: testUser.id,
        published: true
      };

      const response = await request(app)
        .post('/api/posts')
        .send(postData)
        .expect(201);

      expect(response.body).toMatchObject(postData);
      expect(response.body.id).toBeDefined();
      expect(response.body.createdAt).toBeDefined();
    });

    it('should create post with published=false by default', async () => {
      const postData = {
        title: 'Draft Post',
        content: 'This is a draft',
        authorId: testUser.id
      };

      const response = await request(app)
        .post('/api/posts')
        .send(postData)
        .expect(201);

      expect(response.body.published).toBe(false);
    });

    it('should return 400 when title is missing', async () => {
      const postData = {
        content: 'Post without title',
        authorId: testUser.id
      };

      const response = await request(app)
        .post('/api/posts')
        .send(postData)
        .expect(400);

      expect(response.body).toMatchObject({
        error: 'Title and authorId are required'
      });
    });

    it('should return 400 when authorId is missing', async () => {
      const postData = {
        title: 'Post Without Author',
        content: 'This post has no author'
      };

      const response = await request(app)
        .post('/api/posts')
        .send(postData)
        .expect(400);

      expect(response.body).toMatchObject({
        error: 'Title and authorId are required'
      });
    });
  });

  describe('GET /api/posts/:id', () => {
    it('should return post by id', async () => {
      const post = await prisma.post.create({
        data: {
          title: 'Get Post Test',
          content: 'Content for get test',
          authorId: testUser.id,
          published: true
        }
      });

      const response = await request(app)
        .get(`/api/posts/${post.id}`)
        .expect(200);

      expect(response.body).toMatchObject({
        id: post.id,
        title: 'Get Post Test',
        content: 'Content for get test',
        authorId: testUser.id,
        published: true
      });
    });

    it('should return 404 for non-existent post', async () => {
      const response = await request(app)
        .get('/api/posts/non-existent-id')
        .expect(404);

      expect(response.body).toMatchObject({
        error: 'Post not found'
      });
    });
  });

  describe('PUT /api/posts/:id', () => {
    it('should update existing post', async () => {
      const post = await prisma.post.create({
        data: {
          title: 'Original Title',
          content: 'Original content',
          authorId: testUser.id,
          published: false
        }
      });

      const updateData = {
        title: 'Updated Title',
        content: 'Updated content',
        published: true
      };

      const response = await request(app)
        .put(`/api/posts/${post.id}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toMatchObject(updateData);
      expect(response.body.id).toBe(post.id);
    });
  });

  describe('DELETE /api/posts/:id', () => {
    it('should delete existing post', async () => {
      const post = await prisma.post.create({
        data: {
          title: 'Post to Delete',
          content: 'This post will be deleted',
          authorId: testUser.id
        }
      });

      await request(app)
        .delete(`/api/posts/${post.id}`)
        .expect(204);

      // Verify post was deleted
      const deletedPost = await prisma.post.findUnique({
        where: { id: post.id }
      });
      expect(deletedPost).toBeNull();
    });
  });
});

import { Elysia, t } from 'elysia';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const userRoutes = new Elysia({ prefix: '/users' })
  .get('/', async () => {
    const users = await prisma.user.findMany({
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            slackTeamId: true
          }
        }
      }
    });
    return users;
  })

  .get('/:id', async ({ params: { id }, error }) => {
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            slackTeamId: true
          }
        }
      }
    });

    if (!user) {
      return error(404, { error: 'User not found' });
    }

    return user;
  }, {
    params: t.Object({
      id: t.String()
    })
  })

  .post('/', async ({ body, error, set }) => {
    const { tenantId, slackUserId, email, displayName, role = 'member' } = body;

    if (!tenantId || !slackUserId) {
      return error(400, { error: 'tenantId and slackUserId are required' });
    }

    const user = await prisma.user.create({
      data: { 
        tenantId, 
        slackUserId, 
        email, 
        displayName, 
        role 
      }
    });

    set.status = 201;
    return user;
  }, {
    body: t.Object({
      tenantId: t.String(),
      slackUserId: t.String(),
      email: t.Optional(t.String()),
      displayName: t.Optional(t.String()),
      role: t.Optional(t.String())
    })
  })

  .put('/:id', async ({ params: { id }, body }) => {
    const { email, displayName, role } = body;

    const user = await prisma.user.update({
      where: { id },
      data: { email, displayName, role }
    });

    return user;
  }, {
    params: t.Object({
      id: t.String()
    }),
    body: t.Object({
      email: t.Optional(t.String()),
      displayName: t.Optional(t.String()),
      role: t.Optional(t.String())
    })
  })

  .delete('/:id', async ({ params: { id }, set }) => {
    await prisma.user.delete({
      where: { id }
    });

    set.status = 204;
    return;
  }, {
    params: t.Object({
      id: t.String()
    })
  });

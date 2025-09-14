import { Elysia, t } from 'elysia';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const insightRoutes = new Elysia({ prefix: '/insights' })
  .get('/', async () => {
    const insights = await prisma.insight.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            slackTeamId: true
          }
        },
        Citation: {
          include: {
            event: true
          }
        }
      }
    });
    return insights;
  })

  .get('/:id', async ({ params: { id }, error }) => {
    const insight = await prisma.insight.findUnique({
      where: { id },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            slackTeamId: true
          }
        },
        Citation: {
          include: {
            event: true
          }
        }
      }
    });

    if (!insight) {
      return error(404, { error: 'Insight not found' });
    }

    return insight;
  }, {
    params: t.Object({
      id: t.String()
    })
  })

  .post('/', async ({ body, error, set }) => {
    const { 
      tenantId, 
      kind, 
      title, 
      body: insightBody, 
      tags = [], 
      entities, 
      confidence = 0.8, 
      createdBy 
    } = body;

    if (!tenantId || !kind || !title || !insightBody) {
      return error(400, { 
        error: 'tenantId, kind, title, and body are required' 
      });
    }

    const insight = await prisma.insight.create({
      data: { 
        tenantId, 
        kind, 
        title, 
        body: insightBody, 
        tags, 
        entities, 
        confidence, 
        createdBy 
      }
    });

    set.status = 201;
    return insight;
  }, {
    body: t.Object({
      tenantId: t.String(),
      kind: t.String(),
      title: t.String(),
      body: t.String(),
      tags: t.Optional(t.Array(t.String())),
      entities: t.Optional(t.Any()),
      confidence: t.Optional(t.Number()),
      createdBy: t.Optional(t.String())
    })
  })

  .put('/:id', async ({ params: { id }, body }) => {
    const { kind, title, body: insightBody, tags, entities, confidence } = body;

    const insight = await prisma.insight.update({
      where: { id },
      data: { kind, title, body: insightBody, tags, entities, confidence }
    });

    return insight;
  }, {
    params: t.Object({
      id: t.String()
    }),
    body: t.Object({
      kind: t.Optional(t.String()),
      title: t.Optional(t.String()),
      body: t.Optional(t.String()),
      tags: t.Optional(t.Array(t.String())),
      entities: t.Optional(t.Any()),
      confidence: t.Optional(t.Number())
    })
  })

  .delete('/:id', async ({ params: { id }, set }) => {
    await prisma.insight.delete({
      where: { id }
    });

    set.status = 204;
    return;
  }, {
    params: t.Object({
      id: t.String()
    })
  });

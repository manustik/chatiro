import { PrismaClient } from '@prisma/client';
import { logger } from '../lib/logger';

const DEFAULT_TOOLS = [
  {
    name: 'get_business_info',
    description:
      'Search the business knowledge base for information about services, prices, policies, etc.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'The search query about the business',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_business_hours',
    description:
      'Get the business opening hours, location, and contact information.',
    parameters: {
      type: 'object',
      properties: {
        day: {
          type: 'string',
          description:
            'Specific day to check (e.g., "monday", "tomorrow"). If not provided, returns all days.',
        },
      },
    },
  },
  {
    name: 'collect_lead',
    description:
      'Capture contact information from an interested customer (lead).',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Customer name' },
        email: { type: 'string', description: 'Customer email' },
        phone: { type: 'string', description: 'Customer phone number' },
        interest: {
          type: 'string',
          description: 'What the customer is interested in',
        },
      },
      required: ['name'],
    },
  },
  {
    name: 'book_appointment',
    description: 'Register a reservation or appointment request.',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Customer name' },
        date: { type: 'string', description: 'Requested date' },
        time: { type: 'string', description: 'Requested time' },
        service: {
          type: 'string',
          description: 'Service or type of reservation',
        },
        phone: { type: 'string', description: 'Customer phone' },
      },
      required: ['name'],
    },
  },
  {
    name: 'send_notification',
    description: 'Send a notification email to the business owner.',
    parameters: {
      type: 'object',
      properties: {
        subject: { type: 'string', description: 'Notification subject' },
        message: { type: 'string', description: 'Notification message' },
      },
      required: ['subject', 'message'],
    },
  },
];

export async function seedTools(
  prisma: PrismaClient,
  tenantId: string,
  tools = DEFAULT_TOOLS,
) {
  logger.section('Creando tools');

  for (const tool of tools) {
    await prisma.tenantTool.create({
      data: { tenantId, ...tool },
    });
    logger.success(tool.name);
  }
}

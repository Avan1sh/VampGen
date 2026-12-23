import { PrismaClient } from '@prisma/client';
import { withColdStartTimeouts } from './databaseUrl';

const url = process.env.DATABASE_URL;

// Single shared Prisma client for the whole API.
export const prisma = url
  ? new PrismaClient({ datasourceUrl: withColdStartTimeouts(url) })
  : new PrismaClient();

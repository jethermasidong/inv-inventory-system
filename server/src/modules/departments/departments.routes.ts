import type { FastifyInstance } from 'fastify';
import {
  createDepartmentHandler,
  listDepartmentsHandler,
} from './departments.controller.js';
import { requireApiKey } from '../../middleware/auth.js';

export async function departmentsRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', fastify.authenticate);
  fastify.addHook("onRequest", requireApiKey);

  fastify.get('/departments', listDepartmentsHandler);
  fastify.post('/departments', createDepartmentHandler);
}
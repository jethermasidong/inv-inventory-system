import type { FastifyInstance } from 'fastify';
import {
  createDepartmentHandler,
  listDepartmentsHandler,
} from './departments.controller.js';

export async function departmentsRoutes(app: FastifyInstance) {
  app.get('/departments', listDepartmentsHandler);
  app.post('/departments', createDepartmentHandler);
}
import type { FastifyReply, FastifyRequest } from 'fastify';
import { createDepartment, getAllDepartments } from './departments.service.js';
import type { CreateDepartmentInput } from './departments.types.js';

export async function listDepartmentsHandler(
  _req: FastifyRequest,
  reply: FastifyReply
) {
  const items = await getAllDepartments();
  return reply.send({ items });
}

export async function createDepartmentHandler(
  req: FastifyRequest<{ Body: CreateDepartmentInput }>,
  reply: FastifyReply
) {
  const name = req.body?.name?.trim();
  if (!name) {
    return reply.code(400).send({ message: 'Department name is required.' });
  }

  const item = await createDepartment({ name });
  return reply.code(201).send({ item });
}
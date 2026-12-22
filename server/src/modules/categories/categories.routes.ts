import type { FastifyInstance } from 'fastify';
import { listCategoriesHandler } from './categories.controller.js';

export async function categoriesRoutes(app: FastifyInstance) {
    app.get('/categories', listCategoriesHandler);
}
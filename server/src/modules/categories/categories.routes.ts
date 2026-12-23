import type { FastifyInstance } from 'fastify';
import { listCategoriesHandler } from './categories.controller.js';
import { requireApiKey } from '../../middleware/auth.js';


export async function categoriesRoutes(fastify: FastifyInstance) {
    
    fastify.addHook('preHandler', fastify.authenticate);
    fastify.addHook("onRequest", requireApiKey);
    
    fastify.get('/categories', listCategoriesHandler);
}
import type { FastifyInstance } from "fastify";
import {
    loginHandler,
    meHandler,
    registerHandler,
} from './auth.controller.js';


export async function authRoutes(fastify: FastifyInstance) {

    fastify.addHook('preHandler', fastify.authenticate);

    fastify.post('/auth/register', registerHandler);
    fastify.post('/auth/login', loginHandler);
    fastify.get('/auth/me', { preHandler: [fastify.authenticate] }, meHandler )
}
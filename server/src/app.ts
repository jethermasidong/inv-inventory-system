import type { FastifyInstance } from "fastify";
import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import fastifyJwt from "@fastify/jwt";
import { masterlistRoutes } from "./modules/masterlist/masterlist.routes.js";

declare module '@fastify/jwt' {
    interface FastifyJWT {
        payload: { sub: number; email: string; };
        user: { sub: number; email: string; }
    }
}



export async function buildApp(): Promise<FastifyInstance> {
    const fastify = Fastify({
        logger: true,
    })

    await fastify.register(fastifyJwt, {
        secret: process.env.JWT_SECRET ?? 'env',
    });

    fastify.decorate(
        'authenticate',
        async function (request: FastifyRequest, reply: FastifyReply) {
            try {
                await request.jwtVerify();
            } catch {
                return reply.status(401).send({ message: 'Unauthorized' });
            }
        }
    );

    fastify.get('/', async () => {
        return { hello: 'world', runtime: 'Fastify with Typescript' }
    })

    fastify.register(masterlistRoutes);

    return fastify;
}
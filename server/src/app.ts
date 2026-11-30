import type { FastifyInstance } from "fastify";
import Fastify from 'fastify';
import { masterlistRoutes } from "./modules/masterlist/masterlist.routes.js";


export async function buildApp(): Promise<FastifyInstance> {
    const fastify = Fastify({
        logger: true,
    })

    fastify.get('/', async () => {
        return { hello: 'world', runtime: 'Fastify with Typescript' }
    })

    fastify.register(masterlistRoutes);

    return fastify
}
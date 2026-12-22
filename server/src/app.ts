import type { FastifyInstance } from "fastify";
import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import fastifyJwt from "@fastify/jwt";
import { masterlistRoutes } from "./modules/masterlist/masterlist.routes.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { requestlogsRoutes } from "./modules/request_logs/request_logs.routes.js";
import { departmentsRoutes } from "./modules/departments/departments.routes.js";
import { categoriesRoutes } from "./modules/categories/categories.routes.js";
import { purchaseManagementRoutes } from "./modules/purchase-management/purchase_management.routes.js";
import { accountingRoutes } from "./modules/accounting/accounting.routes.js";

declare module 'fastify' {
    interface FastifyInstance {
        authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void>;
    }
}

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
    fastify.register(authRoutes);
    fastify.register(requestlogsRoutes);
    fastify.register(departmentsRoutes);
    fastify.register(categoriesRoutes);
    fastify.register(purchaseManagementRoutes);
    fastify.register(accountingRoutes);

    return fastify;
}
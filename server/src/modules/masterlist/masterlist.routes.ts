import type { FastifyInstance } from "fastify";
import { 
    createMasterlistItemHandler,
    listMasterlistHandler,
} from "./masterlist.controller.js";

export async function masterlistRoutes(fastify: FastifyInstance) {

    fastify.addHook('preHandler', fastify.authenticate);

    fastify.get('/masterlist', listMasterlistHandler);
    fastify.post('/masterlist', createMasterlistItemHandler);
}

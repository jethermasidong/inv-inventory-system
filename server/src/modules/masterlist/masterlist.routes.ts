import type { FastifyInstance } from "fastify";
import {
    createMasterlistItemHandler,
    listMasterlistHandler,
} from "./masterlist.controller.js";
import { requireApiKey } from "../../middleware/auth.js";

export async function masterlistRoutes(fastify: FastifyInstance) {

    fastify.addHook('preHandler', fastify.authenticate);
    fastify.addHook("onRequest", requireApiKey);

    fastify.get('/masterlist', listMasterlistHandler);
    fastify.post('/masterlist', createMasterlistItemHandler);
}

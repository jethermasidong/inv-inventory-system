import type { FastifyInstance } from "fastify";
import {
    createRequestLogsItemsList,
    getRequestLogsHandler
} from "./request_logs.controller.js";
import { requireApiKey } from "../../middleware/auth.js";

export async function requestlogsRoutes(fastify: FastifyInstance) {

    fastify.addHook('preHandler', fastify.authenticate);
    fastify.addHook("onRequest", requireApiKey);
    
    fastify.get('/request-logs', getRequestLogsHandler);
    fastify.post('/request-logs', createRequestLogsItemsList);

}
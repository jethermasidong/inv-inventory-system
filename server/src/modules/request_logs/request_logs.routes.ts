import type { FastifyInstance } from "fastify";
import {
    createRequestLogsItemsList,
    getRequestLogsHandler
} from "./request_logs.controller.js";

export async function requestlogsRoutes(fastify: FastifyInstance) {
    
    fastify.addHook('preHandler', fastify.authenticate);

    fastify.get('/request-logs', getRequestLogsHandler);
    fastify.post('/request-logs', createRequestLogsItemsList);

}
import type { FastifyInstance } from "fastify";
import {
    createRequestLogsItemsList,
    listRequestLogsItems,
} from "./request_logs.controller.js";

export async function requestlogsRoutes(fastify: FastifyInstance) {
    
    fastify.addHook('preHandler', fastify.authenticate);

    fastify.get('/request-logs', listRequestLogsItems);
    fastify.post('/request-logs', createRequestLogsItemsList);

}
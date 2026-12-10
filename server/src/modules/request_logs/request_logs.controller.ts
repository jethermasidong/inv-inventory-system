import type { FastifyReply, FastifyRequest } from "fastify";
import { createRequestLogsItems, getAllRequestLogsItems } from "./request_logs.service.js";
import type { CreateRequestLogsItems } from "./request_logs.types.js";


export async function listRequestLogsItems(
    _request: FastifyRequest,
    reply: FastifyReply
) {
    try {
        const items = await getAllRequestLogsItems();
        return reply.status(200).send({ data: items });
    } catch (error) {
        _request.log.error(error);
        return reply.status(500).send({ message: 'Failed to load request log items' });
    }
}


export async function createRequestLogsItemsList(
    request: FastifyRequest<{ Body: CreateRequestLogsItems }>,
    reply: FastifyReply 
) {
    const { masterlist_id, department_id, movement_type, quantity } = request.body;

    if (!Number.isInteger(masterlist_id) || masterlist_id <= 0) {
        return reply.status(400).send({ message: 'Valid masterlist_id is required' });
    }

    if (!Number.isInteger(department_id) || department_id <= 0) {
        return reply.status(400).send({ message: 'Valid department is required' });
    }

    if (!movement_type || typeof movement_type !== 'string' || !movement_type.trim()) {
        return reply.status(400).send({ message: 'movement_type is required' });
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
        return reply.status(400).send({ message: 'Valid quantity is required' });
    }

    try {
        const created = await createRequestLogsItems({
            masterlist_id,
            department_id,
            movement_type, 
            quantity,
        });

        return reply.status(201).send({ data: created });
    } catch (error) {
        request.log.error(error);
        return reply.status(500).send({ message: 'Failed to create request logs items' });
    }
}
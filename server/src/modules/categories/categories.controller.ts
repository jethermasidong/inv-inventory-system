import type { FastifyReply, FastifyRequest } from "fastify";
import { getAllCategories } from "./categories.service.js";

export async function listCategoriesHandler(
    request: FastifyRequest,
    reply: FastifyReply
) {
    try {
        const categories = await getAllCategories();
        return reply.status(200).send({ data: categories });
    } catch (error) {
        request.log.error(error);
        return reply.status(500).send({ message: "Failed to load categories" });
    }
}
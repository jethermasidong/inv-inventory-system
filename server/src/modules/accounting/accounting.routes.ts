import type { FastifyInstance } from "fastify";
import {
    createDisbursementHandler,
    createReceiptHandler,
    getDisbursementsHandler,
    getReceiptsHandler,
    getSummaryHandler,
} from "./accounting.controller.js";
import { requireApiKey } from "../../middleware/auth.js";

export async function accountingRoutes(fastify: FastifyInstance) {
    
    fastify.addHook('preHandler', fastify.authenticate);
    fastify.addHook("onRequest", requireApiKey);

    fastify.get("/accounting/summary", getSummaryHandler);
    fastify.get("/accounting/receipts", getReceiptsHandler);
    fastify.post("/accounting/receipts", createReceiptHandler);
    fastify.get("/accounting/disbursements", getDisbursementsHandler);
    fastify.post("/accounting/disbursements", createDisbursementHandler);
}
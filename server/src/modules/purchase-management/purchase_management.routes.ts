import type { FastifyInstance } from "fastify";
import {
    convertRequestToOrderHandler,
    createPurchaseOrderHandler,
    createPurchaseRequestHandler,
    createSupplierHandler,
    getPurchaseOrdersHandler,
    getPurchaseRequestsHandler,
    getSuppliersHandler,
    updatePurchaseOrderStatusHandler,
    updatePurchaseRequestStatusHandler,
} from "./purchase_management.controller.js";
import { requireApiKey } from "../../middleware/auth.js";

export async function purchaseManagementRoutes(fastify: FastifyInstance) {
    
    fastify.addHook('preHandler', fastify.authenticate);
    fastify.addHook("onRequest", requireApiKey);
    
    fastify.get("/purchase-management/suppliers", getSuppliersHandler);
    fastify.post("/purchase-management/suppliers", createSupplierHandler);

    fastify.get("/purchase-management/requests", getPurchaseRequestsHandler);
    fastify.post("/purchase-management/requests", createPurchaseRequestHandler);
    fastify.patch("/purchase-management/requests/:id/status", updatePurchaseRequestStatusHandler);
    fastify.post(
        "/purchase-management/requests/:id/convert-to-po",
        convertRequestToOrderHandler
    );

    fastify.get("/purchase-management/orders", getPurchaseOrdersHandler);
    fastify.post("/purchase-management/orders", createPurchaseOrderHandler);
    fastify.patch("/purchase-management/orders/:id/status", updatePurchaseOrderStatusHandler);
}
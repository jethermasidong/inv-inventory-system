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

export async function purchaseManagementRoutes(app: FastifyInstance) {
    app.get("/purchase-management/suppliers", getSuppliersHandler);
    app.post("/purchase-management/suppliers", createSupplierHandler);

    app.get("/purchase-management/requests", getPurchaseRequestsHandler);
    app.post("/purchase-management/requests", createPurchaseRequestHandler);
    app.patch("/purchase-management/requests/:id/status", updatePurchaseRequestStatusHandler);
    app.post(
        "/purchase-management/requests/:id/convert-to-po",
        convertRequestToOrderHandler
    );

    app.get("/purchase-management/orders", getPurchaseOrdersHandler);
    app.post("/purchase-management/orders", createPurchaseOrderHandler);
    app.patch("/purchase-management/orders/:id/status", updatePurchaseOrderStatusHandler);
}
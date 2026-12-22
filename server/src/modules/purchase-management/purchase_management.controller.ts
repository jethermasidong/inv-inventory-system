import type { FastifyReply, FastifyRequest } from "fastify";
import {
    convertPurchaseRequestToOrder,
    createPurchaseOrder,
    createPurchaseRequest,
    createSupplier,
    listPurchaseOrders,
    listPurchaseRequests,
    listSuppliers,
    PurchaseDomainError,
    updatePurchaseOrderStatus,
    updatePurchaseRequestStatus,
} from "./purchase_management.service.js";
import type {
    CreatePurchaseOrderInput,
    CreatePurchaseRequestInput,
    CreateSupplierInput,
    PurchaseOrderStatus,
    PurchaseRequestStatus,
} from "./purchase_management.types.js";

function handleError(
    request: FastifyRequest,
    reply: FastifyReply,
    error: unknown,
    fallback: string
) {
    if (error instanceof PurchaseDomainError) {
        return reply.status(error.statusCode).send({ message: error.message });
    }
    const pgCode =
        typeof error === "object" && error !== null && "code" in error
            ? String((error as { code?: unknown }).code ?? "")
            : "";
    if (pgCode === "23505") {
        return reply.status(409).send({ message: "Record already exists" });
    }
    if (pgCode === "23503") {
        return reply
            .status(400)
            .send({ message: "Referenced supplier, item, or department not found" });
    }
    request.log.error(error);
    return reply.status(500).send({ message: fallback });
}

export async function getSuppliersHandler(request: FastifyRequest, reply: FastifyReply) {
    try {
        const items = await listSuppliers();
        return reply.status(200).send({ items });
    } catch (error) {
        return handleError(request, reply, error, "Failed to load suppliers");
    }
}

export async function createSupplierHandler(
    request: FastifyRequest<{ Body: CreateSupplierInput }>,
    reply: FastifyReply
) {
    const name = String(request.body?.name ?? "").trim();
    if (!name) {
        return reply.status(400).send({ message: "Supplier name is required" });
    }
    try {
        const item = await createSupplier({ ...request.body, name });
        return reply.status(201).send({ item });
    } catch (error) {
        return handleError(request, reply, error, "Failed to create supplier");
    }
}

export async function getPurchaseRequestsHandler(
    request: FastifyRequest,
    reply: FastifyReply
) {
    try {
        const items = await listPurchaseRequests();
        return reply.status(200).send({ items });
    } catch (error) {
        return handleError(request, reply, error, "Failed to load purchase requests");
    }
}

export async function createPurchaseRequestHandler(
    request: FastifyRequest<{ Body: CreatePurchaseRequestInput }>,
    reply: FastifyReply
) {
    const masterlistId = Number(request.body?.masterlist_id);
    const quantity = Number(request.body?.quantity);
    const departmentId =
        request.body?.department_id == null ? null : Number(request.body.department_id);

    if (!Number.isInteger(masterlistId) || masterlistId <= 0) {
        return reply.status(400).send({ message: "Valid masterlist_id is required" });
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
        return reply.status(400).send({ message: "quantity must be greater than 0" });
    }

    try {
        const item = await createPurchaseRequest({
            masterlist_id: masterlistId,
            department_id: departmentId,
            quantity,
            reason: request.body?.reason,
        });
        return reply.status(201).send({ item });
    } catch (error) {
        return handleError(request, reply, error, "Failed to create purchase request");
    }
}

export async function updatePurchaseRequestStatusHandler(
    request: FastifyRequest<{
        Params: { id: string };
        Body: { status: PurchaseRequestStatus };
    }>,
    reply: FastifyReply
) {
    const id = Number(request.params.id);
    const status = String(request.body?.status ?? "").toUpperCase() as PurchaseRequestStatus;
    if (!Number.isInteger(id) || id <= 0) {
        return reply.status(400).send({ message: "Invalid request id" });
    }
    if (!["PENDING", "APPROVED", "REJECTED", "CONVERTED"].includes(status)) {
        return reply.status(400).send({ message: "Invalid request status" });
    }
    try {
        const item = await updatePurchaseRequestStatus(id, status);
        return reply.status(200).send({ item });
    } catch (error) {
        return handleError(request, reply, error, "Failed to update purchase request");
    }
}

export async function convertRequestToOrderHandler(
    request: FastifyRequest<{
        Params: { id: string };
        Body: { supplier_id: number; department_id?: number | null; quantity?: number };
    }>,
    reply: FastifyReply
) {
    const requestId = Number(request.params.id);
    const supplierId = Number(request.body?.supplier_id);
    const departmentId =
        request.body?.department_id == null ? null : Number(request.body.department_id);
    const quantity =
        request.body?.quantity == null ? undefined : Number(request.body.quantity);

    if (!Number.isInteger(requestId) || requestId <= 0) {
        return reply.status(400).send({ message: "Invalid request id" });
    }
    if (!Number.isInteger(supplierId) || supplierId <= 0) {
        return reply.status(400).send({ message: "Valid supplier_id is required" });
    }

    try {
        const result = await convertPurchaseRequestToOrder({
            request_id: requestId,
            supplier_id: supplierId,
            department_id: departmentId,
            quantity,
        });
        return reply.status(201).send(result);
    } catch (error) {
        return handleError(request, reply, error, "Failed to convert purchase request");
    }
}

export async function getPurchaseOrdersHandler(
    request: FastifyRequest,
    reply: FastifyReply
) {
    try {
        const items = await listPurchaseOrders();
        return reply.status(200).send({ items });
    } catch (error) {
        return handleError(request, reply, error, "Failed to load purchase orders");
    }
}

export async function createPurchaseOrderHandler(
    request: FastifyRequest<{ Body: CreatePurchaseOrderInput }>,
    reply: FastifyReply
) {
    const supplierId = Number(request.body?.supplier_id);
    const masterlistId = Number(request.body?.masterlist_id);
    const departmentId =
        request.body?.department_id == null ? null : Number(request.body.department_id);
    const quantity = Number(request.body?.quantity);
    const requestId =
        request.body?.request_id == null ? null : Number(request.body.request_id);

    if (!Number.isInteger(supplierId) || supplierId <= 0) {
        return reply.status(400).send({ message: "Valid supplier_id is required" });
    }
    if (!Number.isInteger(masterlistId) || masterlistId <= 0) {
        return reply.status(400).send({ message: "Valid masterlist_id is required" });
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
        return reply.status(400).send({ message: "quantity must be greater than 0" });
    }

    try {
        const item = await createPurchaseOrder({
            supplier_id: supplierId,
            request_id: requestId,
            masterlist_id: masterlistId,
            department_id: departmentId,
            quantity,
        });
        return reply.status(201).send({ item });
    } catch (error) {
        return handleError(request, reply, error, "Failed to create purchase order");
    }
}

export async function updatePurchaseOrderStatusHandler(
    request: FastifyRequest<{
        Params: { id: string };
        Body: { status: PurchaseOrderStatus };
    }>,
    reply: FastifyReply
) {
    const id = Number(request.params.id);
    const status = String(request.body?.status ?? "").toUpperCase() as PurchaseOrderStatus;
    if (!Number.isInteger(id) || id <= 0) {
        return reply.status(400).send({ message: "Invalid order id" });
    }
    if (!["DRAFT", "ORDERED", "RECEIVED", "CANCELLED"].includes(status)) {
        return reply.status(400).send({ message: "Invalid order status" });
    }
    try {
        const item = await updatePurchaseOrderStatus(id, status);
        return reply.status(200).send({ item });
    } catch (error) {
        return handleError(request, reply, error, "Failed to update purchase order");
    }
}
import type { FastifyReply, FastifyRequest } from "fastify";
import {
    AccountingError,
    createDisbursement,
    createReceipt,
    getAccountingSummary,
    listDisbursements,
    listReceipts,
} from "./accounting.service.js";
import type {
    CreateDisbursementInput,
    CreateReceiptInput,
    PaymentMethod,
} from "./accounting.types.js";

function handleError(
    request: FastifyRequest,
    reply: FastifyReply,
    error: unknown,
    fallback: string
) {
    if (error instanceof AccountingError) {
        return reply.status(error.statusCode).send({ message: error.message });
    }
    const pgCode =
        typeof error === "object" && error !== null && "code" in error
            ? String((error as { code?: unknown }).code ?? "")
            : "";
    if (pgCode === "23505") {
        return reply.status(409).send({ message: "Receipt number already exists" });
    }
    if (pgCode === "23503") {
        return reply
            .status(400)
            .send({ message: "Referenced supplier, purchase order, or department not found" });
    }
    request.log.error(error);
    return reply.status(500).send({ message: fallback });
}

export async function getSummaryHandler(request: FastifyRequest, reply: FastifyReply) {
    try {
        const summary = await getAccountingSummary();
        return reply.status(200).send(summary);
    } catch (error) {
        return handleError(request, reply, error, "Failed to load accounting summary");
    }
}

export async function getReceiptsHandler(request: FastifyRequest, reply: FastifyReply) {
    try {
        const items = await listReceipts();
        return reply.status(200).send({ items });
    } catch (error) {
        return handleError(request, reply, error, "Failed to load receipts");
    }
}

export async function createReceiptHandler(
    request: FastifyRequest<{ Body: CreateReceiptInput }>,
    reply: FastifyReply
) {
    const receiptNumber = String(request.body?.receipt_number ?? "").trim();
    const supplierId = Number(request.body?.supplier_id);
    const vatAmount = Number(request.body?.vat_amount ?? 0);
    const poId =
        request.body?.purchase_order_id == null ? null : Number(request.body.purchase_order_id);
    const deptId =
        request.body?.department_id == null ? null : Number(request.body.department_id);
    const items = Array.isArray(request.body?.items) ? request.body.items : [];

    if (!receiptNumber) {
        return reply.status(400).send({ message: "receipt_number is required" });
    }
    if (!Number.isInteger(supplierId) || supplierId <= 0) {
        return reply.status(400).send({ message: "Valid supplier_id is required" });
    }
    if (!Number.isFinite(vatAmount) || vatAmount < 0) {
        return reply.status(400).send({ message: "Valid vat_amount is required" });
    }
    if (items.length === 0) {
        return reply.status(400).send({ message: "At least one receipt item is required" });
    }
    for (const item of items) {
        if (!String(item?.description ?? "").trim()) {
            return reply.status(400).send({ message: "Each item needs a description" });
        }
        if (!Number.isFinite(Number(item?.quantity)) || Number(item.quantity) <= 0) {
            return reply.status(400).send({ message: "Item quantity must be greater than 0" });
        }
        if (!Number.isFinite(Number(item?.unit_price)) || Number(item.unit_price) < 0) {
            return reply.status(400).send({ message: "Item unit_price must be 0 or greater" });
        }
    }

    try {
        const item = await createReceipt({
            receipt_number: receiptNumber,
            purchase_order_id: poId,
            supplier_id: supplierId,
            department_id: deptId,
            receipt_date: request.body?.receipt_date,
            vat_amount: vatAmount,
            notes: request.body?.notes,
            items,
        });
        return reply.status(201).send({ item });
    } catch (error) {
        return handleError(request, reply, error, "Failed to save receipt");
    }
}

export async function getDisbursementsHandler(request: FastifyRequest, reply: FastifyReply) {
    try {
        const items = await listDisbursements();
        return reply.status(200).send({ items });
    } catch (error) {
        return handleError(request, reply, error, "Failed to load disbursements");
    }
}

export async function createDisbursementHandler(
    request: FastifyRequest<{ Body: CreateDisbursementInput }>,
    reply: FastifyReply
) {
    const receiptId = Number(request.body?.receipt_id);
    const amount = Number(request.body?.amount);
    const method = String(
        request.body?.payment_method ?? "BANK_TRANSFER"
    ).toUpperCase() as PaymentMethod;

    if (!Number.isInteger(receiptId) || receiptId <= 0) {
        return reply.status(400).send({ message: "Valid receipt_id is required" });
    }
    if (!["CASH", "BANK_TRANSFER", "CHECK", "GCASH"].includes(method)) {
        return reply.status(400).send({ message: "Invalid payment_method" });
    }
    if (!Number.isFinite(amount) || amount <= 0) {
        return reply.status(400).send({ message: "amount must be greater than 0" });
    }

    try {
        const result = await createDisbursement({
            receipt_id: receiptId,
            payment_method: method,
            amount,
            paid_date: request.body?.paid_date,
            reference_no: request.body?.reference_no,
        });
        return reply.status(201).send(result);
    } catch (error) {
        return handleError(request, reply, error, "Failed to record disbursement");
    }
}
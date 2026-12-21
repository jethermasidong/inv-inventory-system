import type { FastifyReply, FastifyRequest } from "fastify";
import {
  createRequestLogsItems,
  getAllRequestLogsItems,
  InsufficientStockError,
  NotFoundError,
} from "./request_logs.service.js";
import type { CreateRequestLogsItems } from "./request_logs.types.js";

function getPgErrorCode(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    return String((error as { code?: unknown }).code ?? "");
  }
  return undefined;
}

export async function getRequestLogsHandler(
  request: FastifyRequest,
  reply: FastifyReply
) {
  try {
    const items = await getAllRequestLogsItems();
    return reply.status(200).send({ items });
  } catch (error) {
    request.log.error(error);
    return reply.status(500).send({ message: "Failed to load request logs" });
  }
}

export async function createRequestLogsItemsList(
  request: FastifyRequest<{ Body: CreateRequestLogsItems }>,
  reply: FastifyReply
) {
  const { masterlist_id, department_id, movement_type, quantity } = request.body ?? {};

  const parsedMasterlistId = Number(masterlist_id);
  if (!Number.isInteger(parsedMasterlistId) || parsedMasterlistId <= 0) {
    return reply.status(400).send({ message: "Valid masterlist_id is required" });
  }

  const parsedDepartmentId = Number(department_id);
  if (!Number.isInteger(parsedDepartmentId) || parsedDepartmentId <= 0) {
    return reply.status(400).send({ message: "Valid department_id is required" });
  }

  const normalizedMovement = String(movement_type ?? "").trim().toUpperCase();
  if (normalizedMovement !== "IN" && normalizedMovement !== "OUT") {
    return reply.status(400).send({ message: "movement_type must be IN or OUT" });
  }

  const parsedQuantity = Number(quantity);
  if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
    return reply.status(400).send({ message: "quantity must be greater than 0" });
  }

  try {
    const created = await createRequestLogsItems({
      masterlist_id: parsedMasterlistId,
      department_id: parsedDepartmentId,
      movement_type: normalizedMovement,
      quantity: parsedQuantity,
    });

    return reply.status(201).send({ item: created });
  } catch (error) {
    if (error instanceof NotFoundError) {
      return reply.status(404).send({ message: error.message });
    }

    if (error instanceof InsufficientStockError) {
      return reply.status(400).send({ message: error.message });
    }

    const pgCode = getPgErrorCode(error);
    if (pgCode === "23503") {
      return reply
        .status(400)
        .send({ message: "Invalid masterlist_id or department_id reference" });
    }

    if (pgCode === "23514") {
      return reply
        .status(400)
        .send({ message: "Stock quantity constraint violated" });
    }

    request.log.error(error);
    return reply.status(500).send({ message: "Failed to create request log" });
  }
}
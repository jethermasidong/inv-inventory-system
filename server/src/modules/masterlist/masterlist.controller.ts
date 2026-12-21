import type { FastifyReply, FastifyRequest } from "fastify";
import { createMasterlistItems, getAllMasterlistItems } from "./masterlist.service.js";
import type { CreateMasterlistItems } from "./masterlist.types.js";

export async function listMasterlistHandler(
    _request: FastifyRequest,
    reply: FastifyReply
) {
    try {
        const items = await getAllMasterlistItems();
        return reply.status(200).send({ data: items });
    } catch (error) {
        _request.log.error(error);
        return reply.status(500).send({ message: 'Failed to load masterlist items' });
    }
}



export async function createMasterlistItemHandler(
  request: FastifyRequest<{ Body: CreateMasterlistItems }>,
  reply: FastifyReply
) {
  const { item_name, category_id, unit, price, quantity, reorder_level } =
    request.body;

  if (!item_name || typeof item_name !== 'string' || !item_name.trim()) {
    return reply.status(400).send({ message: 'item_name is required' });
  }

  if (!Number.isInteger(category_id) || category_id <= 0) {
    return reply.status(400).send({ message: 'Valid category_id is required' });
  }

  if (!unit || typeof unit !== 'string' || !unit.trim()) {
    return reply.status(400).send({ message: 'unit is required' });
  }

  try {
    const created = await createMasterlistItems({
      item_name: item_name.trim(),
      category_id,
      unit: unit.trim(),
      price,
      quantity,
      reorder_level,
    });
    
    return reply.status(201).send({ data: created });
  } catch (error) {
    request.log.error(error);
    return reply.status(500).send({ message: 'Failed to create masterlist item' });
  }
}
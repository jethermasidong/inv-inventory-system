import type { FastifyReply, FastifyRequest } from "fastify";
import { timingSafeEqual } from "node:crypto";

function matchesSecret(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function requireApiKey(request: FastifyRequest, reply: FastifyReply) {
  const expectedKey = process.env.API_KEY;
  if (!expectedKey) {
    return reply.status(500).send({ message: "API key is not configured" });
  }

  const headerKey = request.headers["x-api-key"];
  const providedKey = typeof headerKey === "string" ? headerKey : "";

  if (!providedKey || !matchesSecret(providedKey, expectedKey)) {
    return reply.status(401).send({ message: "Unauthorized" });
  }
}
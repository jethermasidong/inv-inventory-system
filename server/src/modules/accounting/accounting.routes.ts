import type { FastifyInstance } from "fastify";
import {
  createDisbursementHandler,
  createReceiptHandler,
  getDisbursementsHandler,
  getReceiptsHandler,
  getSummaryHandler,
} from "./accounting.controller.js";

export async function accountingRoutes(app: FastifyInstance) {
  app.get("/accounting/summary", getSummaryHandler);
  app.get("/accounting/receipts", getReceiptsHandler);
  app.post("/accounting/receipts", createReceiptHandler);
  app.get("/accounting/disbursements", getDisbursementsHandler);
  app.post("/accounting/disbursements", createDisbursementHandler);
}
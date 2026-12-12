import { and, desc, eq, gte, lt } from "drizzle-orm";
import { z } from "zod";
import { db, financialReports } from "@/db";
import { getUser } from "./mcp-auth";

export const protectedTools = ["list_reports", "get_financial_summary", "create_report"];
const input = z.object({ year: z.number().int().optional(), month: z.number().int().min(1).max(12).optional(), limit: z.number().int().min(1).max(100).default(20) });
function range(year?: number, month?: number) { if (!year) return; const from = new Date(Date.UTC(year, (month || 1) - 1, 1)); const to = month ? new Date(Date.UTC(year, month, 1)) : new Date(Date.UTC(year + 1, 0, 1)); return [gte(financialReports.date, from), lt(financialReports.date, to)] as const; }
export async function callTool(name: string, args: unknown, userId?: string) {
  if (name === "get_app_info") return { platform: "Finance Reporting", tools: ["get_app_info", ...protectedTools] };
  if (!userId) throw new Error("AUTH_REQUIRED");
  const user = await getUser(userId); if (!user) throw new Error("AUTH_REQUIRED");
  if (name === "list_reports") { const a = input.parse(args || {}); const r = range(a.year, a.month); const rows = await db.query.financialReports.findMany({ where: and(user.role === "ADMIN" ? undefined : eq(financialReports.userId, userId), ...(r || [])), orderBy: desc(financialReports.date), limit: a.limit }); return rows; }
  if (name === "get_financial_summary") { const a = input.pick({ year: true, month: true }).parse(args || {}); const r = range(a.year, a.month); const rows = await db.query.financialReports.findMany({ where: and(user.role === "ADMIN" ? undefined : eq(financialReports.userId, userId), ...(r || [])) }); const income = rows.filter(x => x.type === "INCOME").reduce((n, x) => n + x.amount, 0); const expense = rows.filter(x => x.type === "EXPENSE").reduce((n, x) => n + x.amount, 0); return { income, expense, profitLoss: income - expense, count: rows.length }; }
  if (name === "create_report") { const a = z.object({ title: z.string().min(1), description: z.string().optional(), type: z.enum(["INCOME", "EXPENSE"]), amount: z.number().positive(), date: z.coerce.date(), status: z.enum(["DRAFT", "SUBMITTED", "APPROVED", "REJECTED"]).optional(), category: z.enum(["GAJI_TUNJANGAN", "OPERASIONAL", "MARKETING", "INFRASTRUKTUR", "PAJAK", "INVESTASI", "LAIN_LAIN"]).optional(), notes: z.string().optional() }).parse(args); const [row] = await db.insert(financialReports).values({ id: crypto.randomUUID(), ...a, userId }).returning(); return row; }
  throw new Error("UNKNOWN_TOOL");
}

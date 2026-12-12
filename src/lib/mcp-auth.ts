import { randomBytes, createHash } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { db, mcpOAuthTokens, users } from "@/db";

export const CLIENT_ID = "mcp-default-client";
export function baseUrl(req: Request) { return process.env.NEXT_PUBLIC_APP_URL || `${req.headers.get("x-forwarded-proto") || "http"}://${req.headers.get("x-forwarded-host") || req.headers.get("host")}`; }
export async function resolveBearer(req: Request) { const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, ""); if (!token) return null; const row = await db.query.mcpOAuthTokens.findFirst({ where: and(eq(mcpOAuthTokens.accessToken, token), gt(mcpOAuthTokens.expiresAt, new Date())) }); return row?.userId || null; }
export async function getUser(userId: string) { return db.query.users.findFirst({ where: eq(users.id, userId) }); }
export function token() { return randomBytes(32).toString("hex"); }
export function code() { return randomBytes(24).toString("hex"); }
export function pkce(verifier: string) { return createHash("sha256").update(verifier).digest("base64url"); }

import { EntityManager } from 'typeorm';
import { AuditLog } from '../database/entities';

// Explicitly allow safe domain snapshots only. Never persist secrets from request DTOs.
const secretKeys = /password|hash|token|secret|credential/i;
function sanitize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitize);
  if (value instanceof Date) return value.toISOString();
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([k]) => !secretKeys.test(k)).map(([k, v]) => [k, sanitize(v)]));
  return value;
}
export async function audit(em: EntityManager, actorId: string | null, action: string, entityType: string, entityId: string | null, before: unknown = null, after: unknown = null, meta?: { ip?: string; userAgent?: string }) {
  await em.getRepository(AuditLog).save(em.create(AuditLog, { actorId, action, entityType, entityId, beforeData: sanitize(before) as any, afterData: sanitize(after) as any, ip: meta?.ip?.slice(0, 64) || '', userAgent: meta?.userAgent?.slice(0, 200) || '' }));
}

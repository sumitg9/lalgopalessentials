import { prisma } from "@/lib/prisma";

export interface LogAuditEventInput {
  storeId?: string;
  userId?: string;
  action: string;
  entity: string;
  entityId?: string;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  details?: Record<string, unknown> | null;
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Records a security or domain event in the immutable AuditLog database table.
 */
export async function logSecurityEvent(input: LogAuditEventInput) {
  try {
    return await prisma.auditLog.create({
      data: {
        storeId: input.storeId,
        userId: input.userId,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId,
        oldValues: input.oldValues ? JSON.stringify(input.oldValues) : undefined,
        newValues: input.newValues || input.details ? JSON.stringify(input.newValues || input.details) : undefined,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
      },
    });
  } catch (error) {
    console.error("Failed to log audit event:", error);
  }
}

export class AuditService {
  static async logSecurityEvent(input: LogAuditEventInput) {
    return logSecurityEvent(input);
  }
}

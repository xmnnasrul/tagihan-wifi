import { logError } from './logger.ts';
import { connectDB } from '@/lib/mongodb';
import AuditLog, { AuditChanges, AuditEntityType } from '@/lib/models/AuditLog';
import { getCurrentUser } from '@/lib/session';

interface AuditEvent {
  actorUsername: string;
  action: string;
  entityType: AuditEntityType;
  entityId: string;
  entityLabel: string;
  summary: string;
  changes?: AuditChanges;
}

export async function writeAuditLog(event: AuditEvent): Promise<void> {
  try {
    await connectDB();
    // The acting account id is the stable owner key; the username can be renamed and reused.
    const actor = await getCurrentUser();
    await AuditLog.create({ ...event, actorId: actor?.userId, ownerId: actor?.userId });
  } catch (error) {
    logError('Failed to write audit log:', error);
  }
}
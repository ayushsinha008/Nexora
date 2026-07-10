import { getRedis } from '../config/redis';

const PRESENCE_TTL = 90;
const CURSOR_TTL = 30;
const CURSOR_STALE_MS = 8000;

export interface DocumentCursor {
  userId: string;
  name: string;
  color: string;
  from: number;
  to: number;
  updatedAt: number;
}

const CURSOR_COLORS = [
  '#68A168', '#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#14B8A6', '#EF4444', '#6366F1',
];

export function cursorColorForUser(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return CURSOR_COLORS[Math.abs(hash) % CURSOR_COLORS.length];
}

function presenceKey(workspaceId: string, userId: string) {
  return `presence:ws:${workspaceId}:user:${userId}`;
}

function workspaceOnlineKey(workspaceId: string) {
  return `presence:ws:${workspaceId}:online`;
}

function documentCursorsKey(documentId: string) {
  return `doc:${documentId}:cursors`;
}

function documentVersionKey(documentId: string) {
  return `doc:${documentId}:version`;
}

export async function addWorkspacePresence(workspaceId: string, userId: string): Promise<string[]> {
  const redis = getRedis();
  await redis.set(presenceKey(workspaceId, userId), '1', 'EX', PRESENCE_TTL);
  await redis.sadd(workspaceOnlineKey(workspaceId), userId);
  await redis.expire(workspaceOnlineKey(workspaceId), PRESENCE_TTL * 2);
  return getWorkspaceOnlineUsers(workspaceId);
}

export async function refreshWorkspacePresence(workspaceId: string, userId: string): Promise<void> {
  const redis = getRedis();
  await redis.set(presenceKey(workspaceId, userId), '1', 'EX', PRESENCE_TTL);
}

export async function removeWorkspacePresence(workspaceId: string, userId: string): Promise<string[]> {
  const redis = getRedis();
  await redis.del(presenceKey(workspaceId, userId));
  await redis.srem(workspaceOnlineKey(workspaceId), userId);
  return getWorkspaceOnlineUsers(workspaceId);
}

export async function getWorkspaceOnlineUsers(workspaceId: string): Promise<string[]> {
  const redis = getRedis();
  const members = await redis.smembers(workspaceOnlineKey(workspaceId));
  const active: string[] = [];
  for (const userId of members) {
    const alive = await redis.get(presenceKey(workspaceId, userId));
    if (alive) active.push(userId);
    else await redis.srem(workspaceOnlineKey(workspaceId), userId);
  }
  return active;
}

export async function setDocumentCursor(
  documentId: string,
  cursor: DocumentCursor
): Promise<DocumentCursor[]> {
  const redis = getRedis();
  const key = documentCursorsKey(documentId);
  await redis.hset(key, cursor.userId, JSON.stringify({ ...cursor, updatedAt: Date.now() }));
  await redis.expire(key, CURSOR_TTL * 4);
  return getDocumentCursors(documentId);
}

export async function removeDocumentCursor(documentId: string, userId: string): Promise<DocumentCursor[]> {
  const redis = getRedis();
  await redis.hdel(documentCursorsKey(documentId), userId);
  return getDocumentCursors(documentId);
}

export async function getDocumentCursors(documentId: string): Promise<DocumentCursor[]> {
  const redis = getRedis();
  const raw = await redis.hgetall(documentCursorsKey(documentId));
  const now = Date.now();
  const cursors: DocumentCursor[] = [];
  for (const [userId, json] of Object.entries(raw)) {
    try {
      const cursor = JSON.parse(json) as DocumentCursor;
      if (now - cursor.updatedAt <= CURSOR_STALE_MS) {
        cursors.push(cursor);
      } else {
        await redis.hdel(documentCursorsKey(documentId), userId);
      }
    } catch {
      await redis.hdel(documentCursorsKey(documentId), userId);
    }
  }
  return cursors;
}

export async function cacheDocumentVersion(documentId: string, version: number): Promise<void> {
  const redis = getRedis();
  await redis.set(documentVersionKey(documentId), String(version), 'EX', 3600);
}

export async function getCachedDocumentVersion(documentId: string): Promise<number | null> {
  const redis = getRedis();
  const val = await redis.get(documentVersionKey(documentId));
  return val ? parseInt(val, 10) : null;
}

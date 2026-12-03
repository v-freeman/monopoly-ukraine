import { io, Socket } from 'socket.io-client';
import {
  ClientToServerEvents,
  ServerToClientEvents,
} from '@monopoly/shared';

export type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socketInstance: TypedSocket | null = null;

const SESSION_TOKEN_KEY = 'monopoly_ua_session_token_v1';

export function getOrCreateSessionToken(): string {
  try {
    const existing = localStorage.getItem(SESSION_TOKEN_KEY);
    if (existing && existing.length >= 12) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `tok-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem(SESSION_TOKEN_KEY, generated);
    return generated;
  } catch {
    return `tok-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  }
}

export function getSocket(): TypedSocket {
  if (!socketInstance) {
    socketInstance = io({
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 800,
      reconnectionDelayMax: 3000,
    });
  }
  if (!socketInstance.connected) {
    socketInstance.connect();
  }
  return socketInstance;
}

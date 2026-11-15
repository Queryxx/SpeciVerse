import { EventEmitter } from "node:events";

export type BroadcastEvent =
  | { type: "connected" }
  | { type: "users_changed"; action: "create" | "update" | "delete" }
  | { type: "species_changed"; action: "create" | "delete" }
  | { type: "contributors_changed"; action: "create" | "update" | "delete" }
  | { type: "ping" };

export type RealtimeEvent =
  | { type: "connected"; timestamp: number }
  | { type: "users_changed"; action: "create" | "update" | "delete"; timestamp: number }
  | { type: "species_changed"; action: "create" | "delete"; timestamp: number }
  | { type: "contributors_changed"; action: "create" | "update" | "delete"; timestamp: number }
  | { type: "ping"; timestamp: number };

// Global EventEmitter singleton to survive Next.js module re-evaluations
const globalForRealtime = globalThis as typeof globalThis & {
  realtimeEmitter?: EventEmitter;
};

export const realtimeEmitter =
  globalForRealtime.realtimeEmitter ?? new EventEmitter();

// Allow multiple clients to connect without listener warning limits
realtimeEmitter.setMaxListeners(0);

if (process.env.NODE_ENV !== "production") {
  globalForRealtime.realtimeEmitter = realtimeEmitter;
}

/**
 * Broadcasts a realtime event to all connected clients.
 */
export function broadcastRealtime(event: BroadcastEvent) {
  const payload: RealtimeEvent = {
    ...event,
    timestamp: Date.now(),
  };

  realtimeEmitter.emit("message", payload);
}

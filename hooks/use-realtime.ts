"use client";

import { useEffect, useRef, useState } from "react";

export type RealtimeEvent =
  | { type: "connected"; timestamp: number }
  | { type: "users_changed"; action: "create" | "update" | "delete"; timestamp: number }
  | { type: "species_changed"; action: "create" | "delete"; timestamp: number }
  | { type: "contributors_changed"; action: "create" | "update" | "delete"; timestamp: number }
  | { type: "ping"; timestamp: number };

type UseRealtimeOptions = {
  enabled?: boolean;
  onEvent?: (event: RealtimeEvent) => void;
};

type StatusListener = (connected: boolean) => void;

const listeners = new Set<(event: RealtimeEvent) => void>();
const statusListeners = new Set<StatusListener>();

let socket: WebSocket | null = null;
let openCount = 0;
let retries = 0;
let retryTimer = 0;

function notifyStatus(connected: boolean) {
  for (const listener of statusListeners) listener(connected);
}

function socketUrl() {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/api/realtime`;
}

function connectSocket() {
  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
    return;
  }

  const next = new WebSocket(socketUrl());
  socket = next;

  next.onopen = () => {
    retries = 0;
    notifyStatus(true);
  };

  next.onmessage = (message) => {
    if (typeof message.data !== "string") return;
    try {
      const data = JSON.parse(message.data) as RealtimeEvent;
      for (const listener of listeners) listener(data);
    } catch {
      // ignore malformed frames
    }
  };

  next.onclose = () => {
    if (socket === next) socket = null;
    notifyStatus(false);
    if (openCount > 0) scheduleReconnect();
  };

  next.onerror = () => {
    next.close();
  };
}

function scheduleReconnect() {
  window.clearTimeout(retryTimer);
  const delay = Math.min(1000 * 2 ** retries, 10000);
  retries += 1;
  retryTimer = window.setTimeout(connectSocket, delay);
}

function retainSocket() {
  openCount += 1;
  connectSocket();
  return () => {
    openCount = Math.max(0, openCount - 1);
    if (openCount === 0) {
      window.clearTimeout(retryTimer);
      socket?.close();
      socket = null;
      notifyStatus(false);
    }
  };
}

/**
 * Opens one shared WebSocket for the tab and receives broadcasts as they happen.
 */
export function useRealtime(
  onEventOrOptions?: ((event: RealtimeEvent) => void) | UseRealtimeOptions,
) {
  const [isConnected, setIsConnected] = useState(false);

  const options: UseRealtimeOptions =
    typeof onEventOrOptions === "function"
      ? { onEvent: onEventOrOptions, enabled: true }
      : { enabled: true, ...onEventOrOptions };

  const { enabled = true, onEvent } = options;

  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    if (!enabled) {
      setIsConnected(false);
      return;
    }

    const onMessage = (event: RealtimeEvent) => {
      if (event.type === "connected") setIsConnected(true);
      onEventRef.current?.(event);
    };
    const onStatus = (connected: boolean) => setIsConnected(connected);

    listeners.add(onMessage);
    statusListeners.add(onStatus);
    const release = retainSocket();
    if (socket?.readyState === WebSocket.OPEN) setIsConnected(true);

    return () => {
      listeners.delete(onMessage);
      statusListeners.delete(onStatus);
      release();
    };
  }, [enabled]);

  return { isConnected };
}

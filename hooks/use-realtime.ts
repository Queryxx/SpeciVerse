"use client";

import { useEffect, useRef, useState } from "react";

export type RealtimeEvent =
  | { type: "connected"; timestamp: number }
  | { type: "users_changed"; action: "create" | "update" | "delete"; timestamp: number }
  | { type: "species_changed"; action: "create" | "delete"; timestamp: number }
  | { type: "ping"; timestamp: number };

type UseRealtimeOptions = {
  enabled?: boolean;
  onEvent?: (event: RealtimeEvent) => void;
};

/**
 * Realtime hook that connects to the SpeciVerse realtime event stream.
 * Automatically receives server broadcasts (e.g. users_changed, species_changed).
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

  // Use a ref for onEvent to avoid reconnecting whenever handler changes
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    let eventSource: EventSource | null = null;
    let isMounted = true;

    function connect() {
      try {
        eventSource = new EventSource("/api/realtime");

        eventSource.onopen = () => {
          if (isMounted) setIsConnected(true);
        };

        eventSource.onmessage = (message) => {
          if (!isMounted) return;
          try {
            const data: RealtimeEvent = JSON.parse(message.data);
            if (data.type === "connected") {
              setIsConnected(true);
            }
            if (onEventRef.current) {
              onEventRef.current(data);
            }
          } catch {
            // non-JSON heartbeat
          }
        };

        eventSource.onerror = () => {
          if (isMounted) setIsConnected(false);
          // Browser EventSource automatically attempts reconnection
        };
      } catch {
        if (isMounted) setIsConnected(false);
      }
    }

    connect();

    return () => {
      isMounted = false;
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [enabled]);

  return { isConnected };
}

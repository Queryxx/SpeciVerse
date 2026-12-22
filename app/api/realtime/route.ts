export function GET() {
  return new Response("This endpoint accepts WebSocket connections only.", {
    status: 426,
    headers: { Upgrade: "websocket" },
  });
}

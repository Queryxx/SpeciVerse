import { createServer } from "node:http";
import { parse } from "node:url";
import { EventEmitter } from "node:events";
import { WebSocketServer } from "ws";

const dev = process.argv.includes("--dev");
if (!dev) process.env.NODE_ENV = "production";

if (!globalThis.realtimeEmitter) {
  const emitter = new EventEmitter();
  emitter.setMaxListeners(0);
  globalThis.realtimeEmitter = emitter;
}

const nextModule = await import("next");
const createNext = typeof nextModule.default === "function" ? nextModule.default : nextModule;

const hostname = process.env.HOSTNAME || "0.0.0.0";
const port = Number(process.env.PORT || 3000);
const app = createNext({ dev, hostname, port, turbopack: dev });
const handle = app.getRequestHandler();

await app.prepare();

const server = createServer((request, response) => {
  const parsedUrl = parse(request.url || "", true);
  handle(request, response, parsedUrl);
});

const sockets = new WebSocketServer({ noServer: true });

sockets.on("connection", (socket) => {
  socket.send(JSON.stringify({ type: "connected", timestamp: Date.now() }));

  const listener = (event) => {
    if (socket.readyState === socket.OPEN) {
      socket.send(JSON.stringify(event));
    }
  };

  globalThis.realtimeEmitter.on("message", listener);

  const ping = setInterval(() => {
    if (socket.readyState === socket.OPEN) socket.ping();
  }, 25000);

  const close = () => {
    clearInterval(ping);
    globalThis.realtimeEmitter.off("message", listener);
  };

  socket.on("close", close);
  socket.on("error", close);
});

const upgradeHandler = app.getUpgradeHandler();

server.on("upgrade", (request, socket, head) => {
  const { pathname } = parse(request.url || "", false);
  if (pathname === "/api/realtime") {
    sockets.handleUpgrade(request, socket, head, (ws) => {
      sockets.emit("connection", ws, request);
    });
    return;
  }
  upgradeHandler(request, socket, head);
});

server.listen(port, hostname, () => {
  console.log(`> SpeciVerse ready on http://localhost:${port}`);
});

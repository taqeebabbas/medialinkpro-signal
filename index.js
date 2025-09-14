import { WebSocketServer } from 'ws';

const wss = new WebSocketServer({ port: process.env.PORT || 8080 });
const rooms = new Map(); // roomId -> Set<WebSocket>

function send(ws, obj) { try { ws.send(JSON.stringify(obj)); } catch {} }

wss.on('connection', (ws) => {
  ws.roomId = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    const { type, room, sdp, sdpMid, sdpMLineIndex, candidate } = msg;

    if (type === 'join' && room) {
      ws.roomId = room;
      if (!rooms.has(room)) rooms.set(room, new Set());
      rooms.get(room).add(ws);
      return;
    }

    const peers = rooms.get(ws.roomId) || new Set();
    for (const peer of peers) {
      if (peer !== ws) {
        send(peer, { type, sdp, sdpMid, sdpMLineIndex, candidate });
      }
    }
  });

  ws.on('close', () => {
    const set = rooms.get(ws.roomId);
    if (set) { set.delete(ws); if (!set.size) rooms.delete(ws.roomId); }
  });
});

console.log("Signaling server started");

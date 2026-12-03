import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import {
  ClientToServerEvents,
  ServerToClientEvents,
} from '@monopoly/shared';
import { RoomManager } from './room-manager';
import { getLanIpv4Addresses } from './network';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIST_DIR = path.resolve(__dirname, '../../client/dist');

const isProd = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT || (isProd ? 3000 : 3001));

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const httpServer = http.createServer((req, res) => {
  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (reqUrl.pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify({
        ok: true,
        service: 'monopoly-ukraine-server',
        lanIpv4List: getLanIpv4Addresses(),
      })
    );
    return;
  }

  // Serve built PWA client in production mode
  if (fs.existsSync(CLIENT_DIST_DIR)) {
    const safeSubPath = path
      .normalize(decodeURIComponent(reqUrl.pathname))
      .replace(/^(\.\.(\/|\\|$))+/, '');
    let filePath = path.join(
      CLIENT_DIST_DIR,
      safeSubPath === '/' ? 'index.html' : safeSubPath
    );

    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(CLIENT_DIST_DIR, 'index.html');
    }

    if (fs.existsSync(filePath)) {
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      });
      fs.createReadStream(filePath).pipe(res);
      return;
    }
  }

  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Monopoly Ukraine Socket.io Server is running.');
});

const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const roomManager = new RoomManager({
  onLobbyBroadcast: (roomCode, lobby) => {
    io.to(roomCode).emit('room_updated', lobby);
  },
  onGameBroadcast: (roomCode, gameState, lastActionType) => {
    io.to(roomCode).emit('game_updated', { gameState, lastActionType });
  },
});

io.on('connection', (socket) => {
  socket.on('create_room', (payload, cb) => {
    const syncData = roomManager.createRoom({
      socketId: socket.id,
      sessionToken: payload.sessionToken,
      name: payload.name,
      color: payload.color,
      avatar: payload.avatar,
    });
    socket.join(syncData.lobby.roomCode);
    cb({ ok: true, data: syncData });
  });

  socket.on('join_room', (payload, cb) => {
    const res = roomManager.joinRoom({
      roomCode: payload.roomCode,
      socketId: socket.id,
      sessionToken: payload.sessionToken,
      name: payload.name,
      color: payload.color,
      avatar: payload.avatar,
    });
    if (res.ok) {
      socket.join(res.data.lobby.roomCode);
    }
    cb(res);
  });

  socket.on('reconnect_room', (payload, cb) => {
    const res = roomManager.reconnectRoom({
      roomCode: payload.roomCode,
      socketId: socket.id,
      sessionToken: payload.sessionToken,
    });
    if (res.ok) {
      socket.join(res.data.lobby.roomCode);
    }
    cb(res);
  });

  socket.on('leave_room', (payload) => {
    socket.leave(payload.roomCode.trim());
    roomManager.leaveRoom(payload.roomCode, payload.sessionToken);
  });

  socket.on('lobby_update_profile', (payload) => {
    roomManager.updateProfile(payload);
  });

  socket.on('lobby_add_bot', (payload) => {
    roomManager.addBot(payload.roomCode, payload.sessionToken);
  });

  socket.on('lobby_update_bot', (payload) => {
    roomManager.updateBot(payload);
  });

  socket.on('lobby_remove_seat', (payload) => {
    roomManager.removeSeat(
      payload.roomCode,
      payload.sessionToken,
      payload.targetPlayerId
    );
  });

  socket.on('lobby_update_settings', (payload) => {
    roomManager.updateSettings(
      payload.roomCode,
      payload.sessionToken,
      payload.settings
    );
  });

  socket.on('lobby_start_game', (payload, cb) => {
    const res = roomManager.startGame(payload.roomCode, payload.sessionToken);
    cb(res);
  });

  socket.on('game_action', (payload, cb) => {
    const res = roomManager.handlePlayerAction(payload);
    cb?.(res);
  });

  socket.on('host_toggle_bot_takeover', (payload) => {
    roomManager.toggleBotTakeover(payload);
  });

  socket.on('disconnect', () => {
    roomManager.handleSocketDisconnect(socket.id);
  });
});

setInterval(() => {
  roomManager.pruneStaleRooms();
}, 30 * 60 * 1000).unref();

httpServer.listen(PORT, '0.0.0.0', () => {
  const lanIps = getLanIpv4Addresses();
  console.log(`\n🇺🇦 Сервер «Монополія: Міста України» запущено на порту ${PORT}`);
  if (isProd) {
    console.log(`   Локально:  http://localhost:${PORT}`);
    for (const ip of lanIps) {
      console.log(`   У Wi-Fi:   http://${ip}:${PORT}`);
    }
  }
});

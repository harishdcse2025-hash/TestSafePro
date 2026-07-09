/**
 * Custom Next.js Server with Socket.IO Integration
 * This replaces `next start` and `next dev` to add real-time Socket.IO support.
 * 
 * Migrated from: /backend/src/server.ts + socket.ts
 */

const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');

const dev = process.env.NODE_ENV !== 'production';
const hostname = '0.0.0.0';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  });

  // ─── Socket.IO Server (migrated from backend/src/socket.ts) ───
  const io = new Server(httpServer, {
    cors: {
      origin: dev ? '*' : (process.env.NEXTAUTH_URL || 'http://localhost:3000'),
      methods: ['GET', 'POST'],
    },
    path: '/api/socketio',
  });

  // Store globally for access in API routes if needed
  global._socketio = io;

  io.on('connection', (socket) => {
    console.log(`[Socket.IO] New client connected: ${socket.id}`);

    // Candidate joins their own session room
    socket.on('join_session', ({ sessionId, role }) => {
      socket.join(sessionId);
      console.log(`[Socket.IO] ${role} ${socket.id} joined session: ${sessionId}`);
    });

    // Proctors join the proctor broadcast room
    socket.on('join_proctor_room', () => {
      socket.join('proctor_room');
      console.log(`[Socket.IO] Proctor ${socket.id} joined proctor room`);
    });

    // Real-time AI monitoring events from candidate frontend
    socket.on('ai_event', (data) => {
      console.log('[Socket.IO] Received AI Event:', data);
      // Broadcast to all proctors in real time
      io.to('proctor_room').emit('candidate_event', {
        ...data,
        timestamp: new Date().toISOString(),
      });
    });

    // Security violation event – broadcast to proctor room immediately
    socket.on('violation', (data) => {
      console.warn(`[Socket.IO] VIOLATION from session ${data.sessionId}:`, data.type);
      io.to('proctor_room').emit('session_violation', {
        ...data,
        timestamp: new Date().toISOString(),
      });
    });

    // Candidate heartbeat (keeps proctor dashboard live)
    socket.on('heartbeat', (data) => {
      io.to('proctor_room').emit('session_heartbeat', {
        sessionId: data.sessionId,
        answeredCount: data.answeredCount,
        timeRemaining: data.timeRemaining,
        timestamp: new Date().toISOString(),
      });
    });

    // Proctor force-terminates a session
    socket.on('force_terminate', ({ sessionId }) => {
      io.to(sessionId).emit('exam_terminated', {
        reason: 'Force terminated by proctor',
      });
      console.warn(`[Socket.IO] Proctor force-terminated session: ${sessionId}`);
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
    });
  });

  httpServer
    .once('error', (err) => {
      console.error(err);
      process.exit(1);
    })
    .listen(port, hostname, () => {
      // Get local network IP for test server access
      const { networkInterfaces } = require('os');
      const nets = networkInterfaces();
      let localIp = 'localhost';
      for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
          if (net.family === 'IPv4' && !net.internal) {
            localIp = net.address;
            break;
          }
        }
        if (localIp !== 'localhost') break;
      }

      console.log(`\n🛡️  TestSafePro is running!`);
      console.log(`   Local:   http://localhost:${port}`);
      console.log(`   Network: http://${localIp}:${port}`);
      console.log(`⚡  Socket.IO is active on /api/socketio`);
      console.log(`🌍  Environment: ${dev ? 'development' : 'production'}\n`);
    });
});

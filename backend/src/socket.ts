import { Server, Socket } from 'socket.io';
import { Server as HttpServer } from 'http';

export const initializeSocket = (server: HttpServer) => {
  const io = new Server(server, {
    cors: {
      origin: '*', // We'll restrict this in production
      methods: ['GET', 'POST']
    }
  });

  io.on('connection', (socket: Socket) => {
    console.log(`New client connected: ${socket.id}`);

    // Receive AI monitoring events from the candidate's frontend
    socket.on('ai_event', (data) => {
      console.log('Received AI Event:', data);
      
      // Calculate risk locally or broadcast to proctor dashboard
      // io.to('proctor_room').emit('candidate_event', data);
    });

    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);
    });
  });

  return io;
};

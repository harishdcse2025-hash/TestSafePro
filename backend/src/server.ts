import express from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import { initializeSocket } from './socket';
import candidateRoutes from './routes/candidateRoutes';

dotenv.config();

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Socket.IO
initializeSocket(server);

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'CodeGuardian AI Backend' });
});

app.use('/api/candidate', candidateRoutes);

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`CodeGuardian API is running on http://localhost:${PORT}`);
});

import 'dotenv/config';
import express from "express";
import cors from 'cors';
import { closeRedis, connectRedis, redisClient } from "./redisClient.js";
import crypto from 'crypto';
import { rateLimiter } from "./middleware/rateLimiter.js";
import http from 'http';
import { setupWebSocketServer } from "./WebSocket/ws.js";
import authRoutes from "./routes/auth.js";
import usersRoutes from "./routes/users.js";
import conversationRoutes from "./routes/conversations.js";
const app = express();

const server = http.createServer(app);
app.set('trust proxy', 1);

// CORS configuration
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:8080,http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));

// Middleware to parse JSON request bodies
app.use(express.json());

// Apply rate limiter middleware to all /api routes.
app.use('/api', rateLimiter);

// API routes
app.use('/api/auth', authRoutes);

// Users routes (protected by JWT middleware in the route)
app.use('/api/users', usersRoutes);

// Conversations routes (protected by JWT middleware in the route)
app.use('/api/conversations', conversationRoutes);


function generateETag(data) {
  return crypto
    .createHash('sha1')
    .update(JSON.stringify(data))
    .digest('hex');
}

await connectRedis();

app.get("/api/health", (req, res) => {
  res.json({ status: "OK", time: new Date().toISOString() });
});

// utility function to simulate delay
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
// Simulate slow API
app.get("/api/data", async (req, res) => {
  const cacheKey = "api:data";
  const lockKey = "lock:api:data";
  let data;

  const cached = await redisClient.get(cacheKey);
  if (cached) {
    console.log(cached);
    const cachedData = JSON.parse(cached);
    const eTag = generateETag(cachedData);
    
    if(req.headers['if-none-match'] === eTag) {
      return res.status(304).end();
    }

    res.setHeader('ETag', eTag);
    res.setHeader('Cache-control', 'public, max-age=30');
    res.setHeader('X-Source', 'redis');
    
    return res.json({
      source: "redis",
      data: cachedData,
    });
  }

  const lockAcquired = await redisClient.set(lockKey, "1", { NX: true, EX: 5 });

  if (!lockAcquired) {
    // If lock not acquired, wait and retry reading from cache
    for (let i = 0; i < 5; i++) {
      await sleep(200);
      const cachedRetry = await redisClient.get(cacheKey);
      if (cachedRetry) {
        const cachedData = JSON.parse(cachedRetry);
        const eTag = generateETag(cachedData);
        
        if(req.headers['if-none-match'] === eTag) {
          return res.status(304).end();
        }

        res.setHeader('ETag', eTag);
        res.setHeader('Cache-control', 'public, max-age=30');
        res.setHeader('X-Source', 'redis-after-retry');
        
        return res.json({
          source: "redis-after-retry",
          data: cachedData,
        });
      }
    }
    
    // Fallback if cache is still empty after retries
    return res.status(503).json({
      error: "Service temporarily unavailable",
    });
  }

  // Lock acquired - do the expensive work
  try {
    // simulate expensive work
    await sleep(2000);

    data = {
      message: "Hello from backend",
      timestamp: Date.now(),
    };

    await redisClient.set(cacheKey, JSON.stringify(data), {
      EX: 30,
    });

    // Generate ETag and set headers before sending response
    const eTag = generateETag(data);
    const source = "backend";

    if(req.headers['if-none-match'] === eTag) {
      return res.status(304).end();
    }

    res.setHeader('ETag', eTag);
    res.setHeader('Cache-control', 'public, max-age=30');
    res.setHeader('X-Source', source);
    
    res.json({
      source: "backend",
      data,
    });
  } finally {
    await redisClient.del(lockKey);
  }
});


setupWebSocketServer(server);

const PORT = process.env.PORT || 3200;
server.listen(PORT, () => {
  console.log(`Backend (HTTP + WebSocket) running on :${PORT}`);
});

let isShuttingDown = false;

async function gracefulShutdown(signal) {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  console.log(`Received ${signal}. Shutting down gracefully...`);

  await new Promise((resolve) => {
    server.close(() => {
      resolve();
    });
  });

  await closeRedis();
  process.exit(0);
}

process.on('SIGINT', () => {
  gracefulShutdown('SIGINT').catch((error) => {
    console.error('Shutdown failed:', error);
    process.exit(1);
  });
});

process.on('SIGTERM', () => {
  gracefulShutdown('SIGTERM').catch((error) => {
    console.error('Shutdown failed:', error);
    process.exit(1);
  });
});

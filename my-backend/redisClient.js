import { createClient } from 'redis';

// Regular client for normal Redis operations (rate limiting, caching, etc.)
export const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

// Separate client for pub/sub operations (WebSocket messaging)
export const redisPubSubClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

// Separate client for publishing messages (WebSocket publishing)
export const redisPublishClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

redisClient.on('error', (err) => console.error('Redis Client Error', err));
redisPubSubClient.on('error', (err) => console.error('Redis PubSub Client Error', err));
redisPublishClient.on('error', (err) => console.error('Redis Publish Client Error', err));

export const connectRedis = async () => {
  if (!redisClient.isOpen) {
    await redisClient.connect();
    console.log('Connected to Redis (main client)');
  }
  
  if (!redisPubSubClient.isOpen) {
    await redisPubSubClient.connect();
    console.log('Connected to Redis (pub/sub client)');
  }
  
  if (!redisPublishClient.isOpen) {
    await redisPublishClient.connect();
    console.log('Connected to Redis (publish client)');
  }
};

export const closeRedis = async () => {
  const disconnects = [];

  if (redisClient.isOpen) {
    disconnects.push(redisClient.quit());
  }

  if (redisPubSubClient.isOpen) {
    disconnects.push(redisPubSubClient.quit());
  }

  if (redisPublishClient.isOpen) {
    disconnects.push(redisPublishClient.quit());
  }

  await Promise.allSettled(disconnects);
};
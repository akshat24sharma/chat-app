import { redisClient } from "../redisClient.js";

const MAX_REQUESTS = 10; // requests
const RATE_LIMIT_WINDOW = 60; // seconds

export async function rateLimiter(req, res, next) {
  try {
    // Use the first forwarded IP when behind a proxy/load balancer.
    const forwardedFor = req.headers["x-forwarded-for"];
    const ipFromHeader = typeof forwardedFor === "string"
      ? forwardedFor.split(",")[0].trim()
      : undefined;
    const ip = ipFromHeader || req.headers["x-real-ip"] || req.socket.remoteAddress;

  let key = `rate:ip:${ip}`;

  const count = await redisClient.incr(key);
  if (count === 1) {
    await redisClient.expire(key, RATE_LIMIT_WINDOW); // 1 minute window
  }

  if (count > MAX_REQUESTS) {
    return res
      .status(429)
      .json({
        error: "Too many requests. Please try again later.",
        retryAfter: RATE_LIMIT_WINDOW,
      });
  }

  next();
} catch (err) {
    console.error("Rate Limiter Error:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

import { verifyToken } from '../utils/jwt.js';

// Middleware to verify JWT token
export function authMiddleware(req, res, next) {
  try {
    // Get token from Authorization header
    // Header format: "Bearer eyJhbGc..."
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return res.status(401).json({
        error: 'No authorization header provided'
      });
    }

    // Split "Bearer TOKEN" into parts
    const parts = authHeader.split(' ');
    
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return res.status(401).json({
        error: 'Invalid authorization header format. Use: Bearer <token>'
      });
    }

    const token = parts[1];

    // Verify the token
    const verified = verifyToken(token);

    if (!verified.valid) {
      return res.status(401).json({
        error: 'Invalid or expired token'
      });
    }

    // Store user info in request object so next middleware can access it
    req.user = verified.data;
    
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({
      error: 'Internal server error'
    });
  }
}

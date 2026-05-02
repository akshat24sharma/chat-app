import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { PrismaLibSql } from '@prisma/adapter-libsql';

const router = express.Router();
const adapter = new PrismaLibSql({ url: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

// GET /api/users
// Get list of all users (protected - requires JWT token)
router.get('/', authMiddleware, async (req, res) => {
  try {
    // req.user comes from authMiddleware
    const currentUserId = req.user.userId;

    // Fetch all users EXCEPT the current user
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        createdAt: true
        // ❌ Don't return password!
      },
      where: {
        id: {
          not: currentUserId  // Exclude current user
        }
      },
      orderBy: {
        createdAt: 'desc'  // Newest users first
      }
    });

    return res.status(200).json({
      message: 'Users fetched successfully',
      count: users.length,
      users: users
    });

  } catch (error) {
    console.error('Get users error:', error);
    return res.status(500).json({
      error: 'Internal server error'
    });
  }
});

export default router;

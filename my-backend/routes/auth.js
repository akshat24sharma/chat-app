import 'dotenv/config';
import express from 'express';
import bcryptjs from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import { signToken } from '../utils/jwt.js';

const router = express.Router();

// Initialize Prisma Client with LibSQL adapter for SQLite
const adapter = new PrismaLibSql({ url: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

// POST /api/auth/register
// Register a new user
router.post('/register', async (req, res) => {
  try {
    const { email, username, name, password } = req.body;

    // Validation: Check if all required fields are provided
    if (!email || !username || !name || !password) {
      return res.status(400).json({
        error: 'Missing required fields: email, username, name, password'
      });
    }

    // Check if user with this email already exists
    const existingUserByEmail = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUserByEmail) {
      return res.status(409).json({
        error: 'User with this email already exists'
      });
    }

    // Check if user with this username already exists
    const existingUserByUsername = await prisma.user.findUnique({
      where: { username }
    });

    if (existingUserByUsername) {
      return res.status(409).json({
        error: 'Username already taken'
      });
    }

    // Hash the password
    // bcryptjs.hash(password, saltRounds)
    // saltRounds = 10 means: apply hashing algorithm 10 times (more rounds = more secure but slower)
    const hashedPassword = await bcryptjs.hash(password, 10);

    // Create new user in database
    const newUser = await prisma.user.create({
      data: {
        email,
        username,
        name,
        password: hashedPassword // Store hashed password, not plain text!
      }
    });

    // Create JWT token for the new user
    const token = signToken(newUser.id, newUser.email, newUser.username);

    // Return 201 (Created) with user data and token
    return res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: newUser.id,
        email: newUser.email,
        username: newUser.username,
        name: newUser.name
      },
      token: token
    });

  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({
      error: 'Internal server error'
    });
  }
});

// POST /api/auth/login
// Login user and return JWT token
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation: Check if email and password are provided
    if (!email || !password) {
      return res.status(400).json({
        error: 'Missing required fields: email, password'
      });
    }

    // Find user by email using the index (fast!)
    const user = await prisma.user.findUnique({
      where: { email }
    });

    // If user doesn't exist, return error
    if (!user) {
      return res.status(401).json({
        error: 'Invalid email or password'
      });
    }

    // Compare provided password with stored hashed password
    // bcryptjs.compare(plainPassword, hashedPassword) returns true/false
    const passwordMatch = await bcryptjs.compare(password, user.password);

    if (!passwordMatch) {
      return res.status(401).json({
        error: 'Invalid email or password'
      });
    }

    // Create JWT token for logged-in user
    const token = signToken(user.id, user.email, user.username);

    // Return 200 (OK) with user data and token
    return res.status(200).json({
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        name: user.name
      },
      token: token
    });

  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      error: 'Internal server error'
    });
  }
});

export default router;

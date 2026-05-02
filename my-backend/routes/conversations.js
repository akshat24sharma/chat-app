import express from "express";
import { PrismaClient } from "@prisma/client";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { redisPublishClient } from "../redisClient.js";
import { getPvtChannelId } from "../Helpers/PvtChannelId.js";

const router = express.Router();
const adapter = new PrismaLibSql({ url: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

router.post("/private", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { targetUserId } = req.body;
    // Your logic to handle the conversation creation goes here
    if (userId === targetUserId) {
      return res.status(400).json({
        error: "You cannot create a conversation with yourself",
      });
    }

    if (!targetUserId) {
      return res.status(400).json({
        error: "targetUserId is required",
      });
    }

    const targetUser = await prisma.user.findUnique({
      where: {
        id: targetUserId,
      },
    });

    if (!targetUser) {
      return res.status(404).json({
        error: "Target user not found",
      });
    }

    const existingConversation = await prisma.conversation.findFirst({
      where: {
        type: "private",
        AND: [
          {
            members: {
              some: {
                userId: userId,
              },
            },
          },
          {
            members: {
              some: {
                userId: targetUserId,
              },
            },
          },
          // This condition ensures that the conversation only contains these two users (no group conversations)
          {
            members: {
              every: {
                userId: {
                  in: [userId, targetUserId],
                },
              },
            },
          },
        ],
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                email: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (existingConversation) {
      return res.status(200).json({
        conversation: existingConversation,
      });
    }

    const createConversation = await prisma.conversation.create({
      data: {
        type: "private",
        members: {
          create: [
            {
              userId: userId,
            },
            {
              userId: targetUserId,
            },
          ],
        },
      },
    });

    return res.status(201).json({
      conversation: createConversation,
    });

    return;
  } catch (error) {
    res.status(500).json({ error: "Internal server error" + error });
  }
});

router.post("/:conversationId/messages", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;

    const { conversationId: convId } = req.params;

    const conversationId = Number(convId);

    if (Number.isNaN(conversationId)) {
      return res.status(400).json({
        error: "Invalid conversationId",
      });
    }

    const isConversationPresent = await prisma.conversation.findUnique({
      where: {
        id: conversationId,
      },
    });

    if (!isConversationPresent) {
      return res.status(404).json({
        error: "Conversation not found",
      });
    }

    const membership = await prisma.conversationMember.findFirst({
      where: {
        conversationId: conversationId,
        userId: userId,
      },
    });

    if (!membership) {
      return res.status(403).json({
        error: "You are not a member of this conversation",
      });
    }

    const { content } = req.body;

    if (!content) {
      return res.status(400).json({
        error: "Message content is required",
      });
    }
    

    const message = await prisma.message.create({
      data: {
        conversationId: conversationId,
        userId: userId,
        content: content,
      },
      include:{
        sender:{
          select:{
            id: true,
            username: true,
            name: true,
          }
        }
      }
    });


    const members = await prisma.conversationMember.findMany({
      where: {
        conversationId: conversationId,

      },
      include:{
        user:{
          select:{
            username: true,
          }
        }
      }
    })

    const username = members.map((member) => member.user.username).sort()

    const channelId = `chat:private:${username[0]}:${username[1]}`;
    redisPublishClient.publish(channelId, JSON.stringify(message));

    return res.status(201).json({
      message: message,
    });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" + error });
  }
});

router.get("/:conversationId/messages", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;

    const { conversationId: convId } = req.params;

    const conversationId = Number(convId);

    if (Number.isNaN(conversationId)) {
      return res.status(400).json({
        error: "Invalid conversationId",
      });
    }

    const isConversationPresent = await prisma.conversation.findUnique({
      where: {
        id: conversationId,
      },
    });

    if (!isConversationPresent) {
      return res.status(404).json({
        error: "Conversation not found",
      });
    }

    const membership = await prisma.conversationMember.findFirst({
      where: {
        conversationId: conversationId,
        userId: userId,
      },
    });

    if (!membership) {
      return res.status(403).json({
        error: "You are not a member of this conversation",
      });
    }

    const messages = await prisma.message.findMany({
      where: {
        conversationId: conversationId,
      },
      orderBy:{
        createdAt: 'asc'
      },
      include: {
        sender:{
          select:{
            id: true,
            username: true,
            name: true,
          }
        }
      }
    })

    return res.status(200).json({
      messages: messages
    });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" + error });
  }
});

export default router;

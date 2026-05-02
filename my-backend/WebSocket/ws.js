import WebSocket, { WebSocketServer } from "ws";
import { redisPubSubClient, redisPublishClient } from "../redisClient.js";
import { validateMessage } from "../Schema/Message.Schema.js";
import { getPvtChannelId } from "../Helpers/PvtChannelId.js";
import { verifyToken } from "../utils/jwt.js";

export function setupWebSocketServer(server) {
  const wss = new WebSocketServer({
    server,
    path: "/ws",
  });

  // Subscribe to the channel
  redisPubSubClient.pSubscribe("chat:*", (message, channel) => {
    console.log(
      "Received Redis message on channel:",
      channel,
      "message:",
      message,
    );

    if (channel === "chat:global") {
      // Broadcast to all connected WebSocket clients
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(message);
        }
      });
    } else if (channel.startsWith("chat:private:")) {
      const [_chat, _private, user1, user2] = channel.split(":");
      wss.clients.forEach((client) => {
        if (
          client.readyState === WebSocket.OPEN &&
          (client.username === user1 || client.username === user2)
        ) {
          client.send(message);
        }
      });
    }
  });

  wss.on("connection", (ws, request) => {
    // 1. Extract token from query string ON CONNECTION
    const urlParams = new URLSearchParams(request.url.split("?")[1]);
    const token = urlParams.get("token");
    console.log("Extracted token from query params:", token);

    if (!token) {
      ws.close(4001, "Unauthorized: No token provided");
      return;
    }

    const decode = verifyToken(token, process.env.JWT_SECRET);
    if (!decode.valid) {
      ws.close(4002, "Invalid auth token");
      return;
    }
    ws.username = decode.data.username;
    ws.userId = decode.data.userId;
    console.log("WebSocket authenticated user:", ws.username);
    ws.on("message", (rawMsg) => {
      try {
        // this will be read as buffer we have to parse the json coming form FE
        const message = JSON.parse(rawMsg.toString());
        if (!message.type || !message.data) {
          throw new Error("Invalid message format");
        }

        // Validate message structure
        validateMessage(message);

        message.id = `msg_${Date.now()}`;
        message.timestamp = Date.now();

        if (message.type === "chat") {
          console.log(message);
          // Use the dedicated Redis publish client
          redisPublishClient.publish("chat:global", JSON.stringify(message));
        } else if (message.type === "private_message") {
          const { to, from, message: pvtMessage } = message.data;

          if (!to || !from || !pvtMessage) {
            throw new Error(
              "Missing 'to', 'from' or 'message' in private message is required",
            );
          }
          const channelId = getPvtChannelId(from, to);
          console.log(
            `Private message from ${from} to ${to} on channel ${channelId}`,
          );
          redisPublishClient.publish(channelId, JSON.stringify(message));
        }

        // REMOVED THIS SINCE WE MOVED TOWARDS THE TOKEN USER DETECTION ON CONNECTION
        // PREVIOUSLY WE WERE RELYING ON THE CLIENT TO SEND JOIN/LEAVE MESSAGES WITH USERNAME IN DATA, BUT NOW WE CAN DETECT USERNAME FROM TOKEN ON CONNECTION

        
        // else if (message.type === "join" || message.type === "leave") {
        //   ws.username = message.data.username || "Anonymous";

        //   // Create proper join message
        //   const joinMsg = {
        //     type: message.type,
        //     data: {
        //       username: ws.username,
        //     },
        //     id: message.id,
        //     timestamp: message.timestamp,
        //   };

        //   console.log(`User ${ws.username} message.type: ${message.type}`);
        //   redisPublishClient.publish("chat:global", JSON.stringify(joinMsg));
        // }
        else {
          throw new Error("Unknown message type : " + message.type);
        }
      } catch (err) {
        console.error("Error processing message:", err);
        ws.send(
          JSON.stringify({
            type: "error",
            data: { message: err.message },
            id: `msg_${Date.now()}`,
            timestamp: Date.now(),
          }),
        );
      }
    });

    ws.on("close", () => {
      console.log("WebSocket connection closed");

      if (ws.username) {
        const leaveMsg = {
          type: "leave",
          data: {
            username: ws.username,
          },
          id: `msg_${Date.now()}`,
          timestamp: Date.now(),
        };
        redisPublishClient.publish("chat:global", JSON.stringify(leaveMsg));
      }
    });
  });
}

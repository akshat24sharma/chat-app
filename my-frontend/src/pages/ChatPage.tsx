import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { API_BASE_URL, WS_BASE_URL } from "../config";
import "../styles/ChatPage.css";

interface ChatMessage {
  id: number;
  conversationId: number;
  userId: number;
  content: string;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
  username?: string;
  sender: {
    id: number;
    username: string;
    name: string;
  };
}

interface User {
  id: number;
  email: string;
  name: string;
  createdAt: string;
  sender: Sender;
}

interface Sender {
  id: number;
  name: string;
  username: string;
}

interface ConversationMember {
  id: number;
  userId: number;
  conversationId: number;
  joinedAt?: string;
  lastReadAt?: string | null;
  user: User;
}

interface Conversation {
  id: number;
  type: string;
  name?: string | null;
  createdAt?: string;
  members: ConversationMember[];
}

export function ChatPage() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const location = useLocation();
  const conversation = location.state?.conversation as Conversation | undefined;

  const selectedUser = useMemo(() => {
    if (!conversation || !user) {
      return null;
    }

    const targetMember = conversation.members.find(
      (member) => member.user.id !== user.id,
    );
    return targetMember?.user ?? null;
  }, [conversation, user]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageInput, setMessageInput] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const messageGroups = useMemo(() => {
    return messages.map((message) => {
      const isSelf = message.sender?.id === user?.id;
      return {
        ...message,
        variant: isSelf ? "self" : "other",
      };
    });
  }, [messages, user]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const connectWebSocket = useCallback(() => {
    const ws = new WebSocket(
      `${WS_BASE_URL}/ws?token=${localStorage.getItem("authToken")}`,
    );
    wsRef.current = ws;

    // ws.onopen = () => {
    //   setIsConnected(true);

    //   wsRef.current?.send(
    //     JSON.stringify({
    //       type: "join",
    //       data: {
    //         username: user?.username || user?.sender?.username || "Anonymous",
    //       },
    //     }),
    //   );
    // };

    ws.onmessage = (event) => {
      try {
        console.log(event, "on message event");
        const parsedMessage = JSON.parse(event.data);
        setMessages((prev) => [...prev, parsedMessage]);
      } catch (error) {
        console.error("Failed to parse message:", error);
        // const fallbackMessage: ChatMessage = {
        //   // type: "chat",
        //   // data: { message: event.data },
        //   // id: `fallback_${Date.now()}`,
        //   // timestamp: Date.now(),
        // };
        // setMessages((prev) => [...prev, fallbackMessage]);
      }
      setTimeout(scrollToBottom, 100);
    };

    ws.onclose = () => {
      setIsConnected(false);
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
      setIsConnected(false);
    };
  }, [scrollToBottom, user?.sender?.username]);

  const sendMessage = async () => {
    if (!messageInput.trim() || !conversationId) return;
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/conversations/${conversationId}/messages`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("authToken")}`,
          },
          body: JSON.stringify({ content: messageInput.trim() }),
        },
      );
      const data = await res.json();
      if (data.message) {
        // setMessages((prev) => [...prev, data.message]);
        setMessageInput("");
      }
    } catch (err) {
      console.error("Failed to send message:", err);
    }
  };

  const disconnectWebSocket = () => {
    if (wsRef.current) {
      wsRef.current.close();
    }
  };

  const handleGetInitMessages = async () => {
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/conversations/${conversationId}/messages`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("authToken")}`,
          },
        },
      );
      const data = await res.json();
      setMessages(data.messages || []);
    } catch (err) {
      console.error("Failed to fetch initial messages:", err);
    }
  };

  useEffect(() => {
    handleGetInitMessages();
  }, []);

  useEffect(() => {
    connectWebSocket();

    return () => {
      disconnectWebSocket();
    };
  }, [connectWebSocket]);

  if (!conversation || !selectedUser) {
    return (
      <div className="chat-shell">
        <div className="chat-frame">
          <aside className="chat-rail">
            <div className="chat-rail__brand">CH</div>
            <div className="chat-rail__meta">conversation</div>
          </aside>
          <main className="chat-main">
            <header className="chat-header">
              <div className="chat-header__identity">
                <div className="chat-header__avatar">?</div>
                <div className="chat-header__text">
                  <h1>Conversation unavailable</h1>
                  <p>
                    Open the chat from the users list so the conversation
                    context is available.
                  </p>
                </div>
              </div>
              <div className="chat-header__actions">
                <button
                  className="chat-back-button"
                  onClick={() => navigate("/users")}
                >
                  Back to users
                </button>
              </div>
            </header>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-shell">
      <div className="chat-frame">
        <aside className="chat-rail">
          <div className="chat-rail__brand">CH</div>
          <div className="chat-rail__meta">conversation</div>
        </aside>

        <main className="chat-main">
          <header className="chat-header">
            <div className="chat-header__identity">
              <div className="chat-header__avatar">
                {selectedUser.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="chat-header__text">
                <h1>{selectedUser.name}</h1>
                <p>
                  @{selectedUser?.sender?.username} • conversation #
                  {conversationId}
                </p>
              </div>
            </div>

            <div className="chat-header__actions">
              <button
                className="chat-back-button"
                onClick={() => navigate("/users")}
              >
                Back
              </button>
              <span
                className={`chat-status-pill${isConnected ? "" : " is-offline"}`}
              >
                {isConnected
                  ? `Online as ${user?.sender?.username}`
                  : "Socket offline"}
              </span>
              <button
                className={`chat-header__button${isConnected ? " is-secondary" : ""}`}
                onClick={isConnected ? disconnectWebSocket : connectWebSocket}
              >
                {isConnected ? "Disconnect" : "Reconnect"}
              </button>
            </div>
          </header>

          <section className="chat-thread">
            <div className="chat-thread__day">Today</div>

            {messageGroups.length === 0 ? (
              <div className="chat-empty">
                <div>
                  <p>No messages yet.</p>
                  <p>Start the conversation with {selectedUser.name}.</p>
                </div>
              </div>
            ) : (
              messageGroups.map((message, index) => (
                <div
                  key={message.id || index}
                  className={`chat-message is-${message.variant}`}
                >
                  <div className="chat-message__bubble">
                    <div className="chat-message__meta">
                      <span className="chat-message__author">
                        {message.sender?.name ||
                          message.sender?.username ||
                          "Unknown"}
                      </span>
                    </div>
                    <p className="chat-message__body">{message.content}</p>
                    <span className="chat-message__time">
                      {new Date(message.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </section>

          <footer className="chat-composer">
            <input
              type="text"
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder={`Message ${selectedUser.name}...`}
              className="chat-composer__field"
            />
            <button
              onClick={sendMessage}
              disabled={!isConnected || !messageInput.trim() || !selectedUser}
              className="chat-composer__button"
            >
              Send
            </button>
          </footer>
        </main>
      </div>
    </div>
  );
}

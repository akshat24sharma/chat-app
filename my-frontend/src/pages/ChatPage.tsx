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

    ws.onopen = () => {
      setIsConnected(true);
    };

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
  }, [scrollToBottom]);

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
            <div className="chat-rail__brand">
              <svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
            </div>
            <div className="chat-rail__meta">conversation</div>
          </aside>
          <main className="chat-main">
            <header className="chat-header">
              <div className="chat-header__left">
                <button
                  className="chat-icon-btn chat-icon-btn--ghost"
                  onClick={() => navigate("/users")}
                  aria-label="Back to users"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                </button>
                <div className="chat-header__identity">
                  <div className="chat-header__avatar">?</div>
                  <div className="chat-header__text">
                    <h1>Conversation unavailable</h1>
                    <p>Open chat from people list</p>
                  </div>
                </div>
              </div>

              <div className="chat-header__icon-actions">
                <button className="chat-icon-btn" type="button" aria-label="Search">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="11" cy="11" r="7" />
                    <path d="M20 20l-3.5-3.5" />
                  </svg>
                </button>
                <button className="chat-icon-btn" type="button" aria-label="More options">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="5" r="1.8" />
                    <circle cx="12" cy="12" r="1.8" />
                    <circle cx="12" cy="19" r="1.8" />
                  </svg>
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
          <div className="chat-rail__brand">
            <svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
          </div>
          <div className="chat-rail__meta">conversation</div>
        </aside>

        <main className="chat-main">
          <header className="chat-header">
            <div className="chat-header__left">
              <button
                className="chat-icon-btn chat-icon-btn--ghost"
                onClick={() => navigate("/users")}
                aria-label="Back to users"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>

              <div className="chat-header__identity">
                <div className="chat-header__avatar">
                  {selectedUser.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="chat-header__text">
                  <h1>{selectedUser.name}</h1>
                  <p>
                    @{selectedUser?.sender?.username} • {isConnected ? "Online" : "Offline"}
                  </p>
                </div>
              </div>
            </div>

            <div className="chat-header__icon-actions">
              <span
                className={`chat-status-pill${isConnected ? "" : " is-offline"}`}
              >
                {isConnected ? "ONLINE" : "OFFLINE"}
              </span>
              <button
                className="chat-icon-btn"
                type="button"
                aria-label="Search"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
              </button>
              <button
                className="chat-icon-btn"
                type="button"
                aria-label="Connection"
                onClick={isConnected ? disconnectWebSocket : connectWebSocket}
                title={isConnected ? "Disconnect" : "Reconnect"}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 10a15 15 0 0 1 18 0" />
                  <path d="M6 14a10.5 10.5 0 0 1 12 0" />
                  <path d="M9.5 18a6 6 0 0 1 5 0" />
                  <circle cx="12" cy="20" r="1.2" />
                </svg>
              </button>
              <button className="chat-icon-btn" type="button" aria-label="More options">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="5" r="1.8" />
                  <circle cx="12" cy="12" r="1.8" />
                  <circle cx="12" cy="19" r="1.8" />
                </svg>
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

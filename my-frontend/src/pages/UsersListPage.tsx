import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { API_BASE_URL } from "../config";
import "../styles/UsersListPage.css";

interface User {
  id: number;
  email: string;
  username: string;
  name: string;
  createdAt: string;
}

export function UsersListPage() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`${API_BASE_URL}/api/users`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch users: ${response.statusText}`);
        }

        const data = await response.json();
        setUsers(data.users || []);
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Unknown error";
        setError(errorMessage);
        console.error("Error fetching users:", err);
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchUsers();
    }
  }, [token]);

  const handleSelectUser = async (userId: number) => {
    try {
      const conversation = await fetch(
        `${API_BASE_URL}/api/conversations/private`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            targetUserId: userId,
          }),
        },
      );
      const responseData = await conversation.json();
      const conversationData = responseData.conversation;
      console.log(conversationData);
      if (conversationData && conversationData?.id) {
        navigate(`/conversations/${conversationData.id}`, {
          state: {
            conversation: conversationData
          }
        });
      }
    } catch (err) {
      console.error("Error creating conversation:", err);
      alert("Failed to create conversation. Please try again.");
      return;
    }
  };

  return (
    <div className="users-list-container">
      <div className="users-list-content">
        {/* Top bar */}
        <div className="users-list-topbar">
          <div className="users-list-brand">
            <div className="users-list-brand__mark">
              <svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
            </div>
            <span className="users-list-brand__name">Whisper</span>
          </div>
          <div className="users-list-actions">
            <button className="users-list-icon-btn" type="button" aria-label="Search">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
            </button>
            <button className="users-list-icon-btn" type="button" aria-label="Menu">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="5" r="1.8" />
                <circle cx="12" cy="12" r="1.8" />
                <circle cx="12" cy="19" r="1.8" />
              </svg>
            </button>
          </div>
        </div>

        <div className="users-list-tabs" role="tablist" aria-label="Conversation categories">
          <button type="button" className="users-list-tab">Chats</button>
          <button type="button" className="users-list-tab is-active">People</button>
          <button type="button" className="users-list-tab">Archive</button>
        </div>

        {/* Section label */}
        <div className="users-list-section">
          <h1>Recent Contacts</h1>
          {user && (
            <span className="current-user">
              {user?.sender?.username || user?.username || user?.name}
            </span>
          )}
        </div>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {loading ? (
          <div className="loading">Loading…</div>
        ) : users.length === 0 ? (
          <div className="no-users">No other users yet.</div>
        ) : (
          <div className="users-grid">
            {users.map((listedUser) => (
              <button
                key={listedUser.id}
                type="button"
                className="user-card"
                onClick={() => handleSelectUser(listedUser.id)}
              >
                <div className="user-avatar">{listedUser.name.slice(0, 1).toUpperCase()}</div>
                <div className="user-info">
                  <h3>{listedUser.name}</h3>
                  <p className="username">@{listedUser.username}</p>
                  <p className="email">{listedUser.email}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

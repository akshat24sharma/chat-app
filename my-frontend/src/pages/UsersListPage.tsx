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
        <h1>Chats</h1>
        <p className="current-user">
          Logged in as <strong>{user?.sender?.username}</strong>
        </p>

        {error && (
          <div className="error-message">
            <p>Error: {error}</p>
          </div>
        )}

        {loading ? (
          <div className="loading">
            <p>Loading users...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="no-users">
            <p>No other users available.</p>
          </div>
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

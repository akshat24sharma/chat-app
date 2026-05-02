import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  // Get auth functions from context
  const { login, isLoading, error } = useAuth();
  const navigate = useNavigate();

  // Form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Validate inputs
    if (!email || !password) {
      setFormError('Please fill in all fields');
      return;
    }

    try {
      // Call login function from auth context
      await login(email, password);
      // If successful, navigate to users list
      navigate('/users');
    } catch (err) {
      // Error is handled by context, but we can show it here too
      const errorMessage = err instanceof Error ? err.message : 'Login failed';
      setFormError(errorMessage);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1>Login to Chat</h1>

        <form onSubmit={handleSubmit} style={styles.form}>
          {/* Email input */}
          <div style={styles.formGroup}>
            <label htmlFor="email">Email:</label>
            <input
              id="email"
              type="email"
              placeholder="john@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              style={styles.input}
            />
          </div>

          {/* Password input */}
          <div style={styles.formGroup}>
            <label htmlFor="password">Password:</label>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              style={styles.input}
            />
          </div>

          {/* Display errors */}
          {(formError || error) && (
            <div style={styles.error}>
              {formError || error}
            </div>
          )}

          {/* Submit button */}
          <button
            type="submit"
            disabled={isLoading}
            style={{
              ...styles.button,
              opacity: isLoading ? 0.6 : 1,
              cursor: isLoading ? 'not-allowed' : 'pointer',
            }}
          >
            {isLoading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        {/* Switch to register */}
        <div style={styles.switchAuth}>
          Don't have an account?{' '}
          <button
            onClick={() => navigate('/register')}
            style={styles.linkButton}
          >
            Register here
          </button>
        </div>
      </div>
    </div>
  );
}

// Styles (we can improve this later with CSS or Tailwind)
const styles = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    backgroundColor: '#f5f5f5',
  } as React.CSSProperties,
  
  card: {
    backgroundColor: 'white',
    padding: '40px',
    borderRadius: '8px',
    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.1)',
    width: '100%',
    maxWidth: '400px',
  } as React.CSSProperties,

  form: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '20px',
  },

  formGroup: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '8px',
  },

  input: {
    padding: '10px 12px',
    border: '1px solid #ddd',
    borderRadius: '4px',
    fontSize: '14px',
    fontFamily: 'inherit',
  } as React.CSSProperties,

  button: {
    padding: '12px',
    backgroundColor: '#007bff',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
  } as React.CSSProperties,

  error: {
    padding: '12px',
    backgroundColor: '#f8d7da',
    color: '#721c24',
    borderRadius: '4px',
    fontSize: '14px',
  } as React.CSSProperties,

  switchAuth: {
    textAlign: 'center' as const,
    marginTop: '20px',
    fontSize: '14px',
  },

  linkButton: {
    background: 'none',
    border: 'none',
    color: '#007bff',
    cursor: 'pointer',
    textDecoration: 'underline',
    fontSize: 'inherit',
  } as React.CSSProperties,
};

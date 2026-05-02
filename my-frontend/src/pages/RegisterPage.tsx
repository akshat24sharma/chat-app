import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
  // Get auth functions from context
  const { register, isLoading, error } = useAuth();
  const navigate = useNavigate();

  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Validate inputs
    if (!name || !email || !username || !password || !confirmPassword) {
      setFormError('Please fill in all fields');
      return;
    }

    // Validate password match
    if (password !== confirmPassword) {
      setFormError('Passwords do not match');
      return;
    }

    // Validate password length
    if (password.length < 6) {
      setFormError('Password must be at least 6 characters');
      return;
    }

    try {
      // Call register function from auth context
      await register(email, username, name, password);
      // If successful, navigate to users list
      navigate('/users');
    } catch (err) {
      // Error is handled by context, but we can show it here too
      const errorMessage = err instanceof Error ? err.message : 'Registration failed';
      setFormError(errorMessage);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1>Create Account</h1>

        <form onSubmit={handleSubmit} style={styles.form}>
          {/* Full name input */}
          <div style={styles.formGroup}>
            <label htmlFor="name">Full Name:</label>
            <input
              id="name"
              type="text"
              placeholder="John Doe"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isLoading}
              style={styles.input}
            />
          </div>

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

          {/* Username input */}
          <div style={styles.formGroup}>
            <label htmlFor="username">Username:</label>
            <input
              id="username"
              type="text"
              placeholder="johndoe"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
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
              placeholder="Enter a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              style={styles.input}
            />
          </div>

          {/* Confirm password input */}
          <div style={styles.formGroup}>
            <label htmlFor="confirmPassword">Confirm Password:</label>
            <input
              id="confirmPassword"
              type="password"
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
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
            {isLoading ? 'Creating account...' : 'Register'}
          </button>
        </form>

        {/* Switch to login */}
        <div style={styles.switchAuth}>
          Already have an account?{' '}
          <button
            onClick={() => navigate('/login')}
            style={styles.linkButton}
          >
            Login here
          </button>
        </div>
      </div>
    </div>
  );
}

// Styles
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
    gap: '15px',
  },

  formGroup: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '6px',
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
    backgroundColor: '#28a745',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
    marginTop: '10px',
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
    color: '#28a745',
    cursor: 'pointer',
    textDecoration: 'underline',
    fontSize: 'inherit',
  } as React.CSSProperties,
};

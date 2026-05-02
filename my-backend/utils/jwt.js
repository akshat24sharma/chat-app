import jwt from 'jsonwebtoken';

// Function to create (sign) a JWT token when user logs in
export function signToken(userId, email, username) {
  // jwt.sign() creates a token with the given data
  // First argument: payload (data to include in token)
  // Second argument: secret key (from .env file)
  // Third argument: options (like expiration time)
  
  const token = jwt.sign(
    {
      // This is the data stored INSIDE the token
      userId: userId,
      email: email,
      username: username,
    },
    process.env.JWT_SECRET, // Secret key to sign the token
    {
      expiresIn: '7d' // Token expires in 7 days
    }
  );

  return token;
}

// Function to verify (decode) a JWT token when user sends request
export function verifyToken(token) {
  try {
    // jwt.verify() checks if token is valid and hasn't expired
    // First argument: token to verify
    // Second argument: same secret key used to sign it
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // If verification succeeds, return the decoded data
    return {
      valid: true,
      data: decoded
    };
  } catch (error) {
    // If verification fails, return error
    return {
      valid: false,
      error: error.message
    };
  }
}

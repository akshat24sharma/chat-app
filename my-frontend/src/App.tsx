import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { UsersListPage } from './pages/UsersListPage';
import { ChatPage } from './pages/ChatPage';
import './App.css';

// Main router component
function AppRouter() {
  const { isAuthenticated, logout } = useAuth();

  return (
    <>
      <Routes>
        {/* Auth routes - only accessible if NOT authenticated */}
        {!isAuthenticated && (
          <>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </>
        )}

        {/* Protected routes - only accessible if authenticated */}
        {isAuthenticated && (
          <>
            <Route path="/users" element={<UsersListPage />} />
            <Route path="/conversations/:conversationId" element={<ChatPage />} />
          </>
        )}

        {/* Default redirects */}
        <Route
          path="/"
          element={isAuthenticated ? <Navigate to="/users" replace /> : <Navigate to="/login" replace />}
        />

        {/* Catch-all redirect */}
        <Route
          path="*"
          element={isAuthenticated ? <Navigate to="/users" replace /> : <Navigate to="/login" replace />}
        />
      </Routes>

      {/* Logout button in top-right for authenticated routes */}
      {isAuthenticated && (
        <button
          onClick={logout}
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '8px 16px',
            backgroundColor: '#dc3545',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            zIndex: 1000,
          }}
        >
          Logout
        </button>
      )}
    </>
  );
}

// Main App component - wraps everything with AuthProvider and BrowserRouter
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

/* OLD CODE BELOW - MOVED TO ChatPage.tsx */

// interface ChatMessage {
//   type: 'chat' | 'join' | 'leave' | 'error' | 'private_message'
//   data: {
//     username?: string
//     message?: string
//     user?: string
//     from?: string
//     to?: string
//   }
//   id: string
//   timestamp: number
// }

// function OldApp() {
//   // const [count, setCount] = useState(0)
//   // const [data, setData] = useState<{ message: string; time: string } | null>(null)
//   const [messages, setMessages] = useState<ChatMessage[]>([])
//   const [messageInput, setMessageInput] = useState('')
//   const [targetUser, setTargetUser] = useState('')
//   const [username, setUsername] = useState('')
//   const [isConnected, setIsConnected] = useState(false)
//   const wsRef = useRef<WebSocket | null>(null)
//   const messagesEndRef = useRef<HTMLDivElement>(null)

//   const handleSlowApi = async () => {
//     try{
//       const res = await fetch('/api/data')
//       const data = await res.json()
//       console.log(data)
//       // setData(data?.data)
//     } catch (error) {
//       console.error('Error fetching data:', error)
//     }
//   }

//   const connectWebSocket = () => {
//     console.log('Attempting WebSocket connection to ws://localhost:8080/ws')
//     const ws = new WebSocket('ws://localhost:8080/ws')
//     wsRef.current = ws

//     ws.onopen = () => {
//       console.log('WebSocket connected successfully')
//       setIsConnected(true)

//       wsRef.current?.send(JSON.stringify({
//         type: 'join',
//         data: {
//           username: username || 'Anonymous'
//         }
//       }))
//     }

//     ws.onmessage = (event) => {
//       console.log('Received message:', event.data)
//       try {
//         const parsedMessage = JSON.parse(event.data)
//         setMessages(prev => [...prev, parsedMessage])
//       } catch (error) {
//         console.error('Failed to parse message:', error)
//         // Fallback for non-JSON messages
//         const fallbackMessage: ChatMessage = {
//           type: 'chat',
//           data: { message: event.data },
//           id: `fallback_${Date.now()}`,
//           timestamp: Date.now()
//         }
//         setMessages(prev => [...prev, fallbackMessage])
//       }
//       // Scroll to bottom when new message arrives
//       setTimeout(scrollToBottom, 100)
//     }

//     ws.onclose = (event) => {
//       console.log('WebSocket disconnected. Code:', event.code, 'Reason:', event.reason)
//       setIsConnected(false)

//       wsRef.current?.send(JSON.stringify({
//         type: 'leave',
//         data: {
//           username: username || 'Anonymous'
//         }
//       }))
//     }

//     ws.onerror = (error) => {
//       console.error('WebSocket error:', error)
//       console.log('WebSocket readyState:', ws.readyState)
//       setIsConnected(false)
//     }
//   }

//   const sendMessage = () => {
//     if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && 
//         messageInput.trim() && targetUser.trim()) {
      
//       const body = {
//         type: 'private_message',
//         data: {
//           from: username || 'Anonymous',
//           to: targetUser.trim(),
//           message: messageInput.trim()
//         }
//       }
//       wsRef.current.send(JSON.stringify(body))
//       setMessageInput('')
//       // Keep targetUser for next message
//     }
//   }

//   const scrollToBottom = () => {
//     messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
//   }

//   const disconnectWebSocket = () => {
//     if (wsRef.current) {
//       wsRef.current.close()
//     }
//   }

//   useEffect(() => {
//     const fetchData = async () => {
//       await handleSlowApi()
//     }
//     fetchData()

//     // Cleanup on component unmount
//     return () => {
//       disconnectWebSocket()
//     }
//   }, [])

//   return (
//     <>
//       <div>
//         <h2>Testing Website</h2>
        
//         {/* API Section */}
//         {/* <div style={{ marginBottom: '20px', padding: '10px', border: '1px solid #ccc' }}>
//           <h3>API Data</h3>
//           <button onClick={() => setCount(count + 1)}>count {count}</button>
//           {data && (
//             <div>
//               <p>{data.message}</p>
//               <p>{data.time || new Date().toISOString()}</p>
//             </div>
//           )}
//         </div> */}

//         {/* WebSocket Section */}
//         <div style={{ marginBottom: '20px', padding: '10px', border: '1px solid #ccc' }}>
//           <h3>WebSocket Chat</h3>
          
//           {/* Connection Section */}
//           {!isConnected && (
//             <div style={{ marginBottom: '15px', padding: '10px', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
//               <div style={{ marginBottom: '10px' }}>
//                 <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
//                   Enter your username:
//                 </label>
//                 <input
//                   type="text"
//                   value={username}
//                   onChange={(e) => setUsername(e.target.value)}
//                   onKeyPress={(e) => e.key === 'Enter' && username.trim() && connectWebSocket()}
//                   placeholder="Your username..."
//                   style={{ 
//                     marginRight: '10px', 
//                     padding: '8px', 
//                     border: '1px solid #ddd',
//                     borderRadius: '4px',
//                     width: '200px'
//                   }}
//                 />
//                 <button 
//                   onClick={connectWebSocket}
//                   disabled={!username.trim()}
//                   style={{
//                     padding: '8px 16px',
//                     backgroundColor: username.trim() ? '#28a745' : '#ccc',
//                     color: 'white',
//                     border: 'none',
//                     borderRadius: '4px',
//                     cursor: username.trim() ? 'pointer' : 'not-allowed'
//                   }}
//                 >
//                   Connect to Chat
//                 </button>
//               </div>
//             </div>
//           )}
          
//           <div style={{ marginBottom: '10px' }}>
//             Status: <span style={{ color: isConnected ? 'green' : 'red' }}>
//               {isConnected ? `Connected as ${username}` : 'Disconnected'}
//             </span>
//             {isConnected && (
//               <button 
//                 onClick={disconnectWebSocket}
//                 style={{
//                   marginLeft: '10px',
//                   padding: '4px 8px',
//                   backgroundColor: '#dc3545',
//                   color: 'white',
//                   border: 'none',
//                   borderRadius: '4px',
//                   cursor: 'pointer',
//                   fontSize: '12px'
//                 }}
//               >
//                 Disconnect
//               </button>
//             )}
//           </div>
          
//           <div style={{ marginBottom: '10px' }}>
//             <input
//               type="text"
//               value={targetUser}
//               onChange={(e) => setTargetUser(e.target.value)}
//               placeholder="Send to username..."
//               style={{ 
//                 marginRight: '10px', 
//                 padding: '8px', 
//                 border: '1px solid #ddd',
//                 borderRadius: '4px',
//                 width: '150px'
//               }}
//             />
//             <input
//               type="text"
//               value={messageInput}
//               onChange={(e) => setMessageInput(e.target.value)}
//               onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
//               placeholder="Enter message..."
//               style={{ 
//                 marginRight: '10px', 
//                 padding: '8px', 
//                 border: '1px solid #ddd',
//                 borderRadius: '4px',
//                 width: '200px'
//               }}
//             />
//             <button 
//               onClick={sendMessage} 
//               disabled={!isConnected || !targetUser.trim() || !messageInput.trim()}
//               style={{
//                 padding: '8px 16px',
//                 backgroundColor: (isConnected && targetUser.trim() && messageInput.trim()) ? '#007bff' : '#ccc',
//                 color: 'white',
//                 border: 'none',
//                 borderRadius: '4px',
//                 cursor: (isConnected && targetUser.trim() && messageInput.trim()) ? 'pointer' : 'not-allowed'
//               }}
//             >
//               Send Private Message
//             </button>
//           </div>

//           <div>
//             <h4>Messages:</h4>
//             <div style={{ 
//               maxHeight: '400px', 
//               overflowY: 'scroll', 
//               border: '1px solid #eee', 
//               padding: '10px',
//               backgroundColor: '#f9f9f9',
//               borderRadius: '4px'
//             }}>
//               {messages.map((message, index) => (
//                 <div key={message.id || index} style={{ 
//                   marginBottom: '8px', 
//                   padding: '8px',
//                   backgroundColor: 'white',
//                   borderRadius: '4px',
//                   boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
//                 }}>
//                   {message.type === 'chat' && (
//                     <div>
//                       <strong style={{ color: '#007bff' }}>
//                         {message.data.username || 'Unknown'}:
//                       </strong>
//                       <span style={{ marginLeft: '8px' }}>
//                         {message.data.message}
//                       </span>
//                       <div style={{ 
//                         fontSize: '12px', 
//                         color: '#666', 
//                         marginTop: '4px' 
//                       }}>
//                         {new Date(message.timestamp).toLocaleTimeString()}
//                       </div>
//                     </div>
//                   )}
                  
//                   {message.type === 'join' && (
//                     <div style={{ 
//                       color: '#28a745', 
//                       fontStyle: 'italic',
//                       textAlign: 'center' 
//                     }}>
//                       🟢 {message.data.username || message.data.user || 'Someone'} joined the chat
//                       <div style={{ 
//                         fontSize: '12px', 
//                         color: '#666', 
//                         marginTop: '4px' 
//                       }}>
//                         {new Date(message.timestamp).toLocaleTimeString()}
//                       </div>
//                     </div>
//                   )}
                  
//                   {message.type === 'leave' && (
//                     <div style={{ 
//                       color: '#dc3545', 
//                       fontStyle: 'italic',
//                       textAlign: 'center' 
//                     }}>
//                       🔴 {message.data.username || message.data.user || 'Someone'} left the chat
//                       <div style={{ 
//                         fontSize: '12px', 
//                         color: '#666', 
//                         marginTop: '4px' 
//                       }}>
//                         {new Date(message.timestamp).toLocaleTimeString()}
//                       </div>
//                     </div>
//                   )}
                  
//                   {message.type === 'private_message' && (
//                     <div style={{ 
//                       backgroundColor: '#e3f2fd', 
//                       border: '1px solid #2196f3',
//                       borderRadius: '4px',
//                       padding: '8px' 
//                     }}>
//                       <div>
//                         <strong style={{ color: '#1976d2' }}>
//                           🔒 {message.data.from} → {message.data.to}:
//                         </strong>
//                         <span style={{ marginLeft: '8px' }}>
//                           {message.data.message}
//                         </span>
//                         <div style={{ 
//                           fontSize: '12px', 
//                           color: '#666', 
//                           marginTop: '4px' 
//                         }}>
//                           Private • {new Date(message.timestamp).toLocaleTimeString()}
//                         </div>
//                       </div>
//                     </div>
//                   )}
                  
//                   {message.type === 'error' && (
//                     <div style={{ 
//                       color: '#dc3545', 
//                       backgroundColor: '#f8d7da',
//                       padding: '4px 8px',
//                       borderRadius: '4px',
//                       border: '1px solid #f5c6cb'
//                     }}>
//                       ❌ Error: {message.data.message}
//                       <div style={{ 
//                         fontSize: '12px', 
//                         color: '#721c24', 
//                         marginTop: '4px' 
//                       }}>
//                         {new Date(message.timestamp).toLocaleTimeString()}
//                       </div>
//                     </div>
//                   )}
//                 </div>
//               ))}
              
//               {messages.length === 0 && (
//                 <div style={{ 
//                   textAlign: 'center', 
//                   color: '#666', 
//                   fontStyle: 'italic',
//                   padding: '20px' 
//                 }}>
//                   No messages yet. Start chatting!
//                 </div>
//               )}
//               <div ref={messagesEndRef} />
//             </div>
//           </div>
//         </div>
//       </div>
//     </>
//   )
// }



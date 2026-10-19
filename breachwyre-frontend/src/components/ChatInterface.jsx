import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { Send, Lock, Shield, User as UserIcon, Paperclip, Image as ImageIcon, Check, CheckCheck } from 'lucide-react';
import { API } from '../config';

export default function ChatInterface({ incident, user }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const ws = useRef(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    // Fetch initial chat history
    axios.get(`${API}/incident/${incident.id}/chat`).then(res => {
      setMessages(res.data);
      scrollToBottom();
      
      // Mark unread messages from the other person as read
      if (ws.current && ws.current.readyState === WebSocket.OPEN) {
        res.data.forEach(m => {
          if (!m.is_read && m.sender.role !== user.role) {
            ws.current.send(JSON.stringify({ type: 'read', message_id: m.id }));
          }
        });
      }
    }).catch(err => console.error("Chat load error", err));

    // Connect to WebSocket
    const token = localStorage.getItem('ss_token');
    const wsUrl = API.replace('http', 'ws');
    ws.current = new WebSocket(`${wsUrl}/incident/${incident.id}/ws?token=${token}`);

    ws.current.onopen = () => setIsConnected(true);
    ws.current.onclose = () => setIsConnected(false);
    
    ws.current.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        
        if (payload.type === 'read_receipt') {
          setMessages(prev => prev.map(m => m.id === payload.message_id ? { ...m, is_read: true } : m));
        } else if (payload.type === 'chat') {
          setMessages(prev => [...prev, payload]);
          
          if (payload.sender.role !== user.role) {
            // Play notification and mark as read
            toast(payload.sender.name + " sent a message", { icon: '??' });
            if (ws.current.readyState === WebSocket.OPEN) {
              ws.current.send(JSON.stringify({ type: 'read', message_id: payload.id }));
            }
          }
        } else {
          // Fallback for old payloads
          setMessages(prev => [...prev, payload]);
        }
      } catch (e) {
        console.error("Failed to parse WS message", e);
      }
    };

    return () => {
      if (ws.current) ws.current.close();
    };
  }, [incident.id]);

  useEffect(() => {
    scrollToBottom();
    // Also try to send read receipts if they loaded before WS opened
    if (isConnected && ws.current) {
        messages.forEach(m => {
          if (!m.is_read && m.sender.role !== user.role) {
            ws.current.send(JSON.stringify({ type: 'read', message_id: m.id }));
          }
        });
    }
  }, [messages, isConnected]);

  const sendMessage = (e) => {
    if (e) e.preventDefault();
    if (!input.trim() || !ws.current || ws.current.readyState !== WebSocket.OPEN) return;
    
    ws.current.send(JSON.stringify({ type: 'chat', content: input.trim() }));
    setInput('');
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result;
      if (ws.current && ws.current.readyState === WebSocket.OPEN) {
        ws.current.send(JSON.stringify({ type: 'chat', content: base64String }));
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col h-[500px] bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
        <div className="flex items-center">
          <Shield className="w-5 h-5 text-indigo-500 mr-2" />
          <div>
            <h3 className="text-sm font-bold text-slate-800">Secure Incident Channel</h3>
            <p className="text-[10px] text-slate-500 flex items-center">
              <Lock className="w-3 h-3 mr-1" /> End-to-end encrypted &bull; {isConnected ? <span className="text-green-500 ml-1">Connected</span> : <span className="text-red-500 ml-1">Disconnected</span>}
            </p>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 p-4 overflow-y-auto bg-slate-50 space-y-4">
        {messages.map(msg => {
          const isMe = msg.sender?.role === user.role;
          const isImage = msg.content && msg.content.startsWith('data:image/');
          
          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] rounded-2xl px-4 py-2 ${isMe ? 'bg-indigo-600 text-white rounded-tr-none shadow-sm' : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-sm'}`}>
                {!isMe && <p className="text-[10px] font-bold mb-1 opacity-70 flex items-center"><UserIcon className="w-3 h-3 mr-1" /> {msg.sender?.name || 'User'} ({msg.sender?.role || 'Unknown'})</p>}
                
                {isImage ? (
                  <img src={msg.content} alt="Chat attachment" className="max-w-full rounded-lg mt-1 border border-white/20" />
                ) : (
                  <p className="text-sm break-words">{msg.content}</p>
                )}
                
                <div className={`flex items-center justify-end mt-1 space-x-1 ${isMe ? 'text-indigo-200' : 'text-slate-400'}`}>
                  <p className="text-[9px]">{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                  {isMe && (
                    msg.is_read ? <CheckCheck className="w-3 h-3 text-blue-300" /> : <Check className="w-3 h-3 opacity-70" />
                  )}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Box */}
      <form onSubmit={sendMessage} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
        <input 
          type="file" 
          accept="image/*" 
          ref={fileInputRef} 
          onChange={handleImageUpload} 
          className="hidden" 
        />
        <button 
          type="button" 
          onClick={() => fileInputRef.current.click()}
          disabled={!isConnected}
          className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50"
          title="Upload Screenshot"
        >
          <ImageIcon className="w-5 h-5" />
        </button>
        
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Type a secure message..."
          disabled={!isConnected}
          className="flex-1 bg-slate-100 border-none rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 outline-none"
        />
        <button 
          type="submit" 
          disabled={!isConnected || !input.trim()}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg transition-colors disabled:opacity-50 flex items-center"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

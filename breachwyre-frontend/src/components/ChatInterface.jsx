import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { Send, Lock, Shield, User as UserIcon, Image as ImageIcon, Check, CheckCheck } from 'lucide-react';
import { API } from '../config';

const SAFE_IMAGE_PREFIXES = [
  'data:image/png;',
  'data:image/jpeg;',
  'data:image/jpg;',
  'data:image/webp;',
  'data:image/gif;',
];

export default function ChatInterface({ incident, user }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const ws = useRef(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    axios
      .get(`${API}/incident/${incident.id}/chat`)
      .then((res) => {
        setMessages(res.data);
        scrollToBottom();
      })
      .catch((err) => console.error('Chat load error', err));

    const token = localStorage.getItem('ss_token');
    const wsUrl = API.replace('http', 'ws');
    ws.current = new WebSocket(`${wsUrl}/incident/${incident.id}/ws?token=${token}`);

    ws.current.onopen = () => setIsConnected(true);
    ws.current.onclose = () => setIsConnected(false);

    ws.current.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.type === 'read_receipt') {
          setMessages((prev) => prev.map((m) => (m.id === payload.message_id ? { ...m, is_read: true } : m)));
        } else if (payload.type === 'chat') {
          setMessages((prev) => [...prev, payload]);
          if (payload.sender?.role !== user.role) {
            toast(`${payload.sender?.name || 'Team'} sent a message`);
            if (ws.current?.readyState === WebSocket.OPEN) {
              ws.current.send(JSON.stringify({ type: 'read', message_id: payload.id }));
            }
          }
        }
      } catch (e) {
        console.error('Failed to parse WS message', e);
      }
    };

    return () => {
      if (ws.current) ws.current.close();
    };
  }, [incident.id, user.role]);

  useEffect(() => {
    scrollToBottom();
    if (isConnected && ws.current?.readyState === WebSocket.OPEN) {
      messages.forEach((m) => {
        if (!m.is_read && m.sender?.role !== user.role) {
          ws.current.send(JSON.stringify({ type: 'read', message_id: m.id }));
        }
      });
    }
  }, [messages, isConnected, user.role]);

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
      if (ws.current?.readyState === WebSocket.OPEN) {
        ws.current.send(JSON.stringify({ type: 'chat', content: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col h-[440px] bg-white rounded-xl border border-zinc-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Shield className="w-4 h-4 text-emerald-600" />
          <div>
            <h3 className="text-sm font-semibold text-zinc-900">Case Discussion Channel</h3>
            <p className="text-[11px] text-zinc-500 flex items-center gap-1">
              <Lock className="w-3 h-3" /> Private WebSocket room &bull;{' '}
              {isConnected ? (
                <span className="text-emerald-600 font-medium">Live</span>
              ) : (
                <span className="text-amber-600">Connecting...</span>
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 p-4 overflow-y-auto bg-slate-50/60 space-y-3">
        {messages.length === 0 && (
          <p className="text-xs text-zinc-400 text-center py-8">
            No messages yet. Say hello or share screenshots with your assigned specialist.
          </p>
        )}
        {messages.map((msg) => {
          const isMe = msg.sender?.role === user.role;
          const isImage =
            msg.content && SAFE_IMAGE_PREFIXES.some((prefix) => msg.content.toLowerCase().startsWith(prefix));
          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[78%] rounded-2xl px-4 py-2.5 ${
                  isMe
                    ? 'bg-zinc-950 text-white rounded-tr-sm'
                    : 'bg-white border border-zinc-200 text-zinc-800 rounded-tl-sm'
                }`}
              >
                {!isMe && (
                  <p className="text-[10px] font-semibold mb-1 text-emerald-700 flex items-center gap-1">
                    <UserIcon className="w-3 h-3" /> {msg.sender?.name || 'Team Member'}
                  </p>
                )}

                {isImage ? (
                  <img src={msg.content} alt="Attachment" className="max-w-full rounded-lg mt-1 border border-zinc-200" />
                ) : (
                  <p className="text-sm break-words">{msg.content}</p>
                )}

                <div className={`flex items-center justify-end mt-1 gap-1 ${isMe ? 'text-zinc-400' : 'text-zinc-400'}`}>
                  <p className="text-[10px]">
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                  {isMe && (msg.is_read ? <CheckCheck className="w-3 h-3 text-emerald-400" /> : <Check className="w-3 h-3" />)}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={sendMessage} className="p-3 bg-white border-t border-zinc-200 flex items-center gap-2">
        <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageUpload} className="hidden" />
        <button
          type="button"
          onClick={() => fileInputRef.current.click()}
          disabled={!isConnected}
          className="p-2 text-zinc-400 hover:text-emerald-700 hover:bg-zinc-100 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
          title="Share Screenshot"
        >
          <ImageIcon className="w-4 h-4" />
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Write a message to your team..."
          disabled={!isConnected}
          className="flex-1 bg-slate-100 rounded-lg px-3.5 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!isConnected || !input.trim()}
          className="bg-zinc-950 hover:bg-zinc-800 text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-40 flex items-center cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { Send, Lock, User as UserIcon, Image as ImageIcon, Check, CheckCheck } from 'lucide-react';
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
  const [status, setStatus] = useState('connecting'); // connecting | live | reconnecting
  const [sending, setSending] = useState(false);

  const ws = useRef(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const reconnectTimer = useRef(null);
  const heartbeatTimer = useRef(null);
  const attempts = useRef(0);
  const unmounted = useRef(false);
  const lastSeqRef = useRef(0);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const mergeMessage = useCallback((incoming) => {
    if (!incoming || !incoming.id) return;
    if (typeof incoming.seq === 'number' && incoming.seq > lastSeqRef.current) {
      lastSeqRef.current = incoming.seq;
    }
    setMessages((prev) => {
      if (prev.some((m) => m.id === incoming.id)) return prev;
      return [...prev, incoming];
    });
  }, []);

  const markReadOverWs = useCallback(
    (msgList) => {
      if (!ws.current || ws.current.readyState !== WebSocket.OPEN) return;
      msgList.forEach((m) => {
        if (!m.is_read && m.sender?.id && m.sender.id !== user.id) {
          ws.current.send(JSON.stringify({ type: 'read', message_id: m.id }));
        }
      });
    },
    [user.id]
  );

  useEffect(() => {
    unmounted.current = false;

    const fetchHistory = async () => {
      try {
        const res = await axios.get(`${API}/cases/${incident.id}/messages`);
        const data = Array.isArray(res.data) ? res.data : [];
        const maxSeq = data.reduce((acc, m) => (typeof m.seq === 'number' && m.seq > acc ? m.seq : acc), 0);
        lastSeqRef.current = maxSeq;
        setMessages(data);
        setTimeout(scrollToBottom, 50);
      } catch (err) {
        console.error('Chat load error', err);
      }
    };

    const connectWs = () => {
      if (unmounted.current) return;
      const token = localStorage.getItem('ss_token');
      if (!token) return;

      const wsBase = API.replace(/^http/i, 'ws');
      const socket = new WebSocket(
        `${wsBase}/cases/${incident.id}/ws?token=${encodeURIComponent(token)}&last_seq=${lastSeqRef.current}`
      );
      ws.current = socket;

      socket.onopen = () => {
        attempts.current = 0;
        setStatus('live');
        clearInterval(heartbeatTimer.current);
        heartbeatTimer.current = setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: 'ping' }));
          }
        }, 25000);
      };

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'pong') return;
          if (payload.type === 'read_receipt') {
            setMessages((prev) =>
              prev.map((m) => (m.id === payload.message_id ? { ...m, is_read: true } : m))
            );
          } else if (payload.type === 'chat') {
            mergeMessage(payload);
            if (payload.sender?.id && payload.sender.id !== user.id) {
              if (socket.readyState === WebSocket.OPEN) {
                socket.send(JSON.stringify({ type: 'read', message_id: payload.id }));
              }
            }
          }
        } catch (err) {
          console.error('WebSocket message parse error', err);
        }
      };

      socket.onclose = () => {
        clearInterval(heartbeatTimer.current);
        if (unmounted.current) return;
        setStatus('reconnecting');
        const delay = Math.min(10000, 1000 * Math.pow(2, attempts.current));
        attempts.current += 1;
        reconnectTimer.current = setTimeout(connectWs, delay);
      };

      socket.onerror = () => {
        socket.close();
      };
    };

    fetchHistory();
    connectWs();

    return () => {
      unmounted.current = true;
      clearTimeout(reconnectTimer.current);
      clearInterval(heartbeatTimer.current);
      if (ws.current) ws.current.close();
    };
  }, [incident.id, user.id, mergeMessage]);

  useEffect(() => {
    scrollToBottom();
    if (status === 'live') {
      markReadOverWs(messages);
    }
  }, [messages, status, markReadOverWs]);

  const sendPayload = async (content, messageType = 'text') => {
    const clean = content.trim();
    if (!clean || sending) return;

    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: 'chat', content: clean }));
      if (messageType === 'text') setInput('');
      return;
    }

    // Reliable REST fallback if WebSocket is momentarily reconnecting (common on mobile networks)
    setSending(true);
    try {
      const res = await axios.post(`${API}/cases/${incident.id}/messages`, {
        content: clean,
        message_type: messageType,
      });
      mergeMessage(res.data);
      if (messageType === 'text') setInput('');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendPayload(input, 'text');
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;

    const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type.toLowerCase())) {
      toast.error('Please upload a PNG, JPG, WEBP, or GIF image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image must be under 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        sendPayload(reader.result, 'image');
      }
    };
    reader.readAsDataURL(file);
  };

  const latestSeq = messages.reduce((acc, m) => (typeof m.seq === 'number' && m.seq > acc ? m.seq : acc), 0);

  return (
    <div className="flex flex-col w-full max-w-full min-w-0 h-[58vh] min-h-[340px] max-h-[460px] bg-white rounded-sm border border-[#DCDCD4] overflow-hidden">
      <div className="px-4 py-3 border-b border-[#DCDCD4] bg-[#F6F6F4] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Lock className="w-3.5 h-3.5 text-[#111315]" />
          <div>
            <h3 className="text-xs font-semibold text-[#111315] uppercase tracking-wider">Case Discussion</h3>
            <p className="font-mono text-[11px] text-[#555B66] flex items-center gap-1.5">
              <span>SEQ:{latestSeq}</span>
              <span>·</span>
              {status === 'live' ? (
                <span className="text-[#111315] font-medium">WS LIVE</span>
              ) : (
                <span className="text-[#B45309] font-medium">SYNCING (REST BACKUP)</span>
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 p-3.5 sm:p-4 overflow-y-auto bg-[#F6F6F4] space-y-3">
        {messages.length === 0 && (
          <p className="font-mono text-xs text-[#747A86] text-center py-8">
            NO MESSAGES LOGGED YET.
          </p>
        )}
        {messages.map((msg) => {
          const isMe = msg.sender?.id === user.id;
          const isImage =
            msg.content && SAFE_IMAGE_PREFIXES.some((prefix) => msg.content.toLowerCase().startsWith(prefix));
          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[82%] sm:max-w-[75%] rounded-sm px-3.5 py-2.5 border ${
                  isMe
                    ? 'bg-[#111315] border-[#111315] text-[#F6F6F4]'
                    : 'bg-white border-[#DCDCD4] text-[#111315]'
                }`}
              >
                {!isMe && (
                  <p className="font-mono text-[10px] font-medium mb-1 text-[#555B66] flex items-center gap-1">
                    <UserIcon className="w-3 h-3" /> {msg.sender?.name || 'Team'}
                  </p>
                )}

                {isImage ? (
                  <img
                    src={msg.content}
                    alt="Attachment"
                    className="max-w-full max-h-60 rounded-xs mt-1 border border-[#DCDCD4] object-contain"
                  />
                ) : (
                  <p className="text-sm break-words whitespace-pre-wrap">{msg.content}</p>
                )}

                <div className="flex items-center justify-end mt-1 gap-1.5 text-[#747A86] font-mono">
                  <p className="text-[10px]">
                    {typeof msg.seq === 'number' ? `#${msg.seq} · ` : ''}
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                  {isMe && (msg.is_read ? <CheckCheck className="w-3 h-3 text-[#F6F6F4]" /> : <Check className="w-3 h-3" />)}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-2.5 sm:p-3 bg-white border-t border-[#DCDCD4] flex items-center gap-2 min-w-0 w-full">
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          ref={fileInputRef}
          onChange={handleImageUpload}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current.click()}
          disabled={sending}
          className="p-2 text-[#555B66] hover:text-[#111315] hover:bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm transition-colors cursor-pointer shrink-0"
          title="Share Screenshot (max 2MB)"
          aria-label="Share screenshot"
        >
          <ImageIcon className="w-4 h-4" />
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Write a message..."
          className="flex-1 min-w-0 bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm focus:border-[#111315] outline-none"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] px-4 py-2 rounded-sm transition-colors disabled:opacity-40 flex items-center cursor-pointer shrink-0"
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

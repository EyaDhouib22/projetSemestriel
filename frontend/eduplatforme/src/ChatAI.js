import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Bot, Send, User, Loader2 } from 'lucide-react';

function ChatAI() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef();

  // Charger l'historique au montage
  useEffect(() => {
    fetchHistory();
  }, []);

  // Toujours scroller vers le bas quand un message arrive
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchHistory = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get('http://localhost:5000/api/ai/history', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(res.data.data);
    } catch (err) { console.error("Erreur historique", err); }
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg = { role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);
    setInput("");

    try {
      const token = localStorage.getItem('token');
      const res = await axios.post('http://localhost:5000/api/ai/chat', { prompt: input }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const aiMsg = { role: 'assistant', content: res.data.reply };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      alert("Erreur de connexion avec l'IA");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto h-[600px] flex flex-col bg-white rounded-xl shadow-xl border overflow-hidden">
      {/* Header */}
      <div className="bg-indigo-600 p-4 text-white flex items-center gap-2">
        <Bot size={24} />
        <h2 className="font-bold">Assistant Pédagogique Intelligent</h2>
      </div>

      {/* Zone de messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-3 rounded-lg flex gap-2 ${
              msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-white border rounded-tl-none shadow-sm'
            }`}>
              {msg.role === 'assistant' && <Bot size={18} className="shrink-0 mt-1" />}
              <p className="text-sm">{msg.content}</p>
            </div>
          </div>
        ))}
        {loading && <div className="text-gray-400 text-xs animate-pulse">L'IA réfléchit...</div>}
        <div ref={scrollRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t flex gap-2">
        <input 
          className="flex-1 p-2 border rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Posez votre question..."
        />
        <button onClick={handleSend} className="bg-indigo-600 text-white p-2 rounded-lg hover:bg-indigo-700">
          <Send size={20} />
        </button>
      </div>
    </div>
  );
}

export default ChatAI;
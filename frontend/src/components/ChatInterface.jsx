import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import { Send, User, Bot, Trash2 } from 'lucide-react';

const ChatInterface = () => {
    const defaultGreeting = { role: 'assistant', content: 'Hello! I can answer questions about your uploaded documents. What would you like to know?' };
    const [query, setQuery] = useState('');
    const [messages, setMessages] = useState([defaultGreeting]);
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const fetchChatHistory = async () => {
        try {
            const response = await axios.get('http://localhost:8000/api/chat');
            if (response.data && response.data.length > 0) {
                setMessages(response.data.map(msg => ({
                    role: msg.role,
                    content: msg.content
                })));
            } else {
                setMessages([defaultGreeting]);
            }
        } catch (error) {
            console.error('Failed to fetch chat history', error);
        }
    };

    useEffect(() => {
        fetchChatHistory();
    }, []);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleClearChat = async () => {
        if (!window.confirm("Are you sure you want to clear your chat history?")) return;
        try {
            await axios.delete('http://localhost:8000/api/chat');
            setMessages([defaultGreeting]);
        } catch (error) {
            console.error('Failed to clear chat history', error);
            alert("Failed to clear chat history");
        }
    };

    const handleSend = async (e) => {
        e.preventDefault();
        if (!query.trim()) return;

        const userMessage = { role: 'user', content: query };
        setMessages(prev => [...prev, userMessage]);
        setQuery('');
        setLoading(true);

        try {
            const response = await axios.post('http://localhost:8000/api/chat', { query: userMessage.content });
            const botMessage = { role: 'assistant', content: response.data.answer };
            setMessages(prev => [...prev, botMessage]);
        } catch (error) {
            const errorMessage = { role: 'assistant', content: 'Sorry, something went wrong. Please check if the backend is running.' };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-[600px] bg-white rounded-lg shadow-sm border border-slate-200">
            {/* Header */}
            <div className="p-4 border-b border-slate-100 bg-slate-50 rounded-t-lg flex justify-between items-center">
                <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                    <Bot className="w-5 h-5 text-indigo-600" />
                    Knowledge Assistant
                </h2>
                <button
                    onClick={handleClearChat}
                    className="flex items-center gap-1 text-sm text-slate-500 hover:text-red-600 transition-colors px-2 py-1 rounded hover:bg-red-50"
                    title="Clear Chat"
                >
                    <Trash2 className="w-4 h-4" />
                    Clear Chat
                </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg, index) => (
                    <div key={index} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'user' ? 'bg-indigo-100' : 'bg-emerald-100'}`}>
                            {msg.role === 'user' ? <User className="w-5 h-5 text-indigo-600" /> : <Bot className="w-5 h-5 text-emerald-600" />}
                        </div>
                        <div className={`max-w-[80%] rounded-lg p-3 ${msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-800'}`}>
                            <ReactMarkdown className="prose prose-sm max-w-none text-inherit">
                                {msg.content}
                            </ReactMarkdown>
                        </div>
                    </div>
                ))}
                {loading && (
                    <div className="flex gap-3">
                        <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                            <Bot className="w-5 h-5 text-emerald-600" />
                        </div>
                        <div className="bg-slate-100 rounded-lg p-3 text-slate-500 animate-pulse">
                            Thinking...
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <form onSubmit={handleSend} className="p-4 border-t border-slate-100 bg-white rounded-b-lg">
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Ask a question about your documents..."
                        className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                        disabled={loading}
                    />
                    <button
                        type="submit"
                        disabled={loading || !query.trim()}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        <Send className="w-5 h-5" />
                    </button>
                </div>
            </form>
        </div>
    );
};

export default ChatInterface;

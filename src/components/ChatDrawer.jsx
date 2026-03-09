'use client';
import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Sparkles, X, Send } from 'lucide-react';

export default function ChatDrawer({ isOpen, onToggle }) {
    const [messages, setMessages] = useState([
        { role: 'assistant', content: '이번 회의와 관련하여 궁금한 내용이나 지나간 과거 미팅과의 비교가 필요하신가요?' }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!input.trim()) return;

        const userMsg = input.trim();
        const newMessages = [...messages, { role: 'user', content: userMsg }];
        setMessages(newMessages);
        setInput('');
        setIsLoading(true);

        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages: newMessages, userId: 'demo-user-123' }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || '답변 생성 실패');
            setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
        } catch (err) {
            setMessages(prev => [...prev, { role: 'assistant', content: `오류가 발생했습니다: ${err.message}` }]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            {/* 플로팅 버튼 */}
            <button className="fab-chat" onClick={onToggle} title="AI Assistant">
                {isOpen ? <X size={28} /> : <Sparkles size={28} />}
            </button>

            {/* 사이드바 Drawer */}
            <div className={`chat-drawer ${isOpen ? 'open' : ''}`}>
                <div className="chat-drawer-header">
                    <Sparkles size={20} color="var(--primary)" />
                    <h3 style={{ fontSize: '1.1rem', margin: 0, color: 'var(--foreground)' }}>Ask AI (히스토리 지식 검색)</h3>
                </div>

                <div className="chat-drawer-body custom-scrollbar">
                    {messages.map((msg, i) => (
                        <div key={i} className={`chat-bubble ${msg.role}`}>
                            <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                    ))}
                    {isLoading && (
                        <div className="chat-bubble assistant" style={{ color: 'var(--muted)' }}>답변 생성 중...</div>
                    )}
                </div>

                <form onSubmit={handleSubmit} className="chat-drawer-input">
                    <input
                        type="text" value={input} onChange={e => setInput(e.target.value)}
                        placeholder="이전 문서와 비교하여 질문하세요..."
                        className="chat-input-field"
                    />
                    <button type="submit" disabled={isLoading || !input.trim()} className="chat-send-btn" style={{ opacity: (isLoading || !input.trim()) ? 0.5 : 1 }}>
                        <Send size={18} color="white" />
                    </button>
                </form>
            </div>
        </>
    );
}

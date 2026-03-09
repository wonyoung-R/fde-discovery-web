'use client';
import { useState } from 'react';
import { RotateCcw, RefreshCw, X } from 'lucide-react';

export default function RefineControl({ section, onRefine, isRefining }) {
    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState('');

    const handleSubmit = () => {
        if (!input.trim()) return;
        onRefine(section, input.trim());
        setInput('');
        setIsOpen(false);
    };

    return (
        <div style={{ marginTop: '0.8rem' }}>
            {isOpen ? (
                <div className="animate-fade-in" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input
                        type="text"
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                        placeholder="수정 요청사항 입력... (예: 결제 관련 테이블도 추가해줘)"
                        className="refine-input"
                    />
                    <button onClick={handleSubmit} disabled={isRefining || !input.trim()} className="refine-submit-btn" style={{ opacity: (isRefining || !input.trim()) ? 0.5 : 1 }}>
                        {isRefining ? <><RefreshCw size={14} className="animate-spin" /> 생성 중...</> : '재생성'}
                    </button>
                    <button onClick={() => { setIsOpen(false); setInput(''); }} className="refine-cancel-btn">
                        <X size={16} />
                    </button>
                </div>
            ) : (
                <button onClick={() => setIsOpen(true)} className="refine-trigger-btn">
                    <RotateCcw size={12} /> 이 섹션 수정 요청
                </button>
            )}
        </div>
    );
}

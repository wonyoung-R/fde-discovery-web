'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, Trash2, ExternalLink, Code, Handshake, Megaphone, Users, MessageSquare, Search, Wind } from 'lucide-react';

const ICON_MAP = { Code, Handshake, Megaphone, Users, MessageSquare };

const DOMAIN_COLORS = {
    'software-dev': '#3b82f6',
    'sales': '#10b981',
    'marketing': '#f59e0b',
    'hr-recruit': '#8b5cf6',
    'general': '#6b7280',
};

const DOMAIN_NAMES = {
    'software-dev': '소프트웨어 개발',
    'sales': '영업 / 세일즈',
    'marketing': '마케팅 기획',
    'hr-recruit': 'HR / 채용',
    'general': '범용 회의',
};

const DOMAIN_ICONS = {
    'software-dev': 'Code',
    'sales': 'Handshake',
    'marketing': 'Megaphone',
    'hr-recruit': 'Users',
    'general': 'MessageSquare',
};

export default function HistoryPage() {
    const [history, setHistory] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedDomain, setSelectedDomain] = useState('all');

    useEffect(() => {
        const saved = JSON.parse(localStorage.getItem('whistle-history') || '[]');
        setHistory(saved.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));
    }, []);

    const deleteItem = (projectId) => {
        const updated = history.filter(h => h.projectId !== projectId);
        setHistory(updated);
        localStorage.setItem('whistle-history', JSON.stringify(updated));
    };

    const filtered = history.filter(item => {
        const matchDomain = selectedDomain === 'all' || item.domain === selectedDomain;
        const matchSearch = !searchQuery ||
            (item.analysis?.summary || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
            (item.fileName || '').toLowerCase().includes(searchQuery.toLowerCase());
        return matchDomain && matchSearch;
    });

    const formatDate = (ts) => {
        const d = new Date(ts);
        const now = new Date();
        const diff = now - d;
        if (diff < 60000) return '방금 전';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}분 전`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)}시간 전`;
        return d.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    return (
        <main className="history-page">
            <header className="gnb-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                    <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--muted)', fontSize: '0.9rem' }}>
                        <ArrowLeft size={18} /> 돌아가기
                    </Link>
                    <div style={{ width: '1px', height: '20px', background: 'var(--border)', margin: '0 0.5rem' }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div className="logo-icon" style={{ width: '32px', height: '32px', borderRadius: '8px' }}>
                            <Wind size={18} />
                        </div>
                        <h1 style={{ fontSize: '1.2rem', margin: 0 }}>분석 히스토리</h1>
                    </div>
                </div>
                <span style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>총 {history.length}개 프로젝트</span>
            </header>

            <div className="history-controls">
                <div className="history-search">
                    <Search size={16} color="var(--muted)" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder="프로젝트 검색..."
                        className="history-search-input"
                    />
                </div>
                <div className="history-filters">
                    <button onClick={() => setSelectedDomain('all')} className={`filter-chip ${selectedDomain === 'all' ? 'active' : ''}`}>
                        전체
                    </button>
                    {Object.entries(DOMAIN_NAMES).map(([id, name]) => (
                        <button key={id} onClick={() => setSelectedDomain(id)}
                            className={`filter-chip ${selectedDomain === id ? 'active' : ''}`}
                            style={selectedDomain === id ? { borderColor: DOMAIN_COLORS[id], color: DOMAIN_COLORS[id] } : {}}
                        >
                            {name}
                        </button>
                    ))}
                </div>
            </div>

            <div className="history-grid">
                {filtered.length === 0 ? (
                    <div className="history-empty">
                        <Clock size={48} color="var(--border)" strokeWidth={1} />
                        <h3 style={{ color: 'var(--muted)', fontWeight: 400 }}>
                            {history.length === 0 ? '아직 분석 히스토리가 없습니다' : '검색 결과가 없습니다'}
                        </h3>
                        <p style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>
                            {history.length === 0 ? '메인 페이지에서 미팅 분석을 시작해보세요!' : '다른 검색어로 시도해보세요.'}
                        </p>
                    </div>
                ) : (
                    filtered.map(item => {
                        const color = DOMAIN_COLORS[item.domain] || '#6b7280';
                        const iconName = DOMAIN_ICONS[item.domain] || 'MessageSquare';
                        const Icon = ICON_MAP[iconName];
                        const summary = (item.analysis?.summary || '').substring(0, 150);

                        return (
                            <div key={item.projectId} className="history-card">
                                <div className="history-card-header">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        {Icon && <Icon size={16} color={color} />}
                                        <span style={{ fontSize: '0.8rem', color, fontWeight: 600 }}>{DOMAIN_NAMES[item.domain] || '범용'}</span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{formatDate(item.timestamp)}</span>
                                        <button onClick={() => deleteItem(item.projectId)} className="history-delete-btn" title="삭제">
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>

                                <div className="history-card-body">
                                    <p style={{ fontSize: '0.8rem', color: 'var(--muted)', marginBottom: '0.5rem' }}>
                                        📁 {item.fileName || 'Unknown file'}
                                    </p>
                                    <p style={{ fontSize: '0.9rem', lineHeight: 1.6, color: 'var(--foreground)' }}>
                                        {summary}{summary.length >= 150 ? '...' : ''}
                                    </p>
                                </div>

                                <div className="history-card-footer">
                                    <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>ID: {item.projectId?.substring(0, 8)}</span>
                                    <button className="history-view-btn" onClick={() => {
                                        // Store for viewing and navigate
                                        sessionStorage.setItem('whistle-view-result', JSON.stringify(item));
                                        window.location.href = '/';
                                    }}>
                                        <ExternalLink size={12} /> 결과 보기
                                    </button>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </main>
    );
}

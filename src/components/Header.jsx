'use client';
import Link from 'next/link';
import { Clock, CreditCard, LogIn, LogOut, User, Zap, MessageSquareText } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';

export default function Header() {
    const { user, credits, signOut, loading } = useAuth();

    return (
        <header className="gnb-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', textDecoration: 'none', color: 'inherit' }}>
                    <div className="logo-icon">
                        <MessageSquareText size={24} />
                    </div>
                    <h1 style={{ fontSize: '1.4rem', margin: 0, fontWeight: 700, letterSpacing: '1.5px' }}>
                        CHRIT <span style={{ color: 'var(--muted)', fontWeight: 400, fontSize: '0.8rem' }}>찌릿</span>
                    </h1>
                </Link>
            </div>

            <nav style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <Link href="/history" className="nav-link">
                    <Clock size={16} /> 히스토리
                </Link>
                <Link href="/pricing" className="nav-link">
                    <CreditCard size={16} /> 요금제
                </Link>

                <div style={{ width: '1px', height: '20px', background: 'var(--border)', margin: '0 0.3rem' }} />

                {/* 크레딧 표시 */}
                <div className="credit-badge" title={`남은 분석 횟수: ${credits}회`}>
                    <Zap size={14} color={credits > 0 ? '#f59e0b' : '#ef4444'} />
                    <span style={{ color: credits > 0 ? '#f59e0b' : '#ef4444', fontWeight: 600, fontSize: '0.85rem' }}>
                        {credits}
                    </span>
                </div>

                {!loading && (
                    user ? (
                        /* 로그인 상태 */
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div className="user-badge">
                                <User size={14} />
                                <span>{user.email?.split('@')[0]}</span>
                            </div>
                            <button onClick={signOut} className="nav-link" style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>
                                <LogOut size={14} /> 로그아웃
                            </button>
                        </div>
                    ) : (
                        /* 비로그인 상태 */
                        <>
                            <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>🟢 데모</span>
                            <Link href="/login" className="btn-primary" style={{ padding: '0.4rem 1rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                <LogIn size={14} /> 로그인
                            </Link>
                        </>
                    )
                )}
            </nav>
        </header>
    );
}

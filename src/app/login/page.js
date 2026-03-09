'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, ArrowRight, Eye, EyeOff, MessageSquareText } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';

export default function LoginPage() {
    const router = useRouter();
    const { signIn, signUp, signInWithGoogle, user } = useAuth();
    const [mode, setMode] = useState('login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPw, setShowPw] = useState(false);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [isError, setIsError] = useState(false);

    // 이미 로그인되어 있으면 홈으로
    if (user) {
        router.push('/');
        return null;
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!email || !password) return;
        setLoading(true);
        setMessage('');
        setIsError(false);

        try {
            if (mode === 'login') {
                await signIn(email, password);
                setMessage('✅ 로그인 성공! 메인으로 이동합니다.');
                setTimeout(() => router.push('/'), 1000);
            } else {
                await signUp(email, password);
                setMessage('✅ 가입 완료! 이메일 인증 링크를 확인해주세요.');
            }
        } catch (err) {
            setIsError(true);
            const msg = err.message;
            if (msg.includes('Invalid login')) setMessage('❌ 이메일 또는 비밀번호가 올바르지 않습니다.');
            else if (msg.includes('already registered')) setMessage('❌ 이미 등록된 이메일입니다. 로그인을 시도해보세요.');
            else if (msg.includes('사용할 수 없습니다')) setMessage('🚧 인증 시스템 준비 중입니다. 현재는 데모 모드로 이용 가능합니다.');
            else setMessage(`❌ ${msg}`);
        } finally {
            setLoading(false);
        }
    };

    const handleGoogle = async () => {
        try {
            await signInWithGoogle();
        } catch (err) {
            setMessage(`❌ Google 로그인 실패: ${err.message}`);
            setIsError(true);
        }
    };

    return (
        <main className="login-page">
            <div className="login-bg" />

            <div className="login-container">
                <Link href="/" className="login-logo">
                    <div className="logo-icon">
                        <MessageSquareText size={28} />
                    </div>
                    <h1 style={{ fontSize: '1.8rem', margin: 0, fontWeight: 700, letterSpacing: '2px' }}>
                        CHRIT <span style={{ color: 'var(--muted)', fontWeight: 400, fontSize: '0.9rem' }}>찌릿</span>
                    </h1>
                </Link>

                <p className="login-subtitle">찌릿. 회의가 문서로 바뀌는 순간.</p>

                <div className="login-card glass-panel">
                    <div className="login-tabs">
                        <button onClick={() => { setMode('login'); setMessage(''); }} className={`login-tab ${mode === 'login' ? 'active' : ''}`}>로그인</button>
                        <button onClick={() => { setMode('signup'); setMessage(''); }} className={`login-tab ${mode === 'signup' ? 'active' : ''}`}>회원가입</button>
                    </div>

                    <form onSubmit={handleSubmit} className="login-form">
                        <div className="input-group">
                            <label className="input-label">이메일</label>
                            <div className="input-wrapper">
                                <Mail size={16} color="var(--muted)" />
                                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" className="login-input" required />
                            </div>
                        </div>

                        <div className="input-group">
                            <label className="input-label">비밀번호</label>
                            <div className="input-wrapper">
                                <Lock size={16} color="var(--muted)" />
                                <input type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" className="login-input" required minLength={6} />
                                <button type="button" onClick={() => setShowPw(!showPw)} className="pw-toggle">
                                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        <button type="submit" className="btn-primary login-submit" disabled={loading}>
                            {loading ? '처리 중...' : mode === 'login' ? '로그인' : '가입하기'}
                            {!loading && <ArrowRight size={16} />}
                        </button>

                        {message && (
                            <div className={`login-message animate-fade-in ${isError ? 'error' : ''}`}>{message}</div>
                        )}
                    </form>

                    <div className="login-divider"><span>또는</span></div>

                    <div className="social-buttons">
                        <button className="social-btn" onClick={handleGoogle}>
                            <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>
                            Google로 계속
                        </button>
                    </div>
                </div>

                <p className="login-footer">
                    계속 진행하면 <a href="#">이용약관</a> 및 <a href="#">개인정보처리방침</a>에 동의하게 됩니다.
                </p>
            </div>
        </main>
    );
}

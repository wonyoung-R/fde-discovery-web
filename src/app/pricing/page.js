'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Wind, Check, Zap, Crown, Sparkles, Building2, Users, BarChart3 } from 'lucide-react';

const PLANS = [
    {
        id: 'free',
        name: 'Starter',
        price: '무료',
        priceNote: '영원히',
        color: '#6b7280',
        icon: Zap,
        popular: false,
        features: [
            '월 3회 분석',
            '1개 도메인 (소프트웨어 개발)',
            '기본 PRD + 스키마 출력',
            '마크다운 다운로드',
            '로컬 Whisper STT',
        ],
        cta: '현재 플랜',
        disabled: true,
    },
    {
        id: 'pro',
        name: 'Pro',
        price: '₩29,000',
        priceNote: '/ 월',
        color: '#3b82f6',
        icon: Sparkles,
        popular: true,
        features: [
            '월 50회 분석',
            '전체 5개 도메인',
            '고품질 PRD + 스키마 + Action Items',
            'AI 챗봇 (RAG 히스토리 검색)',
            '섹션별 재생성',
            '마크다운 + CSV 다운로드',
            'Cloud Whisper API (빠른 STT)',
            '이메일 결과 발송',
            '프로젝트 히스토리 (30일)',
        ],
        cta: 'Pro 시작하기',
        disabled: false,
    },
    {
        id: 'enterprise',
        name: 'Enterprise',
        price: '문의',
        priceNote: '맞춤 견적',
        color: '#f59e0b',
        icon: Crown,
        popular: false,
        features: [
            '무제한 분석',
            '커스텀 도메인 프롬프트',
            '팀 공유 워크스페이스',
            'Jira / Trello 워크플로우 동기화',
            'SSO / SAML 인증',
            'Google Sheets 자동 연동',
            'PDF 보고서 자동 생성',
            '전용 서포트 & SLA',
            '온프레미스 배포 옵션',
        ],
        cta: '문의하기',
        disabled: false,
    },
];

const STATS = [
    { icon: Users, value: '1,200+', label: '분석 완료 미팅' },
    { icon: Building2, value: '85+', label: '사용 기업' },
    { icon: BarChart3, value: '92%', label: '시간 절약률' },
];

export default function PricingPage() {
    const [annual, setAnnual] = useState(false);

    return (
        <main className="pricing-page">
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
                        <h1 style={{ fontSize: '1.2rem', margin: 0 }}>요금제</h1>
                    </div>
                </div>
            </header>

            {/* Hero */}
            <section className="pricing-hero">
                <h2 className="pricing-title">
                    미팅 한 번에 <span style={{ color: 'var(--primary)' }}>PRD와 스키마</span>가<br />
                    자동으로 나옵니다
                </h2>
                <p style={{ color: 'var(--muted)', fontSize: '1.1rem', maxWidth: '600px', margin: '0 auto', lineHeight: 1.7 }}>
                    회의가 끝나면 5분 안에 개발에 필요한 모든 문서가 준비됩니다.
                    더 이상 수작업 회의록은 필요 없습니다.
                </p>

                {/* 통계 */}
                <div className="pricing-stats">
                    {STATS.map((s, i) => {
                        const Icon = s.icon;
                        return (
                            <div key={i} className="stat-card">
                                <Icon size={20} color="var(--primary)" />
                                <span className="stat-value">{s.value}</span>
                                <span className="stat-label">{s.label}</span>
                            </div>
                        );
                    })}
                </div>

                {/* 연간/월간 토글 */}
                <div className="pricing-toggle">
                    <span style={{ color: !annual ? 'var(--foreground)' : 'var(--muted)', fontWeight: !annual ? 600 : 400 }}>월간</span>
                    <button onClick={() => setAnnual(!annual)} className={`toggle-switch ${annual ? 'active' : ''}`}>
                        <div className="toggle-knob" />
                    </button>
                    <span style={{ color: annual ? 'var(--foreground)' : 'var(--muted)', fontWeight: annual ? 600 : 400 }}>
                        연간 <span style={{ color: '#10b981', fontSize: '0.8rem', fontWeight: 600 }}>20% 할인</span>
                    </span>
                </div>
            </section>

            {/* 가격 카드 */}
            <section className="pricing-cards">
                {PLANS.map(plan => {
                    const Icon = plan.icon;
                    const displayPrice = plan.id === 'pro' && annual ? '₩23,200' : plan.price;
                    return (
                        <div key={plan.id} className={`pricing-card ${plan.popular ? 'popular' : ''}`} style={{ borderColor: plan.popular ? plan.color : 'var(--border)' }}>
                            {plan.popular && <div className="popular-badge" style={{ background: plan.color }}>가장 인기</div>}
                            <div className="pricing-card-header">
                                <Icon size={24} color={plan.color} />
                                <h3 style={{ fontSize: '1.3rem', margin: 0 }}>{plan.name}</h3>
                            </div>
                            <div className="pricing-card-price">
                                <span className="price-value">{displayPrice}</span>
                                <span className="price-note">{plan.priceNote}</span>
                            </div>
                            <ul className="pricing-features">
                                {plan.features.map((f, i) => (
                                    <li key={i}><Check size={14} color={plan.color} /> {f}</li>
                                ))}
                            </ul>
                            <button
                                className={`pricing-cta ${plan.popular ? 'primary' : ''}`}
                                style={plan.popular ? { background: plan.color } : {}}
                                disabled={plan.disabled}
                                onClick={() => {
                                    if (plan.id === 'enterprise') alert('enterprise@whistle.ai 로 문의해주세요!');
                                    else if (plan.id === 'pro') alert('결제 시스템 준비 중입니다. 곧 오픈합니다!');
                                }}
                            >
                                {plan.cta}
                            </button>
                        </div>
                    );
                })}
            </section>
        </main>
    );
}

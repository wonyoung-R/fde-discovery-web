'use client';
import { useState } from 'react';
import { Code, Handshake, Megaphone, Users, MessageSquare, ChevronDown } from 'lucide-react';

const ICON_MAP = { Code, Handshake, Megaphone, Users, MessageSquare };

export const DOMAINS = [
    {
        id: 'software-dev', name: '소프트웨어 개발', description: '앱/웹 개발 프로젝트 초기 미팅', icon: 'Code', color: '#3b82f6',
        outputLabels: { summary: '미팅 코어 요약', prd: 'Product Requirements (PRD)', actionItems: 'Next Action Items', databaseSchema: '데이터 스키마 설계' }
    },
    {
        id: 'sales', name: '영업 / 세일즈', description: 'B2B 영업 미팅 · 고객 니즈 파악', icon: 'Handshake', color: '#10b981',
        outputLabels: { summary: '영업 미팅 핵심 요약', prd: '딜 요구사항 & 제안서 초안', actionItems: '후속 세일즈 액션', databaseSchema: '고객 데이터 구조' }
    },
    {
        id: 'marketing', name: '마케팅 기획', description: '캠페인 · GTM · 브랜딩 전략 회의', icon: 'Megaphone', color: '#f59e0b',
        outputLabels: { summary: '마케팅 전략 요약', prd: '캠페인 기획서 (PRD)', actionItems: '마케팅 실행 플랜', databaseSchema: '마케팅 데이터 구조' }
    },
    {
        id: 'hr-recruit', name: 'HR / 채용', description: '채용 면접 · 인사 기획 · 팀빌딩', icon: 'Users', color: '#8b5cf6',
        outputLabels: { summary: '인사 미팅 요약', prd: '채용 요구사항 & JD 초안', actionItems: 'HR 후속 조치', databaseSchema: '인사 데이터 구조' }
    },
    {
        id: 'general', name: '범용 회의', description: '도메인 구분 없는 일반 비즈니스 미팅', icon: 'MessageSquare', color: '#6b7280',
        outputLabels: { summary: '회의 핵심 요약', prd: '요구사항 정리 문서', actionItems: '후속 조치 사항', databaseSchema: '관련 데이터 구조' }
    },
];

export function getDomainIcon(iconName) {
    const Icon = ICON_MAP[iconName];
    return Icon || null;
}

export default function DomainSelector({ selectedDomain, onSelect }) {
    const [isOpen, setIsOpen] = useState(false);
    const current = DOMAINS.find(d => d.id === selectedDomain) || DOMAINS[0];
    const CurrentIcon = ICON_MAP[current.icon];

    return (
        <div style={{ marginBottom: '2rem' }}>
            <label className="section-label">분석 도메인</label>
            <div style={{ position: 'relative' }}>
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="domain-trigger"
                    style={{ borderColor: isOpen ? current.color : 'var(--border)' }}
                >
                    {CurrentIcon && <CurrentIcon size={20} color={current.color} />}
                    <div style={{ flex: 1, textAlign: 'left' }}>
                        <div style={{ fontWeight: 500 }}>{current.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: '2px' }}>{current.description}</div>
                    </div>
                    <ChevronDown size={16} color="var(--muted)" style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }} />
                </button>

                {isOpen && (
                    <div className="domain-dropdown animate-fade-in">
                        {DOMAINS.map(d => {
                            const Icon = ICON_MAP[d.icon];
                            const isActive = d.id === selectedDomain;
                            return (
                                <button
                                    key={d.id}
                                    onClick={() => { onSelect(d.id); setIsOpen(false); }}
                                    className="domain-option"
                                    style={{
                                        background: isActive ? 'rgba(255,255,255,0.05)' : 'transparent',
                                        borderLeft: isActive ? `3px solid ${d.color}` : '3px solid transparent',
                                    }}
                                    onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; }}
                                    onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = isActive ? 'rgba(255,255,255,0.05)' : 'transparent'; }}
                                >
                                    {Icon && <Icon size={18} color={d.color} />}
                                    <div style={{ textAlign: 'left' }}>
                                        <div style={{ fontWeight: isActive ? 600 : 400 }}>{d.name}</div>
                                        <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>{d.description}</div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

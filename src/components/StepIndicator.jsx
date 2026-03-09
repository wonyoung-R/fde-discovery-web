'use client';
import { AudioLines, Mic, Database, Sparkles, CheckSquare } from 'lucide-react';

/**
 * 분석 파이프라인 진행 상태 Step Indicator
 * 
 * 4단계: STT → AI 분석 → 문서 생성 → 벡터 저장
 */

const STEPS = [
    { id: 1, label: '음성 → 텍스트 변환', icon: AudioLines, description: 'Whisper AI가 오디오를 분석 중...' },
    { id: 2, label: 'AI 지능 분석', icon: Sparkles, description: 'Gemini가 회의 맥락을 이해 중...' },
    { id: 3, label: '핵심 문서 생성', icon: Database, description: 'PRD, 스키마, 액션 아이템 추출 중...' },
    { id: 4, label: '지식 저장 완료', icon: CheckSquare, description: '벡터 DB에 저장되어 검색 가능합니다.' },
];

export default function StepIndicator({ currentStep = 0, domainColor = '#3b82f6' }) {
    return (
        <div className="step-indicator-container">
            <div className="step-indicator-header">
                <Mic size={16} color={domainColor} />
                <span>분석 파이프라인</span>
            </div>

            <div className="step-indicator-steps">
                {STEPS.map((step) => {
                    const Icon = step.icon;
                    const isActive = step.id === currentStep;
                    const isDone = step.id < currentStep;
                    const isPending = step.id > currentStep;

                    return (
                        <div
                            key={step.id}
                            className={`step-item ${isActive ? 'active' : ''} ${isDone ? 'done' : ''} ${isPending ? 'pending' : ''}`}
                        >
                            {/* 연결선 */}
                            {step.id > 1 && (
                                <div
                                    className="step-line"
                                    style={{ background: isDone ? domainColor : 'var(--border)' }}
                                />
                            )}

                            {/* 아이콘 원 */}
                            <div
                                className={`step-circle ${isActive ? 'pulse' : ''}`}
                                style={{
                                    borderColor: isDone || isActive ? domainColor : 'var(--border)',
                                    background: isDone ? domainColor : isActive ? `${domainColor}20` : 'transparent',
                                }}
                            >
                                {isDone ? (
                                    <CheckSquare size={14} color="white" />
                                ) : (
                                    <Icon size={14} color={isDone || isActive ? domainColor : 'var(--muted)'} />
                                )}
                            </div>

                            {/* 텍스트 */}
                            <div className="step-text">
                                <span className="step-label" style={{ color: isDone || isActive ? 'var(--foreground)' : 'var(--muted)' }}>
                                    {step.label}
                                </span>
                                {isActive && (
                                    <span className="step-description animate-fade-in" style={{ color: domainColor }}>
                                        {step.description}
                                    </span>
                                )}
                                {isDone && (
                                    <span className="step-description" style={{ color: '#10b981' }}>✓ 완료</span>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

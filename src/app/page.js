'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Mic, FileText, Database, CheckSquare, Brain, Zap, Shield, Users, ChevronRight, MessageSquare, Clock } from 'lucide-react';

export default function LandingPage() {
  const [isVisible, setIsVisible] = useState(false);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    setIsVisible(true);
    const interval = setInterval(() => setActiveStep(s => (s + 1) % 5), 2500);
    return () => clearInterval(interval);
  }, []);

  const pipeline = [
    { letter: 'C', word: 'Capture', desc: '미팅 음성을 캡처', icon: Mic, color: '#3182f6' },
    { letter: 'H', word: 'Highlight', desc: '핵심 내용을 하이라이트', icon: CheckSquare, color: '#4a9eff' },
    { letter: 'R', word: 'Report', desc: 'PRD·요약 보고서 생성', icon: FileText, color: '#3182f6' },
    { letter: 'I', word: 'Insight', desc: 'RAG 기반 인사이트 도출', icon: Brain, color: '#4a9eff' },
    { letter: 'T', word: 'Task', desc: '액션아이템·태스크 추출', icon: Database, color: '#3182f6' },
  ];

  return (
    <main className="landing-page">
      {/* ====== Hero Section ====== */}
      <section className="landing-hero">
        <nav className="landing-nav">
          <div className="landing-logo">
            <Image src="/icon-192.png" alt="CHRIT" width={36} height={36} style={{ borderRadius: '8px' }} />
            <span className="landing-logo-text">CHRIT</span>
            <span className="landing-logo-sub">찌릿</span>
          </div>
          <div className="landing-nav-links">
            <Link href="/pricing" className="landing-link">요금제</Link>
            <Link href="/login" className="landing-link">로그인</Link>
            <Link href="/app" className="landing-cta-sm">
              <Zap size={14} /> 시작하기
            </Link>
          </div>
        </nav>

        <div className={`hero-content ${isVisible ? 'visible' : ''}`}>
          <div className="hero-badge">
            <Zap size={14} /> Capture · Highlight · Report · Insight · Task
          </div>

          <h1 className="hero-title">
            찌릿. ⚡<br />
            <span className="gradient-text">회의가 문서로</span><br />
            바뀌는 순간.
          </h1>

          <p className="hero-subtitle">
            미팅이 끝나면 <strong>막내</strong>가 알아서 정리합니다.<br />
            PRD, 액션아이템, DB 스키마까지 — 19초 안에.
          </p>

          <div className="hero-actions">
            <Link href="/app" className="hero-btn primary">
              <Zap size={18} /> 찌릿 체험하기
            </Link>
            <Link href="#pipeline" className="hero-btn secondary">
              어떻게 작동하나요? <ChevronRight size={18} />
            </Link>
          </div>

          <div className="hero-stats">
            <div className="stat-item">
              <span className="stat-num">⚡ 19초</span>
              <span className="stat-label">평균 분석 시간</span>
            </div>
            <div className="stat-item">
              <span className="stat-num">📋 5개</span>
              <span className="stat-label">전문 도메인</span>
            </div>
            <div className="stat-item">
              <span className="stat-num">🔒 0초</span>
              <span className="stat-label">파일 보관 시간</span>
            </div>
          </div>
        </div>

        <div className={`hero-character ${isVisible ? 'visible' : ''}`}>
          <Image src="/maknae.png" alt="막내 - CHRIT AI 어시스턴트" width={420} height={420} style={{ objectFit: 'contain' }} priority />
          <div className="character-bubble">
            <span>회의록 정리 완료했습니다! 📝</span>
          </div>
        </div>
      </section>

      {/* ====== 막내 소개 Section ====== */}
      <section className="landing-section maknae-intro">
        <div className="intro-content">
          <div className="intro-text">
            <h2 className="section-title">
              팀의 AI 막내,<br /><span className="gradient-text">소개합니다.</span>
            </h2>
            <p className="intro-desc">
              모든 회의에 참석해서 묵묵히 기록하고,<br />
              끝나면 깔끔하게 정리해서 올려놓는 신입.<br /><br />
              <strong>그런데 이 막내, AI입니다.</strong>
            </p>
            <ul className="intro-traits">
              <li><Zap size={16} color="#3182f6" /> <strong>빠릅니다</strong> — 19초면 전체 분석 완료</li>
              <li><FileText size={16} color="#4a9eff" /> <strong>꼼꼼합니다</strong> — PRD, 스키마, 액션아이템까지</li>
              <li><Brain size={16} color="#3182f6" /> <strong>기억합니다</strong> — 과거 미팅도 기억하고 답합니다</li>
              <li><Shield size={16} color="#4a9eff" /> <strong>입 무겁습니다</strong> — 분석 즉시 원본 파기</li>
            </ul>
          </div>
          <div className="intro-image">
            <Image src="/maknae-working.png" alt="일하는 막내" width={500} height={500} style={{ objectFit: 'contain' }} />
          </div>
        </div>
      </section>

      {/* ====== CHRIT Pipeline ====== */}
      <section className="landing-section dark-section" id="pipeline">
        <div className="section-header">
          <h2 className="section-title">
            <span className="gradient-text">CHRIT</span> 파이프라인
          </h2>
          <p className="section-subtitle">Capture → Highlight → Report → Insight → Task, 찌릿하는 순간에 모든 게 끝납니다.</p>
        </div>

        <div className="chrit-pipeline">
          {pipeline.map((step, i) => (
            <div key={i} className={`chrit-step ${activeStep === i ? 'active' : ''}`} onMouseEnter={() => setActiveStep(i)}>
              <div className="chrit-letter" style={{ color: step.color }}>
                {step.letter}
                {activeStep === i && <span className="chrit-spark">⚡</span>}
              </div>
              <div className="chrit-word" style={{ color: step.color }}>{step.word}</div>
              <div className="chrit-icon" style={{ background: `${step.color}12`, borderColor: `${step.color}40` }}>
                <step.icon size={24} color={step.color} />
              </div>
              <p className="chrit-desc">{step.desc}</p>
              {i < 4 && <div className="chrit-connector" style={{ background: step.color }} />}
            </div>
          ))}
        </div>
      </section>

      {/* ====== 실시간 데모 Section ====== */}
      <section className="landing-section">
        <div className="section-header">
          <h2 className="section-title">어떤 미팅이든, 막내가 정리합니다</h2>
          <p className="section-subtitle">5개 전문 도메인에 최적화된 AI가 도메인별 맞춤 분석을 제공합니다.</p>
        </div>
        <div className="usecase-grid">
          {[
            { title: '소프트웨어 개발', desc: '요구사항을 PRD와 DB 스키마로 즉시 변환', icon: '💻', color: '#3182f6' },
            { title: 'B2B 영업', desc: '고객 니즈를 포착하고 제안서 초안 자동 생성', icon: '🤝', color: '#4a9eff' },
            { title: '마케팅 기획', desc: '캠페인 전략과 KPI 트래킹 구조 설계', icon: '📣', color: '#3182f6' },
            { title: 'HR / 채용', desc: '면접 분석 → JD 초안 + 평가 기준 도출', icon: '👥', color: '#4a9eff' },
          ].map((uc, i) => (
            <div key={i} className="usecase-card" style={{ borderColor: `${uc.color}30` }}>
              <span className="usecase-icon">{uc.icon}</span>
              <h3>{uc.title}</h3>
              <p>{uc.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ====== 신뢰 Section ====== */}
      <section className="landing-section dark-section">
        <div className="trust-grid">
          <div className="trust-item">
            <Shield size={32} color="#3182f6" />
            <h3>보안 최우선</h3>
            <p>업로드 파일은 분석 즉시 서버에서 파기. 원본이 남지 않습니다.</p>
          </div>
          <div className="trust-item">
            <Users size={32} color="#4a9eff" />
            <h3>데이터 격리</h3>
            <p>사용자별 완전한 격리. 당신의 회의록은 당신만 접근 가능합니다.</p>
          </div>
          <div className="trust-item">
            <MessageSquare size={32} color="#3182f6" />
            <h3>막내에게 물어보세요</h3>
            <p>"3달 전 미팅에서 뭐라고 했지?" — 막내가 기억하고 답합니다.</p>
          </div>
        </div>
      </section>

      {/* ====== CTA Section ====== */}
      <section className="landing-cta-section">
        <div className="cta-character">
          <Image src="/maknae.png" alt="막내" width={120} height={120} style={{ objectFit: 'contain' }} />
        </div>
        <h2 className="cta-title">
          다음 회의부터,<br />
          <span className="gradient-text">막내에게 맡기세요.</span>
        </h2>
        <p className="cta-subtitle">무료 3회 분석으로 직접 체험하세요. 찌릿 ⚡</p>
        <Link href="/app" className="hero-btn primary" style={{ fontSize: '1.1rem', padding: '1rem 2.5rem' }}>
          <Zap size={20} /> 지금 시작하기
        </Link>
      </section>

      {/* ====== Footer ====== */}
      <footer className="landing-footer">
        <div className="footer-content">
          <div className="footer-brand">
            <Image src="/icon-192.png" alt="CHRIT" width={28} height={28} style={{ borderRadius: '6px' }} />
            <span>CHRIT</span>
            <span className="footer-kr">찌릿</span>
          </div>
          <p className="footer-tagline">Capture · Highlight · Report · Insight · Task</p>
          <div className="footer-links">
            <Link href="/app">분석 시작</Link>
            <Link href="/pricing">요금제</Link>
            <Link href="/login">로그인</Link>
          </div>
          <p className="footer-copy">© 2026 CHRIT (chrit.kr). All rights reserved.</p>
        </div>
      </footer>
    </main>
  );
}

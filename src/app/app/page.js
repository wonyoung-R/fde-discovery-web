'use client';
import { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AudioLines, Wind, FileText, Database, CheckSquare, RefreshCw, Mail, AlignLeft } from 'lucide-react';

import Header from '@/components/Header';
import DomainSelector, { DOMAINS, getDomainIcon } from '@/components/DomainSelector';
import AudioRecorder from '@/components/AudioRecorder';
import FileDropzone from '@/components/FileDropzone';
import StepIndicator from '@/components/StepIndicator';
import RefineControl from '@/components/RefineControl';
import ChatDrawer from '@/components/ChatDrawer';
import ExportPanel from '@/components/ExportPanel';
import { useAuth } from '@/lib/AuthContext';

export default function Home() {
  // Core States
  const [file, setFile] = useState(null);
  const [selectedDomain, setSelectedDomain] = useState('software-dev');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [results, setResults] = useState(null);
  const [transcript, setTranscript] = useState('');
  const [refiningSection, setRefiningSection] = useState(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [resultTab, setResultTab] = useState('result'); // 'result' | 'transcript'
  const [elapsedTime, setElapsedTime] = useState(0);
  const elapsedRef = useRef(null);

  // Typing animation states
  const [visibleSections, setVisibleSections] = useState([]);
  const [typingSection, setTypingSection] = useState(null);
  const [typedContent, setTypedContent] = useState({});
  const typingRef = useRef(null);

  const currentDomain = DOMAINS.find(d => d.id === selectedDomain) || DOMAINS[0];
  const DomainIcon = getDomainIcon(currentDomain.icon);

  // ====== 타이핑 애니메이션 ======
  useEffect(() => {
    if (!results) return;
    const sections = ['summary', 'prd', 'actionItems', 'databaseSchema'];
    let sectionIdx = 0;

    const revealNext = () => {
      if (sectionIdx >= sections.length) {
        setTypingSection(null);
        return;
      }
      const section = sections[sectionIdx];
      setTypingSection(section);
      setVisibleSections(prev => [...prev, section]);

      const content = section === 'actionItems'
        ? (Array.isArray(results.analysis[section]) ? results.analysis[section].join('\n') : results.analysis[section])
        : results.analysis[section] || '';

      let charIdx = 0;
      const speed = Math.max(2, Math.min(8, 800 / content.length)); // 적응형 속도

      typingRef.current = setInterval(() => {
        charIdx += Math.ceil(content.length / 60); // ~60 프레임에 완료
        if (charIdx >= content.length) {
          charIdx = content.length;
          clearInterval(typingRef.current);
          setTypedContent(prev => ({ ...prev, [section]: content }));
          sectionIdx++;
          setTimeout(revealNext, 300);
        } else {
          setTypedContent(prev => ({ ...prev, [section]: content.substring(0, charIdx) }));
        }
      }, speed);
    };

    setVisibleSections([]);
    setTypedContent({});
    setTimeout(revealNext, 500);

    return () => clearInterval(typingRef.current);
  }, [results]);

  const { credits, decrementCredit } = useAuth();

  // ====== 분석 API (Step 진행 시뮬레이션 포함) ======
  const handleAnalyze = async () => {
    if (!file) return;

    // 크레딧 확인
    if (credits <= 0) {
      setErrorMsg('분석 횟수를 모두 사용했습니다. Pro 요금제로 업그레이드하세요!');
      return;
    }

    setIsAnalyzing(true);
    setAnalysisStep(1);
    setErrorMsg('');
    setResults(null);
    setElapsedTime(0);
    setResultTab('result');

    // 경과 시간 타이머
    elapsedRef.current = setInterval(() => setElapsedTime(t => t + 1), 1000);

    // 텍스트 파일이면 STT 스킵
    const isText = file.name?.endsWith('.txt');

    try {
      // Step 1: STT 변환
      if (!isText) {
        await new Promise(r => setTimeout(r, 800));
      }
      setAnalysisStep(2);

      // Step 2~3: AI 분석 + 문서 생성 (실제 API 호출)
      const formData = new FormData();
      formData.append('file', file);
      formData.append('domain', selectedDomain);

      // Step 3 시뮬레이션 (API 호출 중 일정 시간 후 전환)
      const stepTimer = setTimeout(() => setAnalysisStep(3), 3000);

      const response = await fetch('/api/analyze', { method: 'POST', body: formData });
      clearTimeout(stepTimer);

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || '분석 중 서버 오류가 발생했습니다.');

      setAnalysisStep(4);
      await new Promise(r => setTimeout(r, 600));

      setResults(data);
      setTranscript(data.transcript || '');

      // 히스토리 저장 (localStorage)
      try {
        const history = JSON.parse(localStorage.getItem('whistle-history') || '[]');
        history.push({
          projectId: data.projectId,
          domain: data.domain || selectedDomain,
          analysis: data.analysis,
          fileName: file?.name || 'unknown',
          timestamp: new Date().toISOString(),
        });
        localStorage.setItem('whistle-history', JSON.stringify(history));
      } catch { }

      // 크레딧 차감
      await decrementCredit();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsAnalyzing(false);
      setAnalysisStep(0);
      clearInterval(elapsedRef.current);
    }
  };

  // ====== 재생성 ======
  const handleRefine = async (section, feedback) => {
    if (!results) return;
    setRefiningSection(section);

    try {
      const prev = section === 'actionItems'
        ? results.analysis.actionItems?.join?.('\n') || results.analysis.actionItems
        : results.analysis[section];

      const res = await fetch('/api/analyze/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section, previousResult: prev, userFeedback: feedback, transcript, domain: results.domain || selectedDomain }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '재생성 실패');

      setResults(p => ({ ...p, analysis: { ...p.analysis, [section]: data.refined } }));
      setTypedContent(p => ({
        ...p,
        [section]: typeof data.refined === 'string' ? data.refined : data.refined?.join?.('\n') || JSON.stringify(data.refined)
      }));
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setRefiningSection(null);
    }
  };

  const handleFileReady = (f) => {
    setFile(f);
    setErrorMsg('');
  };

  // 타이핑 중인 콘텐츠 또는 최종 콘텐츠 가져오기
  const getContent = (section) => {
    if (typedContent[section] !== undefined) return typedContent[section];
    if (!results) return '';
    const val = results.analysis[section];
    return Array.isArray(val) ? val.join('\n') : val || '';
  };

  const isSectionVisible = (section) => visibleSections.includes(section);
  const isSectionTyping = (section) => typingSection === section;

  return (
    <main style={{ padding: 0, minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header />

      <div className="layout-split">
        {/* ====== 좌측 패널 ====== */}
        <section className="left-panel animate-fade-in">
          <div style={{ marginBottom: '2rem' }}>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AudioLines size={20} color="var(--primary)" /> 미팅 오디오 입력
            </h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--muted)', lineHeight: 1.5 }}>
              직접 녹음하거나 파일을 업로드하세요.<br />보안을 위해 분석 완료 즉시 원본은 파기됩니다.
            </p>
          </div>

          <DomainSelector selectedDomain={selectedDomain} onSelect={setSelectedDomain} />
          <AudioRecorder onFileReady={handleFileReady} />
          <div style={{ textAlign: 'center', color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '2rem' }}>또는</div>
          <FileDropzone onFileReady={handleFileReady} />

          {/* 파일 선택 + 분석 버튼 */}
          {file && (
            <div className="animate-fade-in" style={{ marginTop: 'auto', paddingTop: '2rem' }}>
              <div className="analysis-trigger" style={{ borderColor: `${currentDomain.color}33` }}>
                <p style={{ color: currentDomain.color, fontWeight: 500, fontSize: '0.9rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckSquare size={16} /> {file.name}
                </p>
                <p style={{ color: 'var(--muted)', fontSize: '0.75rem', marginBottom: '1rem' }}>
                  도메인: <strong style={{ color: currentDomain.color }}>{currentDomain.name}</strong>
                </p>
                {file.type?.includes('audio') && (
                  <audio controls src={URL.createObjectURL(file)} style={{ width: '100%', marginBottom: '1rem', height: '36px' }} />
                )}
                <button
                  className="btn-primary analyze-btn"
                  style={{ background: `linear-gradient(135deg, ${currentDomain.color} 0%, ${currentDomain.color}cc 100%)`, opacity: isAnalyzing ? 0.7 : 1 }}
                  onClick={handleAnalyze}
                  disabled={isAnalyzing}
                >
                  {isAnalyzing
                    ? <><RefreshCw size={18} className="animate-spin" /> 분석 진행 중...</>
                    : `${currentDomain.name} 분석 시작`}
                </button>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="error-banner">{errorMsg}</div>
          )}
        </section>

        {/* ====== 우측 패널 ====== */}
        <section className="right-panel animate-fade-in animate-delay-100 relative">
          {/* 분석 중: Step Indicator */}
          {isAnalyzing && !results ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '3rem' }}>
              <StepIndicator currentStep={analysisStep} domainColor={currentDomain.color} />
              <div className="elapsed-timer">
                <span className="elapsed-dot" />
                {Math.floor(elapsedTime / 60).toString().padStart(2, '0')}:{(elapsedTime % 60).toString().padStart(2, '0')}
              </div>
            </div>
          ) : !results ? (
            /* 빈 화면 */
            <div className="empty-state">
              <Wind size={80} color="var(--border)" strokeWidth={1} style={{ marginBottom: '1.5rem' }} />
              <h2 style={{ fontSize: '1.5rem', color: 'var(--muted)', fontWeight: 400 }}>분석 대기 중</h2>
              <p style={{ color: 'var(--muted)', marginTop: '0.5rem' }}>좌측에서 도메인을 선택하고 오디오를 캡처하면 AI가 문서를 추출합니다.</p>
            </div>
          ) : (
            /* 결과 화면 */
            <>
              {/* 도메인 배지 + 탭 전환 */}
              <div className="result-tab-bar">
                <div className="domain-badge">
                  {DomainIcon && <DomainIcon size={16} color={currentDomain.color} />}
                  <span style={{ color: currentDomain.color, fontWeight: 600 }}>{currentDomain.name}</span>
                  <span style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>{elapsedTime}초 완료</span>
                </div>
                <div className="tab-switcher">
                  <button className={`tab-btn ${resultTab === 'result' ? 'active' : ''}`} onClick={() => setResultTab('result')}>
                    <FileText size={14} /> AI 분석 결과
                  </button>
                  <button className={`tab-btn ${resultTab === 'transcript' ? 'active' : ''}`} onClick={() => setResultTab('transcript')}>
                    <AlignLeft size={14} /> 원문 전사본
                  </button>
                </div>
              </div>

              {/* === 결과 탭 === */}
              {resultTab === 'result' && (
                <div className="custom-scrollbar result-content">

                  {/* 1. 요약 */}
                  {isSectionVisible('summary') && (
                    <div className={`result-section ${isSectionTyping('summary') ? 'typing' : 'reveal'}`}>
                      <h3 className="result-heading">
                        <FileText size={24} color={currentDomain.color} /> {currentDomain.outputLabels.summary}
                        {isSectionTyping('summary') && <span className="typing-cursor" />}
                      </h3>
                      <div className="result-body">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{getContent('summary')}</ReactMarkdown>
                      </div>
                      {!isSectionTyping('summary') && <RefineControl section="summary" onRefine={handleRefine} isRefining={refiningSection === 'summary'} />}
                    </div>
                  )}

                  {/* 2. PRD */}
                  {isSectionVisible('prd') && (
                    <div className={`result-section ${isSectionTyping('prd') ? 'typing' : 'reveal'}`}>
                      <h3 className="result-heading">
                        <Database size={24} color={currentDomain.color} /> {currentDomain.outputLabels.prd}
                        {isSectionTyping('prd') && <span className="typing-cursor" />}
                      </h3>
                      <div className="result-body">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{getContent('prd')}</ReactMarkdown>
                      </div>
                      {!isSectionTyping('prd') && <RefineControl section="prd" onRefine={handleRefine} isRefining={refiningSection === 'prd'} />}
                    </div>
                  )}

                  {/* 3. Action Items */}
                  {isSectionVisible('actionItems') && (
                    <div className={`result-section action-section ${isSectionTyping('actionItems') ? 'typing' : 'reveal'}`}>
                      <h3 className="result-heading" style={{ color: '#f59e0b' }}>
                        <CheckSquare size={20} /> {currentDomain.outputLabels.actionItems}
                        {isSectionTyping('actionItems') && <span className="typing-cursor" />}
                      </h3>
                      <ul className="action-list">
                        {(getContent('actionItems') || '').split('\n').filter(Boolean).map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                      {!isSectionTyping('actionItems') && <RefineControl section="actionItems" onRefine={handleRefine} isRefining={refiningSection === 'actionItems'} />}
                    </div>
                  )}

                  {/* 4. 스키마 */}
                  {isSectionVisible('databaseSchema') && (
                    <div className={`result-section schema-section ${isSectionTyping('databaseSchema') ? 'typing' : 'reveal'}`}>
                      <h3 className="result-heading">
                        <Database size={24} color={currentDomain.color} /> {currentDomain.outputLabels.databaseSchema}
                        {isSectionTyping('databaseSchema') && <span className="typing-cursor" />}
                      </h3>
                      <div className="schema-visual">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{getContent('databaseSchema')}</ReactMarkdown>
                      </div>
                      {!isSectionTyping('databaseSchema') && <RefineControl section="databaseSchema" onRefine={handleRefine} isRefining={refiningSection === 'databaseSchema'} />}
                    </div>
                  )}
                </div>
              )}

              {/* === 원문 탭 === */}
              {resultTab === 'transcript' && (
                <div className="custom-scrollbar result-content transcript-view">
                  <div className="result-section reveal">
                    <h3 className="result-heading">
                      <AlignLeft size={24} color="var(--primary)" /> 미팅 원문 (Transcript)
                    </h3>
                    <div className="transcript-body">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{transcript || '전사본이 없습니다.'}</ReactMarkdown>
                    </div>
                    <div className="transcript-meta">
                      <span>파일: {results.domain}</span>
                      <span>문자 수: {transcript?.length?.toLocaleString() || 0}자</span>
                      <span>프로젝트: {results.projectId?.substring(0, 8)}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* 하단 액션 바 */}
              <div className="result-action-bar">
                <span style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>프로젝트 ID: {results.projectId?.substring(0, 8)}</span>
                <ExportPanel results={results} domainName={currentDomain.name} />
              </div>
            </>
          )}

          <ChatDrawer isOpen={isChatOpen} onToggle={() => setIsChatOpen(!isChatOpen)} />
        </section>
      </div>
    </main>
  );
}

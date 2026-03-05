'use client';
import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Mic, Square, Pause, Play, UploadCloud, Mail, FileText, Database, CheckSquare, RefreshCw, AudioLines, Wind, Sparkles, X, Send } from 'lucide-react';

export default function Home() {
  // UI States
  const [isHovered, setIsHovered] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [results, setResults] = useState(null);

  // ====== Chat / Assistant States ======
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    { role: 'assistant', content: '이번 회의와 관련하여 궁금한 내용이나 지나간 과거 미팅과의 비교가 필요하신가요?' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);

  // Audio/File States
  const [file, setFile] = useState(null);
  const [recordState, setRecordState] = useState('idle'); // idle | recording | paused | stopped
  const [recordingTime, setRecordingTime] = useState(0); // 녹음 시간 (초 단위)

  // MediaRecorder Refs
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // ====== 0. 타이머 로직 ======
  useEffect(() => {
    let interval;
    if (recordState === 'recording') {
      interval = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } else if (recordState === 'stopped' || recordState === 'idle') {
      clearInterval(interval);
    } else if (recordState === 'paused') {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [recordState]);

  const formatTime = (totalSeconds) => {
    const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const s = (totalSeconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // ====== 1. 녹음기 로직 (MediaRecorder API) ======
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioFile = new File([audioBlob], `meeting-record-${new Date().getTime()}.webm`, { type: 'audio/webm' });
        setFile(audioFile);

        // Stop all tracks to release mic
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setRecordState('recording');
      setErrorMsg('');
      setFile(null); // 새로운 녹음 시작 시 기존 파일 초기화
      setRecordingTime(0); // 타이머 초기화
    } catch (err) {
      setErrorMsg('마이크 접근 권한을 허용해주세요.');
      console.error(err);
    }
  };

  const pauseRecording = () => {
    if (mediaRecorderRef.current && recordState === 'recording') {
      mediaRecorderRef.current.pause();
      setRecordState('paused');
    }
  };

  const resumeRecording = () => {
    if (mediaRecorderRef.current && recordState === 'paused') {
      mediaRecorderRef.current.resume();
      setRecordState('recording');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && (recordState === 'recording' || recordState === 'paused')) {
      mediaRecorderRef.current.stop();
      setRecordState('stopped');
    }
  };

  // ====== 2. 분석 API 호출 ======
  const handleAnalyze = async () => {
    if (!file) return;
    setIsAnalyzing(true);
    setErrorMsg('');
    setResults(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || '분석 중 서버 오류가 발생했습니다.');

      setResults(data);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSendEmail = () => {
    alert('가입하신 이메일로 마크다운 결과가 성공적으로 전송되었습니다.');
  };

  // ====== 3. 챗봇 핸들러 ======
  const handleChatSubmit = async (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg = chatInput.trim();
    const newMessages = [...chatMessages, { role: 'user', content: userMsg }];
    setChatMessages(newMessages);
    setChatInput('');
    setIsChatting(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages,
          userId: 'demo-user-123' // 임시 User ID 고정
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '답변 생성 실패');

      setChatMessages(prev => [...prev, {
        role: 'assistant',
        content: data.response
      }]);
    } catch (err) {
      setChatMessages(prev => [...prev, {
        role: 'assistant',
        content: `오류가 발생했습니다: ${err.message}`
      }]);
    } finally {
      setIsChatting(false);
    }
  };

  // CSS for Soundwave based on state
  const soundwaveClass = recordState === 'recording' ? 'soundwave-container recording'
    : recordState === 'paused' ? 'soundwave-container paused'
      : 'soundwave-container';

  return (
    <main style={{ padding: '0', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

      {/* ====== GNB Header ====== */}
      <header style={{ padding: '1.2rem 2rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(9, 9, 11, 0.8)', backdropFilter: 'blur(12px)', position: 'sticky', top: 0, zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
          {/* Logo 아이콘 (휘파람 + 음파) */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', background: 'var(--primary)', borderRadius: '12px', color: 'white' }}>
            <Wind size={24} />
          </div>
          <h1 style={{ fontSize: '1.4rem', margin: 0, fontWeight: 600, letterSpacing: '-0.5px' }}>
            Whistle <span style={{ color: 'var(--muted)', fontWeight: 400 }}>AI</span>
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.95rem', color: 'var(--muted)' }}>남은 크레딧: <strong style={{ color: '#f59e0b' }}>450</strong> ⚡️</span>
          <button className="btn-primary" style={{ padding: '0.5rem 1.2rem', fontSize: '0.9rem' }}>플랜 업그레이드</button>
        </div>
      </header>

      {/* ====== 메인 레이아웃 (Split Layout) ====== */}
      <div className="layout-split" style={{ flex: 1, display: 'flex', flexWrap: 'wrap' }}>

        {/* LNB (좌측): 오디오 제어 및 업로드 */}
        <section className="animate-fade-in" style={{ flex: '1 1 350px', maxWidth: '450px', padding: '2rem', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: 'var(--background)' }}>

          <div style={{ marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AudioLines size={20} color="var(--primary)" /> 미팅 오디오 입력
            </h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--muted)', lineHeight: 1.5 }}>
              직접 녹음하거나 파일을 업로드하세요.<br />보안을 위해 분석 완료 즉시 원본은 파기됩니다.
            </p>
          </div>

          {/* 1) 녹음기 UI 영역 */}
          <div className="glass-panel" style={{ padding: '2.5rem 1.5rem', textAlign: 'center', marginBottom: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>

            {/* 음파 비주얼라이저 애니메이션 */}
            <div className={soundwaveClass} style={{ marginBottom: '2rem' }}>
              <div className="sound-bar"></div><div className="sound-bar"></div>
              <div className="sound-bar"></div><div className="sound-bar"></div>
              <div className="sound-bar"></div><div className="sound-bar"></div>
              <div className="sound-bar"></div>
            </div>

            <div style={{ display: 'flex', gap: '1.5rem', justifyContent: 'center', alignItems: 'center' }}>
              {/* 녹음/일시정지/재개 버튼 분기 */}
              {recordState === 'idle' || recordState === 'stopped' ? (
                <button className="btn-icon record-btn" onClick={startRecording} title="녹음 시작">
                  <Mic size={24} fill="white" />
                </button>
              ) : recordState === 'recording' ? (
                <button className="btn-icon pause-btn" onClick={pauseRecording} title="일시 정지">
                  <Pause size={24} fill="white" />
                </button>
              ) : (
                <button className="btn-icon record-btn" onClick={resumeRecording} title="녹음 재개">
                  <Play size={24} fill="white" />
                </button>
              )}

              {/* 정지 버튼 (녹음/일시정지 중일 때만 활성화) */}
              <button
                className="btn-icon stop-btn"
                onClick={stopRecording}
                title="녹음 정지"
                style={{ opacity: (recordState === 'idle' || recordState === 'stopped') ? 0.3 : 1, pointerEvents: (recordState === 'idle' || recordState === 'stopped') ? 'none' : 'auto' }}
              >
                <Square size={20} fill="#ef4444" color="#ef4444" />
              </button>
            </div>
            <p style={{ marginTop: '1rem', fontSize: '1rem', color: recordState === 'recording' ? '#ef4444' : 'var(--muted)', fontWeight: 600 }}>
              {recordState === 'recording' ? `🟢 ${formatTime(recordingTime)}` : recordState === 'paused' ? `⏸ 일시 정지 (${formatTime(recordingTime)})` : '대기 중'}
            </p>
          </div>

          <div style={{ textAlign: 'center', color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '2rem' }}>또는</div>

          {/* 2) 파일 업로드 영역 */}
          <div
            className={`dropzone glass-panel ${isHovered ? 'active' : ''}`}
            style={{ padding: '2rem 1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', borderStyle: 'dashed', background: 'transparent' }}
            onDragOver={(e) => { e.preventDefault(); setIsHovered(true); }}
            onDragLeave={() => setIsHovered(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsHovered(false);
              if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                setFile(e.dataTransfer.files[0]);
                setRecordState('stopped');
              }
            }}
            onClick={() => document.getElementById('fileUpload').click()}
          >
            <UploadCloud size={32} color="var(--muted)" style={{ marginBottom: '1rem' }} />
            <h3 style={{ fontSize: '1rem', marginBottom: '0.3rem', color: 'var(--foreground)' }}>PC에서 파일 첨부</h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>.mp3, .m4a, .txt (Max 25MB)</p>
            <input
              type="file" id="fileUpload" style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  setFile(e.target.files[0]);
                  setRecordState('stopped');
                }
              }}
            />
          </div>

          {/* 3) 분석 트리거 영역 */}
          {file && (
            <div className="animate-fade-in" style={{ marginTop: 'auto', paddingTop: '2rem' }}>
              <div style={{ padding: '1.2rem', background: 'rgba(59, 130, 246, 0.05)', borderRadius: '12px', border: '1px solid var(--primary-glow)' }}>
                <p style={{ color: 'var(--primary)', fontWeight: '500', fontSize: '0.9rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckSquare size={16} /> {file.name}
                </p>

                {file.type.includes('audio') && (
                  <audio controls src={URL.createObjectURL(file)} style={{ width: '100%', marginBottom: '1rem', height: '36px' }} />
                )}

                <button
                  className="btn-primary"
                  style={{ width: '100%', padding: '1rem', fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', opacity: isAnalyzing ? 0.7 : 1, cursor: isAnalyzing ? 'not-allowed' : 'pointer' }}
                  onClick={handleAnalyze}
                  disabled={isAnalyzing}
                >
                  {isAnalyzing ? <><RefreshCw size={18} className="animate-spin" /> 분석 진행 중...</> : '분석 시작 (10 ⚡️ 차감)'}
                </button>
              </div>
            </div>
          )}

          {errorMsg && (
            <div style={{ marginTop: '1.5rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', color: '#f87171', padding: '1rem', borderRadius: '8px', fontSize: '0.85rem' }}>
              {errorMsg}
            </div>
          )}
        </section>

        {/* Contents (우측): 텍스트 가독성 최우선 레이아웃 */}
        <section className="animate-fade-in animate-delay-100 relative" style={{ flex: '1 1 600px', padding: '0', background: 'var(--secondary)', display: 'flex', flexDirection: 'column', height: 'calc(100vh - 80px)' }}>

          {!results ? (
            // 빈 화면
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', opacity: 0.4 }}>
              <Wind size={80} color="var(--border)" strokeWidth={1} style={{ marginBottom: '1.5rem' }} />
              <h2 style={{ fontSize: '1.5rem', color: 'var(--muted)', fontWeight: 400 }}>분석 대기 중</h2>
              <p style={{ color: 'var(--muted)', marginTop: '0.5rem' }}>좌측에서 오디오를 캡처하면 AI가 코어 문서를 추출합니다.</p>
            </div>
          ) : (
            // 결과 화면
            <>
              {/* 스크롤 가능한 넓은 텍스트 영역 */}
              <div className="custom-scrollbar" style={{ flex: 1, overflowY: 'auto', padding: '3rem 4rem', display: 'flex', flexDirection: 'column', gap: '3rem' }}>

                {/* 1. 요약 */}
                <div>
                  <h3 style={{ color: 'var(--foreground)', fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.8rem', marginBottom: '1.5rem' }}>
                    <FileText size={24} color="var(--primary)" /> 미팅 코어 요약
                  </h3>
                  <div style={{ fontSize: '1.05rem', lineHeight: 1.8, color: 'var(--foreground)', background: 'transparent' }}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{results.analysis.summary}</ReactMarkdown>
                  </div>
                </div>

                {/* 2. PRD */}
                <div>
                  <h3 style={{ color: 'var(--foreground)', fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.8rem', marginBottom: '1.5rem' }}>
                    <Database size={24} color="var(--primary)" /> Product Requirement (PRD)
                  </h3>
                  <div style={{ fontSize: '1.05rem', lineHeight: 1.8, color: 'var(--foreground)' }}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{results.analysis.prd}</ReactMarkdown>
                  </div>
                </div>

                {/* 3. Action Items */}
                <div style={{ background: 'rgba(245, 158, 11, 0.05)', padding: '2rem', borderRadius: '12px', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
                  <h3 style={{ color: '#f59e0b', fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                    <CheckSquare size={20} /> Next Action Items
                  </h3>
                  <ul style={{ paddingLeft: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                    {results.analysis.actionItems?.map((item, idx) => (
                      <li key={idx} style={{ fontSize: '1.05rem', lineHeight: 1.6, color: 'var(--foreground)' }}>{item}</li>
                    ))}
                  </ul>
                </div>

                {/* 4. 스키마 */}
                <div style={{ marginBottom: '4rem' }}>
                  <h3 style={{ color: 'var(--foreground)', fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.8rem', marginBottom: '1.5rem' }}>
                    <Database size={24} color="var(--primary)" /> 데이터 스키마
                  </h3>
                  <div style={{ background: 'var(--background)', padding: '2rem', borderRadius: '12px', fontSize: '0.95rem', overflowX: 'auto', border: '1px solid var(--border)' }}>
                    <pre><code style={{ fontFamily: 'var(--font-geist-mono)' }}>{results.analysis.databaseSchema}</code></pre>
                  </div>
                </div>

              </div>

              {/* 하단 고정 기능/Action 영역 (Plan.md 기반 버튼) */}
              <div style={{ padding: '1.5rem 2rem', background: 'rgba(24, 24, 27, 0.9)', backdropFilter: 'blur(10px)', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>프로젝트 ID: {results.projectId.substring(0, 8)}</span>

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button className="btn-primary" style={{ background: 'var(--background)', border: '1px solid var(--border)', color: 'var(--foreground)', display: 'flex', alignItems: 'center', gap: '0.5rem' }} onClick={() => alert('프리미엄 요금제: 기존 회의록과 연계 RAG 검색이 가능합니다.')}>
                    <Database size={16} /> 히스토리 검색
                  </button>
                  <button className="btn-primary" style={{ background: '#0052CC', border: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem' }} onClick={() => alert('프리미엄 요금제: Jira / Trello 티켓이 자동 생성됩니다.')}>
                    <CheckSquare size={16} /> 워크플로우 동기화
                  </button>
                  <button className="btn-primary" onClick={handleSendEmail} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Mail size={16} /> MD 결과 이메일 발송
                  </button>
                </div>
              </div>

            </>
          )}

          {/* ====== 플로팅 AI Assistant (우측 하단) - 항상 노출 ====== */}
          <button
            className="btn-primary"
            style={{ position: 'absolute', bottom: '2rem', right: '2rem', width: '60px', height: '60px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 32px rgba(59, 130, 246, 0.5)', zIndex: 100, padding: 0 }}
            onClick={() => setIsChatOpen(!isChatOpen)}
            title="AI Assistant 연동"
          >
            {isChatOpen ? <X size={28} /> : <Sparkles size={28} />}
          </button>

          {/* ====== AI 챗봇 사이드바 (Drawer UX) - 항상 노출 ====== */}
          <div style={{
            position: 'absolute', top: 0, right: isChatOpen ? 0 : '-420px', width: '400px', height: '100%',
            background: 'rgba(24, 24, 27, 0.95)', backdropFilter: 'blur(20px)', borderLeft: '1px solid var(--border)',
            transition: 'right 0.3s cubic-bezier(0.4, 0, 0.2, 1)', zIndex: 90, display: 'flex', flexDirection: 'column',
            boxShadow: isChatOpen ? '-10px 0 40px rgba(0,0,0,0.5)' : 'none'
          }}>
            <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
              <Sparkles size={20} color="var(--primary)" />
              <h3 style={{ fontSize: '1.1rem', margin: 0, color: 'var(--foreground)' }}>Ask AI (히스토리 지식 검색)</h3>
            </div>

            <div className="custom-scrollbar" style={{ flex: 1, padding: '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {chatMessages.map((msg, i) => (
                <div key={i} style={{
                  alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  background: msg.role === 'user' ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
                  padding: '1rem', borderRadius: '12px', maxWidth: '85%', fontSize: '0.95rem', lineHeight: 1.5,
                  border: msg.role === 'assistant' ? '1px solid var(--border)' : 'none'
                }} className="markdown-chat">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              ))}
              {isChatting && (
                <div style={{ alignSelf: 'flex-start', background: 'rgba(255,255,255,0.05)', padding: '1rem', borderRadius: '12px', fontSize: '0.9rem', color: 'var(--muted)' }}>
                  답변 생성 중...
                </div>
              )}
            </div>

            <form onSubmit={handleChatSubmit} style={{ padding: '1.5rem', borderTop: '1px solid var(--border)', display: 'flex', gap: '0.8rem', background: 'rgba(0,0,0,0.2)' }}>
              <input
                type="text"
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                placeholder="이전 문서와 비교하여 질문하세요..."
                style={{ flex: 1, padding: '0.8rem 1rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--foreground)', outline: 'none', fontSize: '0.9rem' }}
              />
              <button type="submit" disabled={isChatting || !chatInput.trim()} style={{ background: 'var(--primary)', border: 'none', borderRadius: '8px', width: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', opacity: (isChatting || !chatInput.trim()) ? 0.5 : 1 }}>
                <Send size={18} color="white" />
              </button>
            </form>
          </div>

        </section>

      </div>
    </main>
  );
}

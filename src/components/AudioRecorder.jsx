'use client';
import { useRef, useEffect, useState } from 'react';
import { Mic, Square, Pause, Play } from 'lucide-react';

export default function AudioRecorder({ onFileReady }) {
    const [recordState, setRecordState] = useState('idle');
    const [recordingTime, setRecordingTime] = useState(0);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);

    useEffect(() => {
        let interval;
        if (recordState === 'recording') {
            interval = setInterval(() => setRecordingTime(prev => prev + 1), 1000);
        }
        return () => clearInterval(interval);
    }, [recordState]);

    const formatTime = (s) => {
        const m = Math.floor(s / 60).toString().padStart(2, '0');
        const sec = (s % 60).toString().padStart(2, '0');
        return `${m}:${sec}`;
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) audioChunksRef.current.push(e.data);
            };
            mediaRecorder.onstop = () => {
                const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                const file = new File([blob], `meeting-record-${Date.now()}.webm`, { type: 'audio/webm' });
                onFileReady(file);
                stream.getTracks().forEach(t => t.stop());
            };

            mediaRecorder.start();
            setRecordState('recording');
            setRecordingTime(0);
        } catch {
            alert('마이크 접근 권한을 허용해주세요.');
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

    const soundwaveClass = recordState === 'recording' ? 'soundwave-container recording'
        : recordState === 'paused' ? 'soundwave-container paused' : 'soundwave-container';

    return (
        <div className="glass-panel" style={{ padding: '2.5rem 1.5rem', textAlign: 'center', marginBottom: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div className={soundwaveClass} style={{ marginBottom: '2rem' }}>
                {[...Array(7)].map((_, i) => <div key={i} className="sound-bar" />)}
            </div>

            <div style={{ display: 'flex', gap: '1.5rem', justifyContent: 'center', alignItems: 'center' }}>
                {recordState === 'idle' || recordState === 'stopped' ? (
                    <button className="btn-icon record-btn" onClick={startRecording} title="녹음 시작"><Mic size={24} fill="white" /></button>
                ) : recordState === 'recording' ? (
                    <button className="btn-icon pause-btn" onClick={pauseRecording} title="일시 정지"><Pause size={24} fill="white" /></button>
                ) : (
                    <button className="btn-icon record-btn" onClick={resumeRecording} title="녹음 재개"><Play size={24} fill="white" /></button>
                )}
                <button
                    className="btn-icon stop-btn" onClick={stopRecording} title="녹음 정지"
                    style={{ opacity: (recordState === 'idle' || recordState === 'stopped') ? 0.3 : 1, pointerEvents: (recordState === 'idle' || recordState === 'stopped') ? 'none' : 'auto' }}
                >
                    <Square size={20} fill="#ef4444" color="#ef4444" />
                </button>
            </div>

            <p style={{ marginTop: '1rem', fontSize: '1rem', color: recordState === 'recording' ? '#ef4444' : 'var(--muted)', fontWeight: 600 }}>
                {recordState === 'recording' ? `🟢 ${formatTime(recordingTime)}` : recordState === 'paused' ? `⏸ 일시 정지 (${formatTime(recordingTime)})` : '대기 중'}
            </p>
        </div>
    );
}

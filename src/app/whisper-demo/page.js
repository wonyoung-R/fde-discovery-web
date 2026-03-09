'use client';

import { useState, useRef } from 'react';
import { Mic, Square, Loader2 } from 'lucide-react';

export default function WhisperDemo() {
    const [isRecording, setIsRecording] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [transcript, setTranscript] = useState('');

    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);

    const startRecording = async () => {
        try {
            // 폰 또는 PC에서 마이크 접근 권한 요청
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);

            mediaRecorderRef.current.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };

            // 녹음이 정지되면 파일을 API로 전송함
            mediaRecorderRef.current.onstop = async () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                audioChunksRef.current = []; // 초기화
                await processAudio(audioBlob);
            };

            mediaRecorderRef.current.start();
            setIsRecording(true);
            setTranscript('');
        } catch (err) {
            console.error('Error accessing microphone', err);
            alert('마이크 접근에 실패했습니다. (HTTPS 보안 연결인지 확인하세요)');
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };

    const processAudio = async (audioBlob) => {
        setIsProcessing(true);

        // FormData에 오디오 넣기
        const formData = new FormData();
        formData.append('file', audioBlob, 'recording.webm');

        try {
            // 내부 API 호출 (PC의 터미널 명령어 실행됨)
            const response = await fetch('/api/whisper', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                throw new Error('음성 변환 실패');
            }

            const data = await response.json();
            setTranscript(data.transcript || '비어 있는 결과입니다.');
        } catch (error) {
            console.error(error);
            setTranscript(`오류가 발생했습니다: ${error.message}`);
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
            <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md flex flex-col items-center">

                <h1 className="text-2xl font-extrabold text-gray-900 mb-2">프라이빗 AI 음성녹음기</h1>
                <p className="text-gray-500 text-sm mb-8 text-center leading-relaxed">
                    녹음 버튼을 누르고 말을 해보세요!<br />
                    (데이터는 서버로 가지 않고 내 PC에서 처리됩니다)
                </p>

                <div className="mb-10 relative">
                    {!isRecording ? (
                        <button
                            onClick={startRecording}
                            disabled={isProcessing}
                            className={`w-40 h-40 rounded-full flex flex-col items-center justify-center transition-all duration-300 ${isProcessing
                                    ? 'bg-gray-100 text-gray-400 border-4 border-gray-200'
                                    : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xl hover:shadow-indigo-500/50 hover:scale-105'
                                }`}
                        >
                            {isProcessing ? (
                                <Loader2 className="w-12 h-12 animate-spin mb-3 text-indigo-400" />
                            ) : (
                                <Mic className="w-12 h-12 mb-3 animate-bounce" />
                            )}
                            <span className="font-semibold text-lg">{isProcessing ? 'AI 해석 중...' : 'STT 시작'}</span>
                        </button>
                    ) : (
                        <button
                            onClick={stopRecording}
                            className="w-40 h-40 rounded-full bg-red-500 text-white flex flex-col items-center justify-center shadow-xl shadow-red-500/50 animate-pulse hover:bg-red-600 transition-colors"
                        >
                            <Square className="w-12 h-12 mb-3" fill="currentColor" />
                            <span className="font-semibold text-lg">녹음 완료</span>
                        </button>
                    )}

                    {isRecording && (
                        <div className="absolute -bottom-8 w-full text-center">
                            <span className="text-red-500 font-medium text-sm animate-pulse flex items-center justify-center">
                                <span className="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
                                녹음 중... (완료하려면 클릭)
                            </span>
                        </div>
                    )}
                </div>

                <div className="w-full">
                    <p className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-2 ml-1">AI 변환 결과</p>
                    <div className="w-full bg-indigo-50/50 border border-indigo-100 rounded-xl p-5 min-h-[150px] whitespace-pre-wrap transition-all">
                        <p className={`text-lg font-medium leading-relaxed ${transcript ? 'text-gray-800' : 'text-gray-400 italic text-center mt-8'}`}>
                            {transcript || '여기에 텍스트가 표시됩니다...'}
                        </p>
                    </div>
                </div>

            </div>
        </div>
    );
}

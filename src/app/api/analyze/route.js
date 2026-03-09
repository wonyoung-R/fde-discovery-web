import { NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import OpenAI from 'openai';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { createClient } from '@supabase/supabase-js';
import { exec } from 'child_process';
import { promisify } from 'util';
import { buildAnalysisPrompt } from '@/lib/promptTemplates';

const execPromise = promisify(exec);

export const maxDuration = 900; // 15분

// Initialize APIs
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Supabase Init
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

// ====== 유틸리티 ======

/** Auth 헤더에서 userId 추출. 실패 시 anonymous 폴백 */
function extractUserId(req) {
    const authHeader = req.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
        try {
            const token = authHeader.split(' ')[1];
            const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
            return payload.sub || `anon-${uuidv4().substring(0, 8)}`;
        } catch {
            return `anon-${uuidv4().substring(0, 8)}`;
        }
    }
    return `anon-${uuidv4().substring(0, 8)}`;
}

/** 파일/디렉토리 안전 삭제 */
function safeCleanup(dirPath) {
    try {
        if (fs.existsSync(dirPath)) {
            fs.rmSync(dirPath, { recursive: true, force: true });
            console.log(`[Cleanup] 삭제 완료: ${dirPath}`);
        }
    } catch (err) {
        console.error(`[Cleanup Error] ${err.message}`);
    }
}

/** Gemini 분석 (재시도 포함) */
async function analyzeWithGemini(prompt, retries = 2) {
    const model = genAI.getGenerativeModel({
        model: "gemini-2.5-flash",
        generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
                type: SchemaType.OBJECT,
                properties: {
                    summary: { type: SchemaType.STRING, description: "회의 핵심 요약본 (마크다운 포맷)" },
                    prd: { type: SchemaType.STRING, description: "도출된 요구사항 및 MVP 범위(PRD 문서, 마크다운 포맷)" },
                    actionItems: {
                        type: SchemaType.ARRAY,
                        items: { type: SchemaType.STRING },
                        description: "즉각적으로 수행해야 할 Action Item 리스트"
                    },
                    databaseSchema: { type: SchemaType.STRING, description: "추출된 데이터베이스 스키마 정보 (마크다운 표)" }
                },
                required: ["summary", "prd", "actionItems", "databaseSchema"]
            }
        }
    });

    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const result = await model.generateContent(prompt);
            const text = result.response.text();
            return JSON.parse(text);
        } catch (err) {
            console.error(`[Gemini 시도 ${attempt + 1}/${retries + 1}] ${err.message}`);
            if (attempt === retries) {
                throw new Error('AI 분석 결과 생성에 실패했습니다. 잠시 후 다시 시도해주세요.');
            }
            await new Promise(r => setTimeout(r, 1000)); // 1초 대기 후 재시도
        }
    }
}

/** 로컬 Whisper STT (타임아웃 포함) */
async function runWhisperSTT(filePath, outputDir, timeoutMs = 900000) {
    const baseName = path.basename(filePath, path.extname(filePath));
    const whisperCmd = `whisper "${filePath}" --model tiny --language ko --output_format txt --output_dir "${outputDir}"`;
    console.log(`[Whisper] Executing: ${whisperCmd}`);

    try {
        await Promise.race([
            execPromise(whisperCmd),
            new Promise((_, reject) => setTimeout(() => reject(new Error('STT_TIMEOUT')), timeoutMs)),
        ]);
    } catch (err) {
        if (err.message === 'STT_TIMEOUT') {
            throw new Error('음성 인식 시간이 초과되었습니다 (15분). 파일 크기를 줄여주세요.');
        }
        throw new Error(`음성 인식에 실패했습니다. 오디오 파일을 확인해주세요. (${err.message.substring(0, 100)})`);
    }

    const txtFilePath = path.join(outputDir, `${baseName}.txt`);
    if (!fs.existsSync(txtFilePath)) {
        throw new Error('음성 인식 결과 파일을 찾을 수 없습니다. 오디오 형식을 확인해주세요. (mp3, m4a, wav 지원)');
    }

    const transcript = fs.readFileSync(txtFilePath, 'utf8').trim();
    if (!transcript || transcript.length < 10) {
        throw new Error('음성에서 텍스트를 추출할 수 없었습니다. 오디오 품질을 확인해주세요.');
    }

    return transcript;
}

// ====== 메인 핸들러 ======
export async function POST(req) {
    const projectId = uuidv4();
    const baseUploadDir = path.join(process.cwd(), 'uploads', projectId);

    try {
        // 1. 디렉토리 생성
        fs.mkdirSync(baseUploadDir, { recursive: true });

        const formData = await req.formData();
        const file = formData.get('file');
        const domain = formData.get('domain') || 'software-dev';

        if (!file) {
            return NextResponse.json({ error: '파일이 없습니다.' }, { status: 400 });
        }

        // 파일 크기 제한 (25MB)
        const maxSize = 25 * 1024 * 1024;
        if (file.size > maxSize) {
            return NextResponse.json({ error: '파일 크기가 25MB를 초과합니다.' }, { status: 400 });
        }

        // 2. 파일 저장
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const originalFileName = file.name || 'unknown.txt';
        const filePath = path.join(baseUploadDir, originalFileName);
        fs.writeFileSync(filePath, buffer);

        // 3. STT 처리
        let fullTranscript = '';

        if (originalFileName.endsWith('.txt')) {
            fullTranscript = buffer.toString('utf-8');
            if (!fullTranscript || fullTranscript.trim().length < 10) {
                throw new Error('텍스트 파일이 비어있거나 내용이 너무 짧습니다. (최소 10자)');
            }
        } else {
            console.log(`[Project: ${projectId}] Running local Whisper...`);
            fullTranscript = await runWhisperSTT(filePath, baseUploadDir);
        }

        // 4. LLM 분석 (Gemini, 재시도 포함)
        console.log(`[Project: ${projectId}] Analyzing with Gemini...`);
        const prompt = buildAnalysisPrompt(domain, fullTranscript);
        const analysis = await analyzeWithGemini(prompt);

        // 5. Supabase Vector RAG 저장 (비블로킹, 실패해도 결과는 반환)
        const userId = extractUserId(req);
        console.log(`[Project: ${projectId}] userId: ${userId}`);

        const embedText = `[도메인: ${domain}]\n\n[미팅 요약]\n${analysis.summary}\n\n[PRD 설계 내용]\n${analysis.prd}\n\n[데이터 스키마]\n${analysis.databaseSchema}`;

        // RAG는 비동기로 — 실패해도 사용자에게 결과 반환
        (async () => {
            try {
                if (!supabase) return;
                const embedResponse = await openai.embeddings.create({
                    model: "text-embedding-3-small",
                    input: embedText,
                    encoding_format: "float",
                });
                const embedding = embedResponse.data[0].embedding;

                const { error: dbError } = await supabase
                    .from('documents')
                    .insert({
                        user_id: userId,
                        project_id: projectId,
                        content: embedText,
                        metadata: { fileName: originalFileName, domain, timestamp: new Date().toISOString() },
                        embedding: embedding
                    });

                if (dbError) console.error('[Supabase RAG Error]', dbError);
                else console.log(`[Project: ${projectId}] Vector DB 저장 성공!`);
            } catch (embErr) {
                console.error('[Embedding Error (non-blocking)]', embErr.message);
            }
        })();

        // 6. 응답 반환
        const response = NextResponse.json({
            success: true,
            projectId,
            domain,
            transcript: fullTranscript,
            transcriptPreview: fullTranscript.substring(0, 500) + (fullTranscript.length > 500 ? '...' : ''),
            analysis
        });

        // 🔒 7. 원본 파일 즉시 파기 (보안 원칙)
        safeCleanup(baseUploadDir);

        return response;

    } catch (error) {
        console.error('API Error:', error);

        // 에러 시에도 반드시 정리
        safeCleanup(baseUploadDir);

        // 사용자 친화적 에러 메시지
        const userMessage = error.message.includes('음성')
            || error.message.includes('텍스트')
            || error.message.includes('AI 분석')
            || error.message.includes('파일')
            ? error.message
            : '분석 중 예상치 못한 오류가 발생했습니다. 잠시 후 다시 시도해주세요.';

        return NextResponse.json({ error: userMessage }, { status: 500 });
    }
}

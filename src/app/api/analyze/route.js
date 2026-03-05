import { NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import { chunkAudioIfNeeded } from '../../../lib/audioChunker';
import OpenAI from 'openai';
import { GoogleGenerativeAI, Schema, Type } from '@google/generative-ai';
import { createClient } from '@supabase/supabase-js';

// Initialize APIs
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Supabase Init
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

export async function POST(req) {
    const projectId = uuidv4();
    const baseUploadDir = path.join(process.cwd(), 'uploads', projectId);

    try {
        // 1. 디렉토리 생성 (1미팅 = 1프로젝트 폴더)
        if (!fs.existsSync(baseUploadDir)) {
            fs.mkdirSync(baseUploadDir, { recursive: true });
        }

        const formData = await req.formData();
        const file = formData.get('file');

        if (!file) {
            return NextResponse.json({ error: '파일이 없습니다.' }, { status: 400 });
        }

        // 2. 파일 저장 로직 (Text 또는 Audio)
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const originalFileName = file.name || 'unknown.txt';
        const filePath = path.join(baseUploadDir, originalFileName);
        fs.writeFileSync(filePath, buffer);

        let fullTranscript = '';

        // 3. 텍스트 파일인 경우 바로 읽기
        if (originalFileName.endsWith('.txt')) {
            fullTranscript = buffer.toString('utf-8');
        } else {
            // 4. 오디오 파일인 경우 청크 분할 및 STT 처리
            const chunkFiles = await chunkAudioIfNeeded(filePath, baseUploadDir);

            console.log(`[Project: ${projectId}] Audio split into ${chunkFiles.length} chunks.`);

            for (let i = 0; i < chunkFiles.length; i++) {
                console.log(`Processing chunk ${i + 1}/${chunkFiles.length}...`);
                const chunkStream = fs.createReadStream(chunkFiles[i]);
                const response = await openai.audio.transcriptions.create({
                    file: chunkStream,
                    model: 'whisper-1',
                    language: 'ko', // 기본 한국어 설정
                });
                fullTranscript += response.text + '\n';
            }
        }

        // 파일 저장 로직 후 원문록(STT 결과) 저장 (디버깅/기록 용도)
        fs.writeFileSync(path.join(baseUploadDir, 'transcript.txt'), fullTranscript);

        // 5. LLM 처리 (Gemini)
        console.log(`[Project: ${projectId}] Analyzing with Gemini...`);

        const model = genAI.getGenerativeModel({
            model: "gemini-1.5-pro",
            generationConfig: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        summary: { type: Type.STRING, description: "회의 핵심 요약본 (마크다운 포맷)" },
                        prd: { type: Type.STRING, description: "도출된 요구사항 및 MVP 범위(PRD 문서, 마크다운 포맷)" },
                        actionItems: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING },
                            description: "즉각적으로 수행해야 할 Action Item 리스트 (담당자 또는 실행 내역 포함)"
                        },
                        databaseSchema: { type: Type.STRING, description: "추출된 데이터베이스 스키마 정보 (Mermaid ERD 또는 마크다운 표)" }
                    },
                    required: ["summary", "prd", "actionItems", "databaseSchema"]
                }
            }
        });

        const prompt = `
당신은 팔란티어의 FDE(Forward Deployed Engineer)이자 최고 수준의 프로덕트 매니저(PM)입니다.
다음은 방금 고객과 진행한 앱/웹 개발 초기 미팅의 전사(Transcript) 내용입니다.
상세히 분석하여 즉시 서비스 개발에 착수할 수 있도록 JSON 데이터를 반환하세요.

[요구사항/규칙]
- summary: 주요 논의 사항을 개조식으로 요약 (마크다운 적용)
- prd: 시스템의 Objective, Target User, MVP 핵심 기능을 포함하는 PRD 작성 (마크다운 적용)
- actionItems: 미팅 이후 해결해야할 다음 스텝 명시
- databaseSchema: 언급된 데이터를 기반으로 DB 스키마 구조 추출 (Mermaid 포맷 등 시각적 이해가 쉬운 텍스트)

[회의 전사본]
${fullTranscript}
    `;

        const result = await model.generateContent(prompt);
        const analysisStr = result.response.text();
        const analysis = JSON.parse(analysisStr);

        // 6. 결과 저장
        fs.writeFileSync(path.join(baseUploadDir, 'analysis.json'), JSON.stringify(analysis, null, 2));

        // ====== 7. Supabase Vector RAG 저장 (User-Isolation) ======
        console.log(`[Project: ${projectId}] Vector DB 임베딩 저장 시작...`);
        // 나중에 실제 로그인 시 세션 ID로 교체합니다. MVP에서는 하드코딩.
        const userId = 'demo-user-123';

        // 검색의 기준이 될 텍스트 문맥 결합
        const embedText = `
[미팅 요약]
${analysis.summary}

[PRD 설계 내용]
${analysis.prd}

[데이터 스키마]
${analysis.databaseSchema}
        `;

        try {
            // OpenAI Embedding 생성
            const embedResponse = await openai.embeddings.create({
                model: "text-embedding-3-small",
                input: embedText,
                encoding_format: "float",
            });
            const embedding = embedResponse.data[0].embedding;

            // Supabase Database Insert
            const { error: dbError } = await supabase
                .from('documents')
                .insert({
                    user_id: userId,
                    project_id: projectId,
                    content: embedText,
                    metadata: { fileName: originalFileName, timestamp: new Date().toISOString() },
                    embedding: embedding
                });

            if (dbError) {
                console.error('[Supabase RAG Error]', dbError);
            } else {
                console.log(`[Project: ${projectId}] Vector DB 저장 성공!`);
            }
        } catch (embErr) {
            console.error('[Embedding Error]', embErr);
        }

        return NextResponse.json({
            success: true,
            projectId,
            transcriptPreview: fullTranscript.substring(0, 500) + '...',
            analysis
        });

    } catch (error) {
        console.error('API Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

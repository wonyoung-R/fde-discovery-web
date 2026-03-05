import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Clients
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

export async function POST(req) {
    try {
        const { messages, userId = 'demo-user-123' } = await req.json();
        const userQuery = messages[messages.length - 1].content;

        console.log(`[Chat Query] User: ${userId} | Message: ${userQuery}`);

        // 1. Convert user question into Vector Embedding
        const embedResponse = await openai.embeddings.create({
            model: "text-embedding-3-small",
            input: userQuery,
            encoding_format: "float",
        });
        const queryEmbedding = embedResponse.data[0].embedding;

        // 2. Search past documents in Supabase (RAG - Retrieval)
        // match_documents is a Postgres function we created in Supabase SQL editor
        const { data: matchedDocs, error: matchError } = await supabase.rpc('match_documents', {
            query_embedding: queryEmbedding,
            match_threshold: 0.3, // 유사도 30% 이상인 문서를 검색 (튜닝 가능)
            match_count: 5,       // 상위 5개의 기록만 가져옴
            p_user_id: userId     // 🚨 User Isolation - 현재 유저의 데이터만 조회!
        });

        if (matchError) {
            console.error('[Supabase RPC Error]', matchError);
            throw new Error('과거 데이터를 검색하는 중 오류가 발생했습니다.');
        }

        // 3. Construct Context from matched documents
        let contextText = '';
        if (matchedDocs && matchedDocs.length > 0) {
            contextText = matchedDocs.map((doc, idx) => {
                const date = doc.metadata?.timestamp ? new Date(doc.metadata.timestamp).toLocaleDateString() : '과거';
                return `[문서 ${idx + 1} | 날짜: ${date} | 파일명: ${doc.metadata?.fileName || '미상'}]\n${doc.content}\n`;
            }).join('\n');
        } else {
            contextText = '관련된 과거 미팅 기록이 데이터베이스에 없습니다.';
        }

        console.log(`[RAG Search] Found ${matchedDocs?.length || 0} related documents.`);

        // 4. Generate answer using Gemini 1.5 Pro with context injected
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });

        const prompt = `
당신은 과거의 회의 기록을 기억하고 답변하는 똑똑한 AI 어시스턴트입니다.
사용자의 질문에 대해 아래에 제공된 [참고 과거 데이터]를 기반으로 답변하세요.
만약 참고 데이터에 답변할 내용이 명확하게 없다면, 무리해서 지어내지 말고 "과거 기록에는 해당 내용이 없습니다."라고 안내하세요.

[참고 과거 데이터 (RAG Context)]
${contextText}

[대화 히스토리]
${messages.map(m => `${m.role === 'user' ? '사용자' : 'AI'}: ${m.content}`).join('\n')}

답변 내용 (마크다운 양식을 사용하여 보기 좋고 깔끔하게 답변할 것):
        `;

        const result = await model.generateContent(prompt);
        const aiResponse = result.response.text();

        return NextResponse.json({
            success: true,
            response: aiResponse,
            sourceCount: matchedDocs?.length || 0
        });

    } catch (error) {
        console.error('Chat API Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

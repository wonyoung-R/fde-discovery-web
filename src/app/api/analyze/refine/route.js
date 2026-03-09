import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { buildRefinePrompt } from '@/lib/promptTemplates';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * POST /api/analyze/refine
 * 
 * 특정 섹션(summary, prd, actionItems, databaseSchema)만 재생성합니다.
 * 사용자의 피드백을 반영하여 이전 결과를 개선합니다.
 */
export async function POST(req) {
    try {
        const { section, previousResult, userFeedback, transcript, domain } = await req.json();

        if (!section || !previousResult || !userFeedback || !transcript) {
            return NextResponse.json(
                { error: '필수 파라미터가 누락되었습니다. (section, previousResult, userFeedback, transcript)' },
                { status: 400 }
            );
        }

        const validSections = ['summary', 'prd', 'actionItems', 'databaseSchema'];
        if (!validSections.includes(section)) {
            return NextResponse.json(
                { error: `유효하지 않은 섹션입니다. 가능한 값: ${validSections.join(', ')}` },
                { status: 400 }
            );
        }

        console.log(`[Refine] Section: ${section}, Domain: ${domain}, Feedback: ${userFeedback.substring(0, 100)}`);

        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        const prompt = buildRefinePrompt(
            domain || 'software-dev',
            section,
            typeof previousResult === 'string' ? previousResult : JSON.stringify(previousResult),
            userFeedback,
            transcript
        );

        const result = await model.generateContent(prompt);
        let refinedContent = result.response.text();

        // actionItems의 경우 배열로 파싱 시도
        if (section === 'actionItems') {
            try {
                // 마크다운 리스트를 배열로 변환
                const items = refinedContent
                    .split('\n')
                    .filter(line => line.trim().startsWith('-') || line.trim().startsWith('*') || /^\d+\./.test(line.trim()))
                    .map(line => line.replace(/^[\s\-\*\d\.]+/, '').trim())
                    .filter(item => item.length > 0);

                if (items.length > 0) {
                    refinedContent = items;
                }
            } catch {
                // 파싱 실패 시 원본 텍스트 유지
            }
        }

        return NextResponse.json({
            success: true,
            section,
            refined: refinedContent,
        });

    } catch (error) {
        console.error('[Refine API Error]', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

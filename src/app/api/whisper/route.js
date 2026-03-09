import { NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

const execPromise = promisify(exec);

export const maxDuration = 900; // 15분

export async function POST(request) {
    try {
        const formData = await request.formData();
        const file = formData.get('file');

        if (!file) {
            return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
        }

        const buffer = Buffer.from(await file.arrayBuffer());

        // 임시 파일 생성
        const fileId = uuidv4();
        const ext = path.extname(file.name) || '.webm';
        const tempDir = os.tmpdir();

        const inputFilePath = path.join(tempDir, `${fileId}${ext}`);
        await fs.writeFile(inputFilePath, buffer);

        console.log(`[Whisper API] 오디오 파일 저장 완료 => ${inputFilePath}`);

        // 로컬 Whisper 실행 명령어
        // MVP를 위해 처리 속도가 매우 빠른 --model tiny를 기본으로 설정합니다. 
        // 나중에 더 높은 정확도가 필요하면 base, small 등으로 변경할 수 있습니다.
        const whisperCmd = `whisper "${inputFilePath}" --model tiny --language ko --output_format txt --output_dir "${tempDir}"`;

        console.log(`[Whisper API] 명령어 실행 중: ${whisperCmd}`);

        // exec은 자식 프로세스를 열어 시스템 명령어를 실행합니다.
        await execPromise(whisperCmd);

        // 변환된 텍스트 파일 (.txt) 읽기
        const txtFilePath = path.join(tempDir, `${fileId}.txt`);
        const transcript = await fs.readFile(txtFilePath, 'utf8');

        // 사용이 끝난 임시 파일들은 찌꺼기가 남지 않도록 모두 삭제합니다.
        fs.unlink(inputFilePath).catch(console.error);
        fs.unlink(txtFilePath).catch(console.error);

        console.log(`[Whisper API] 변환 완료! => ${transcript.trim()}`);

        return NextResponse.json({ transcript: transcript.trim() });

    } catch (error) {
        console.error('Whisper execution failed:', error);
        return NextResponse.json({ error: 'Failed to process audio' }, { status: 500 });
    }
}

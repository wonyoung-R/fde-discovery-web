'use client';
import { useState } from 'react';
import { UploadCloud } from 'lucide-react';

export default function FileDropzone({ onFileReady }) {
    const [isHovered, setIsHovered] = useState(false);

    return (
        <div
            className={`dropzone glass-panel ${isHovered ? 'active' : ''}`}
            style={{ padding: '2rem 1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', borderStyle: 'dashed', background: 'transparent' }}
            onDragOver={(e) => { e.preventDefault(); setIsHovered(true); }}
            onDragLeave={() => setIsHovered(false)}
            onDrop={(e) => {
                e.preventDefault();
                setIsHovered(false);
                if (e.dataTransfer.files?.[0]) onFileReady(e.dataTransfer.files[0]);
            }}
            onClick={() => document.getElementById('fileUpload').click()}
        >
            <UploadCloud size={32} color="var(--muted)" style={{ marginBottom: '1rem' }} />
            <h3 style={{ fontSize: '1rem', marginBottom: '0.3rem', color: 'var(--foreground)' }}>PC에서 파일 첨부</h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>.mp3, .m4a, .txt (Max 25MB)</p>
            <input
                type="file" id="fileUpload" style={{ display: 'none' }}
                accept=".mp3,.m4a,.txt,.webm"
                onChange={(e) => { if (e.target.files?.[0]) onFileReady(e.target.files[0]); }}
            />
        </div>
    );
}

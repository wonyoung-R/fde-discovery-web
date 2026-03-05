import ffmpeg from 'fluent-ffmpeg';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import path from 'path';
import fs from 'fs';

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

/**
 * Splits the audio file into 15-minute chunks (900 seconds)
 * using ffmpeg without re-encoding, to bypass Whisper's 25MB limit.
 */
export async function chunkAudioIfNeeded(filePath, outDir) {
    return new Promise((resolve, reject) => {
        // Determine the extension of the original file to keep consistency
        const ext = path.extname(filePath) || '.mp3';

        ffmpeg(filePath)
            .outputOptions([
                '-f segment',
                '-segment_time 900', // 15 minutes chunks (safely under 25MB for standard audio)
                '-c copy' // direct copy to ensure speed
            ])
            .output(path.join(outDir, `chunk-%03d${ext}`))
            .on('end', () => {
                // Collect all chunk files
                const files = fs.readdirSync(outDir)
                    .filter(f => f.startsWith('chunk-') && f.endsWith(ext))
                    .sort();
                resolve(files.map(f => path.join(outDir, f)));
            })
            .on('error', (err) => {
                console.error('ffmpeg Error:', err);
                reject(err);
            })
            .run();
    });
}

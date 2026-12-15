import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Modality } from '@google/genai';
import type {
  LyriaModelId,
  MusicGenreId
} from './src/audio/musicGenerator.ts';
import {
  synthesizePromptTrackWavBytes
} from './src/audio/musicGenerator.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // POST /api/music/generate — Generates a soundtrack using Lyria 3 (`lyria-3-clip-preview` or `lyria-3-pro-preview`)
  // and seamlessly falls back to the 4-layer 16-bit PCM WAV Studio Synthesizer if no paid API key is active.
  app.post('/api/music/generate', async (req, res) => {
    const {
      prompt = 'Nhạc Synthwave điện tử 128 BPM đua xe ăn vàng quanh thành phố',
      genre = 'synthwave_racing',
      bpm = 128,
      durationSec = 16,
      model = 'lyria-3-clip-preview'
    } = (req.body || {}) as {
      prompt?: string;
      genre?: MusicGenreId;
      bpm?: number;
      durationSec?: number;
      model?: LyriaModelId;
    };

    const selectedModel: LyriaModelId =
      model === 'lyria-3-pro-preview' ? 'lyria-3-pro-preview' : 'lyria-3-clip-preview';

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey.trim() !== '' && apiKey !== 'MY_GEMINI_API_KEY') {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const responseStream = await ai.models.generateContentStream({
          model: selectedModel,
          contents: `Generate a ${durationSec}-second background music track (${bpm} BPM, style: ${genre}). Prompt: ${prompt}`,
          config: {
            responseModalities: [Modality.AUDIO]
          }
        });

        let audioBase64 = '';
        let lyrics = '';
        let mimeType = 'audio/wav';

        for await (const chunk of responseStream) {
          const parts = chunk.candidates?.[0]?.content?.parts;
          if (!parts) continue;
          for (const part of parts) {
            if (part.inlineData?.data) {
              if (!audioBase64 && part.inlineData.mimeType) {
                mimeType = part.inlineData.mimeType;
              }
              audioBase64 += part.inlineData.data;
            }
            if (part.text && !lyrics) {
              lyrics = part.text;
            }
          }
        }

        if (audioBase64.length > 0) {
          res.json({
            audioBase64,
            mimeType,
            title: prompt.slice(0, 42),
            lyrics: lyrics || `Bản nhạc AI tạo bởi ${selectedModel} (${bpm} BPM).`,
            bpm,
            durationSec,
            modelUsed: selectedModel
          });
          return;
        }
      } catch (_err) {
        // Fall through to deterministic Studio WAV synthesis when paid key is unavailable or quota-limited
      }
    }

    const synthResult = synthesizePromptTrackWavBytes({
      prompt,
      genre,
      bpm,
      durationSec
    });

    const audioBase64 = Buffer.from(synthResult.wavBytes).toString('base64');
    res.json({
      audioBase64,
      mimeType: 'audio/wav',
      title: synthResult.title,
      lyrics: synthResult.lyricsOrNotesVi,
      bpm: synthResult.bpm,
      durationSec: synthResult.durationSec,
      modelUsed: `${selectedModel} • Studio PCM WAV`
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

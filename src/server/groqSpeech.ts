import { FEMALE_VOICES, MALE_VOICES } from '../utils/voices';

const GROQ_FEMALE_VOICES = ['autumn', 'diana', 'hannah'];
const GROQ_MALE_VOICES = ['austin', 'daniel', 'troy'];

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function mapToGroqVoice(voiceName?: string): { voice: string; isFemale: boolean } {
  const v = (voiceName || '').trim();
  const lower = v.toLowerCase();

  const isFemaleInList = FEMALE_VOICES.some((f) => f.toLowerCase() === lower);
  const isMaleInList = MALE_VOICES.some((m) => m.toLowerCase() === lower);

  let isFemale = true;
  if (isMaleInList) {
    isFemale = false;
  } else if (isFemaleInList) {
    isFemale = true;
  } else if (lower.includes('male') || lower.includes('puck') || lower.includes('man') || lower.includes('professor')) {
    isFemale = false;
  }

  const list = isFemale ? GROQ_FEMALE_VOICES : GROQ_MALE_VOICES;
  const index = hashCode(v || 'kore') % list.length;
  return { voice: list[index], isFemale };
}

const GROQ_TTS_MAX_CHARS = 195;

/**
 * Splits text into segments of at most maxLen characters at sentence, clause, or word boundaries.
 * Groq's canopylabs/orpheus-v1-english enforces a strict 200-character input limit per request.
 */
export function splitTextForGroqTts(text: string, maxLen: number = GROQ_TTS_MAX_CHARS): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const segments: string[] = [];
  let remaining = clean;

  while (remaining.length > maxLen) {
    const windowStr = remaining.slice(0, maxLen + 1);
    let splitIdx = -1;

    // 1. Prefer sentence-ending punctuation
    for (let i = Math.min(maxLen, windowStr.length - 1); i >= Math.floor(maxLen * 0.4); i--) {
      if ((windowStr[i] === '.' || windowStr[i] === '!' || windowStr[i] === '?') && (i + 1 >= windowStr.length || windowStr[i + 1] === ' ')) {
        splitIdx = i + 1;
        break;
      }
    }

    // 2. Fallback to clause punctuation
    if (splitIdx === -1) {
      for (let i = Math.min(maxLen, windowStr.length - 1); i >= Math.floor(maxLen * 0.4); i--) {
        if ((windowStr[i] === ',' || windowStr[i] === ';' || windowStr[i] === ':') && (i + 1 >= windowStr.length || windowStr[i + 1] === ' ')) {
          splitIdx = i + 1;
          break;
        }
      }
    }

    // 3. Fallback to whitespace
    if (splitIdx === -1) {
      splitIdx = windowStr.lastIndexOf(' ', maxLen);
    }

    // 4. Hard slice if a single token exceeds maxLen
    if (splitIdx <= 0) {
      splitIdx = maxLen;
    }

    const piece = remaining.slice(0, splitIdx).trim();
    if (piece) segments.push(piece);
    remaining = remaining.slice(splitIdx).trim();
  }

  if (remaining) {
    segments.push(remaining);
  }
  return segments;
}

function findWavDataChunk(buf: Buffer): { dataOffset: number; dataSizeOffset: number; dataSize: number } | null {
  if (buf.length < 44 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    return null;
  }
  let offset = 12;
  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString('ascii', offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    if (chunkId === 'data') {
      return {
        dataOffset: offset + 8,
        dataSizeOffset: offset + 4,
        dataSize: Math.min(chunkSize, buf.length - (offset + 8)),
      };
    }
    offset += 8 + chunkSize + (chunkSize % 2);
  }
  return null;
}

/**
 * Concatenates multiple WAV buffers with identical audio format into a single valid WAV buffer.
 */
export function concatWavBuffers(buffers: Buffer[]): Buffer {
  if (buffers.length === 0) return Buffer.alloc(0);
  if (buffers.length === 1) return buffers[0];

  const firstInfo = findWavDataChunk(buffers[0]);
  if (!firstInfo) {
    return Buffer.concat(buffers);
  }

  const header = Buffer.from(buffers[0].subarray(0, firstInfo.dataOffset));
  const pcmChunks: Buffer[] = [buffers[0].subarray(firstInfo.dataOffset, firstInfo.dataOffset + firstInfo.dataSize)];
  let totalDataSize = firstInfo.dataSize;

  for (let i = 1; i < buffers.length; i++) {
    const info = findWavDataChunk(buffers[i]);
    if (info && info.dataSize > 0) {
      pcmChunks.push(buffers[i].subarray(info.dataOffset, info.dataOffset + info.dataSize));
      totalDataSize += info.dataSize;
    }
  }

  header.writeUInt32LE(header.length - 8 + totalDataSize, 4);
  header.writeUInt32LE(totalDataSize, firstInfo.dataSizeOffset);
  return Buffer.concat([header, ...pcmChunks]);
}

export async function callGroqSpeech(options: {
  apiKey: string;
  text: string;
  voiceName?: string;
  lockVoice?: boolean;
  model?: string;
}): Promise<{ audioBase64: string; mimeType: string; modelUsed: string }> {
  const { apiKey, text, voiceName, model = 'canopylabs/orpheus-v1-english' } = options;
  const cleanKey = (apiKey || '').trim();

  if (!cleanKey) {
    throw Object.assign(new Error('SPEECH_UNAVAILABLE'), { code: 'SPEECH_UNAVAILABLE' });
  }

  const segments = splitTextForGroqTts(text);
  if (segments.length === 0) {
    return { audioBase64: '', mimeType: 'audio/wav', modelUsed: `groq:${model}` };
  }

  const { voice: initialVoice, isFemale } = mapToGroqVoice(voiceName);
  const fallbackVoice = isFemale ? GROQ_FEMALE_VOICES[0] : GROQ_MALE_VOICES[0];

  const doFetchSegment = async (v: string, segmentText: string): Promise<Buffer> => {
    const maxAttempts = 2;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);

      try {
        const res = await fetch('https://api.groq.com/openai/v1/audio/speech', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${cleanKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            input: segmentText,
            voice: v,
            response_format: 'wav',
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          const lowerErr = errText.toLowerCase();

          if (res.status === 403 || (res.status === 400 && lowerErr.includes('terms'))) {
            throw Object.assign(
              new Error("Groq voice model terms must be accepted once in the Groq console."),
              { code: 'TTS_TERMS_REQUIRED', status: res.status }
            );
          }

          if (res.status === 400 && lowerErr.includes('voice')) {
            throw Object.assign(new Error(`Invalid voice: ${v}`), { isVoiceError: true, status: 400 });
          }

          if (attempt < maxAttempts - 1) {
            if (res.status === 429) {
              const retryAfterHdr = Number(res.headers.get('retry-after'));
              // Only retry 429 if retry-after is <= 1s; otherwise fail over to Gemini/Edge immediately
              if (Number.isFinite(retryAfterHdr) && retryAfterHdr > 0 && retryAfterHdr <= 1) {
                await new Promise((r) => setTimeout(r, Math.min(retryAfterHdr * 1000, 500)));
                continue;
              }
            } else if (res.status >= 500) {
              await new Promise((r) => setTimeout(r, 400));
              continue;
            }
          }

          throw Object.assign(
            new Error(`Groq HTTP ${res.status}${errText ? `: ${errText.slice(0, 120)}` : ''}`),
            { code: 'SPEECH_UNAVAILABLE', status: res.status }
          );
        }

        const arrayBuffer = await res.arrayBuffer();
        return Buffer.from(arrayBuffer);
      } catch (err: any) {
        if (err?.code === 'TTS_TERMS_REQUIRED' || err?.isVoiceError || err?.code === 'SPEECH_UNAVAILABLE') {
          throw err;
        }
        if (attempt < maxAttempts - 1) {
          await new Promise((r) => setTimeout(r, 400));
          continue;
        }
        throw Object.assign(new Error(err?.message || 'SPEECH_UNAVAILABLE'), { code: 'SPEECH_UNAVAILABLE' });
      } finally {
        clearTimeout(timer);
      }
    }
    throw Object.assign(new Error('SPEECH_UNAVAILABLE'), { code: 'SPEECH_UNAVAILABLE' });
  };

  const synthesizeAll = async (v: string) => {
    const buffers: Buffer[] = [];
    for (const seg of segments) {
      buffers.push(await doFetchSegment(v, seg));
    }
    const merged = concatWavBuffers(buffers);
    return {
      audioBase64: merged.toString('base64'),
      mimeType: 'audio/wav',
      modelUsed: `groq:${model} (${v})`,
    };
  };

  try {
    return await synthesizeAll(initialVoice);
  } catch (err: any) {
    if (!options.lockVoice && err?.isVoiceError && initialVoice !== fallbackVoice) {
      return await synthesizeAll(fallbackVoice);
    }
    throw err;
  }
}

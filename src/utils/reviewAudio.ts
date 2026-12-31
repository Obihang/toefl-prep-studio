export type Clips = Record<number, Blob>;

// Keep audio out of synced records and localStorage. Retakes replace individual
// clips, so history needs a snapshot of the index at submission time.
const recent = new Map<string, Clips>();

export function rememberAudio(id: string, clips: Clips) {
  if (!Object.keys(clips).length) return;
  recent.set(id, { ...clips });
  if (recent.size > 10) recent.delete(recent.keys().next().value!);
}

export function reviewAudio(id?: string) {
  return id ? recent.get(id) : undefined;
}

export async function audioPackage(report: string, clips: [number, Blob][]) {
  const { zipSync } = await import('fflate');
  const files: Record<string, Uint8Array> = { 'review.txt': new TextEncoder().encode(report) };
  for (const [number, blob] of clips) {
    const format = blob.type.split(';')[0].split('/')[1]?.toLowerCase();
    const ext = format === 'mp4' ? 'm4a' : format === 'mpeg' ? 'mp3'
      : format === 'x-wav' ? 'wav' : /^[a-z0-9]+$/.test(format || '') ? format : 'bin';
    files['Q' + number + '.' + ext] = new Uint8Array(await blob.arrayBuffer());
  }
  return new Blob([new Uint8Array(zipSync(files, { level: 0 }))], { type: 'application/zip' });
}

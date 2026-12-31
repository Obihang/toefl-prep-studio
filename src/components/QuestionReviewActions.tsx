import { useState } from 'react';
import { Copy, Download } from 'lucide-react';
import { questionReview, type ReviewAttempt } from '../utils/questionReview';

import { audioPackage, reviewAudio, type Clips } from '../utils/reviewAudio';

export function QuestionReviewActions({ record, recordings }: { record: ReviewAttempt & { id?: string }, recordings?: Clips }) {
  const audio = recordings ?? reviewAudio(record.id);
  const [selection, setSelection] = useState('');
  const [status, setStatus] = useState('');
  const [preview, setPreview] = useState(false);
  const items = record.speakingItems ?? record.answers;
  const report = questionReview(record, selection ? Number(selection) - 1 : undefined);

  const clips: [number, Blob][] = [];
  record.speakingItems?.forEach((item, i) => {
    if (selection && i !== Number(selection) - 1) return;
    const number = item.number ?? i + 1;
    const blob = audio?.[number - 1];
    if (blob?.size) clips.push([number, blob]);
  });

  async function copy() {
    try {
      await navigator.clipboard.writeText(report);
      setStatus('Copied. Ready to paste.');
    } catch {
      setPreview(true);
      setStatus('Clipboard unavailable. Select and copy the text below.');
    }
  }

  async function shareAudio() {
    const copied = Promise.resolve().then(() => navigator.clipboard.writeText(report)).then(() => true, () => false);
    try {
      const zip = await audioPackage(report, clips);
      download(zip, 'zip');
      setStatus((await copied ? 'Review copied. ' : 'Text included in ZIP. ') + 'Attach the downloaded ZIP to share audio.');
    } catch {
      setStatus('Could not package audio. Try downloading again.');
    }
  }

  function download(blob: Blob, extension: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const stamp = (record.submittedAt || record.date || new Date().toISOString()).replace(/[^0-9]/g, '').slice(0, 14);
    link.download = ['TOEFL', record.taskType.replace(/[^a-z0-9-]/gi, '-'), stamp, selection && 'Q' + (record.speakingItems?.[Number(selection) - 1]?.number ?? selection)].filter(Boolean).join('-') + '.' + extension;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  return <div className="space-y-2 text-xs text-slate-700">
    <div className="flex flex-wrap items-center gap-2">
      {items && items.length > 1 && (
        <select aria-label="Question to share" className="border rounded-lg p-2" value={selection}
          onChange={e => { setSelection(e.target.value); setStatus(''); }}>
          <option value="">Whole attempt</option>
          {items.map((_, i) => <option key={i} value={i + 1}>{record.taskType === 'listen-repeat' ? 'Sentence' : 'Question'} {record.speakingItems?.[i].number ?? i + 1}</option>)}
        </select>
      )}
      <button type="button" onClick={copy} className="inline-flex items-center gap-1 rounded-lg bg-teal-700 hover:bg-teal-800 text-white px-3 py-2 font-semibold"><Copy size={14}/> Copy review</button>
      <button type="button" onClick={() => download(new Blob([report], {type: 'text/plain;charset=utf-8'}), 'txt')} className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-white hover:bg-teal-50 text-teal-800 px-3 py-2 font-semibold"><Download size={14}/> Download .txt</button>
      {clips.length > 0 && <button type="button" onClick={shareAudio} className="inline-flex items-center gap-1 rounded-lg bg-teal-700 hover:bg-teal-800 text-white px-3 py-2 font-semibold"><Download size={14}/> Copy review + save audio (.zip)</button>}
      <button type="button" aria-expanded={preview} onClick={() => setPreview(!preview)} className="underline text-teal-800">{preview ? 'Hide preview' : 'Preview review'}</button>
      <span role="status">{status}</span>
    </div>
    {!!record.speakingItems?.length && <p>{clips.length
      ? `${clips.length} of ${selection ? 1 : record.speakingItems.length} recordings available. Save the ZIP before refreshing or closing this tab.`
      : 'No recording available for this selection. You can still copy the text.'}</p>}
    {preview && <textarea readOnly aria-label="Review text" value={report} onFocus={e => e.target.select()} className="w-full h-56 p-3 leading-relaxed rounded-lg border border-slate-300 bg-white"/>}
  </div>;
}

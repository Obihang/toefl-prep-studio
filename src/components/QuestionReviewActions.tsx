import { useState } from 'react';
import { Copy, Download } from 'lucide-react';
import { questionReview, type ReviewAttempt } from '../utils/questionReview';

export function QuestionReviewActions({ record }: { record: ReviewAttempt }) {
  const [selection, setSelection] = useState('');
  const [status, setStatus] = useState('');
  const [preview, setPreview] = useState(false);
  const items = record.speakingItems ?? record.answers;
  const report = questionReview(record, selection ? Number(selection) - 1 : undefined);

  async function copy() {
    try {
      await navigator.clipboard.writeText(report);
      setStatus('Copied. Ready to paste.');
    } catch {
      setPreview(true);
      setStatus('Clipboard unavailable. Select and copy the text below.');
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([report], {type: 'text/plain;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    const stamp = (record.submittedAt || record.date || new Date().toISOString()).replace(/[^0-9]/g, '').slice(0, 14);
    link.download = ['TOEFL', record.taskType.replace(/[^a-z0-9-]/gi, '-'), stamp, selection && 'Q' + (record.speakingItems?.[Number(selection) - 1]?.number ?? selection)].filter(Boolean).join('-') + '.txt';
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
      <button type="button" onClick={download} className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-white hover:bg-teal-50 text-teal-800 px-3 py-2 font-semibold"><Download size={14}/> Download .txt</button>
      <button type="button" aria-expanded={preview} onClick={() => setPreview(!preview)} className="underline text-teal-800">{preview ? 'Hide preview' : 'Preview review'}</button>
      <span role="status">{status}</span>
    </div>
    {preview && <textarea readOnly aria-label="Review text" value={report} onFocus={e => e.target.select()} className="w-full h-56 p-3 leading-relaxed rounded-lg border border-slate-300 bg-white"/>}
  </div>;
}

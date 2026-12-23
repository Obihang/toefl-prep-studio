import { useState } from 'react';
import type { PracticeRecord } from '../../../utils/scoreTracker';
import type { FullMockExamResult } from '../../../utils/examStorage';
import { localNotebook } from '../../../utils/mistakes';
import { dailyProgress, localDay } from '../../../utils/dailyProgress';

export function DailyProgress({ history, exams }: {history: PracticeRecord[]; exams: FullMockExamResult[]}) {
  const today = localDay(new Date());
  const [day,setDay] = useState(today);
  const notes = localNotebook();
  const days = [...new Set([today,...history.map(r=>localDay(r.date)),
    ...exams.map(e=>localDay(e.completedAt || e.date)),...notes.map(n=>localDay(n.createdAt))])]
    .filter(Boolean).sort().reverse();
  const report = dailyProgress(day,history,exams,notes);
  const count = report.attempts.length + report.mockScores.length + report.notebook.length;
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'TOEFL-progress-' + day + '.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
  }
  return <section className="mb-5 rounded-xl border border-teal-200 bg-teal-50 p-4 text-slate-800">
    <div className="flex flex-wrap items-center gap-3">
      <h3 className="font-bold mr-auto">Daily progress</h3>
      <select aria-label="Progress date" className="rounded-lg border bg-white p-2" value={day} onChange={e=>setDay(e.target.value)}>
        {days.map(d=><option key={d} value={d}>{d===today?'Today · ':''}{d}</option>)}
      </select>
      <button type="button" disabled={!count} onClick={download} className="rounded-lg bg-teal-700 text-white px-4 py-2 disabled:opacity-50">Download progress (JSON)</button>
    </div>
    <p className="text-sm mt-2">{count ? report.attempts.length+' Exam attempts · '+report.mockScores.length+' mock scores · '+report.notebook.length+' notebook entries' : 'No saved progress for this day.'}</p>
    <p className="text-xs mt-1">Includes saved answers, mistakes, writing and speaking transcripts when available. Older scores may lack answers. Review before sharing.</p>
  </section>;
}

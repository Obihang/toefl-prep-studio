import type { Checkpoint } from './auditCheckpoint';

export function auditReport(cp: Checkpoint, format: 'html' | 'json') {
  const { cursor, queue, findings, deferred, scope } = cp;
  const verified = findings.filter((f) => f.saved).length;
  const summary = {
    scope, total: queue.length + deferred.length, checked: cursor,
    passed: cursor - findings.length, flagged: findings.length - verified,
    verified, deferred: deferred.length, pending: queue.length - cursor,
  };
  const report = {
    summary,
    findings: findings.map(({ target, reason, patch, saved }) => ({
      status: saved ? 'Verified' : patch ? 'Suggested repair' : 'Manual review',
      ...target, reason, patch,
    })),
    deferred, pending: queue.slice(cursor),
  };
  const json = JSON.stringify(report, (key, value) =>
    /api[_-]?key|authorization|access[_-]?token|refresh[_-]?token|password|secret|private[_-]?key/i.test(key)
      ? undefined : value, 2);
  if (format === 'json') return json;
  const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const data = JSON.parse(json) as typeof report;
  const block = (value: unknown) => '<pre>' + escape(JSON.stringify(value, null, 2)) + '</pre>';
  return `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>TOEFL audit review</title>
<style>body{max-width:850px;margin:3rem auto;padding:0 1rem;font:16px/1.6 system-ui;color:#17243a}
summary,h1{color:#00695c}summary{cursor:pointer;font-weight:bold}
article{border-top:1px solid #ccd;padding:1em 0;overflow-wrap:anywhere}
pre{white-space:pre-wrap;background:#f1f6f7;padding:1em}small{color:#52627a}</style>
<h1>TOEFL audit review</h1>
<p>${escape(scope)} · ${cursor} of ${summary.total} checked · ${summary.passed} passed ·
${summary.flagged} flagged · ${verified} verified repairs · ${deferred.length} deferred · ${summary.pending} pending</p>
<p>Flags need review. Suggested repairs require approval in Studio.</p>
${data.findings.map((f, i) => `<article><b>${i + 1}. ${escape(f.label)} · ${f.status}</b>
<br><small>${escape(f.type)} · ${escape(f.path)} ${escape(f.prefix)}</small><p>${escape(f.reason)}</p>
${f.patch ? '<b>Repair fields</b>' + block(f.patch) : ''}
<details><summary>Original task</summary>${block(f.content)}</details></article>`).join('')}
${data.deferred.length ? '<h2>Deferred</h2>' + block(data.deferred) : ''}
${data.pending.length ? '<h2>Pending</h2>' + block(data.pending) : ''}</html>`;
}

export function downloadAudit(cp: Checkpoint, format: 'html' | 'json') {
  const type = format === 'html' ? 'text/html' : 'application/json';
  const url = URL.createObjectURL(new Blob([auditReport(cp, format)], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'TOEFL-review-' + cp.scope + '-' + new Date().toISOString().slice(0, 10) + '.' + format;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

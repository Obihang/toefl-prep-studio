import React, { useEffect, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDocsFromServer,
  getDocFromServer,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { db, ensureAuthenticated } from '../../../firebase';
import { isDevAdminUnlocked, computeContentHash } from '../../../utils/questionBankStorage';
import { panelReview } from '../../../utils/panelReview';
import { loadLocalConfig, type LocalConfig } from '../../../utils/localReview';
import { LocalReviewSettings } from './LocalReviewSettings';
import { runAudit } from '../../../utils/auditRunner';
import { downloadAudit } from '../../../utils/auditReport';
import {
  loadCheckpoint,
  saveCheckpoint,
  reconcileCheckpoint,
  clearCheckpoint,
  type Checkpoint,
  type Finding,
} from '../../../utils/auditCheckpoint';
import {
  auditBanks,
  enumerateTargets,
  assertUnchanged,
  planAuditPatch,
  verifyPatch,
  type Bank,
  type AuditTarget,
  type Patch,
} from '../../../utils/auditTargets';

const empty: Checkpoint = { scope: 'all', queue: [], findings: [], deferred: [], cursor: 0 };
const button = 'rounded-lg border border-teal-700 text-teal-900 px-3 py-2 disabled:opacity-50';
const primary = button + ' bg-teal-700 !text-white';
const banks = Object.keys(auditBanks) as Bank[];

async function requireAdmin() {
  if (!isDevAdminUnlocked() || !(await ensureAuthenticated()))
    throw Error('Sign in and unlock Dev Admin first.');
}

async function applyFinding({ target, patch }: Finding) {
  await requireAdmin();
  if (!patch) throw Error('No correction selected.');
  const ref = doc(db, target.path);
  const fields = { ...patch };
  if (!target.prefix.startsWith('modules.')) {
    const content = { ...target.content };
    for (const [key, value] of Object.entries(patch)) content[key.slice(key.lastIndexOf('.') + 1)] = value;
    fields.contentHash = await computeContentHash(target.type, content);
  }
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    assertUnchanged(target, snap.data());
    if (!isDevAdminUnlocked()) throw Error('Dev Admin is locked.');
    tx.update(ref, { ...fields, updatedAt: serverTimestamp() });
  });
  const saved = await getDocFromServer(ref).catch(() => null);
  if (!verifyPatch(saved?.data(), fields))
    throw Error('Could not verify the saved fields. Reload the audit to check.');
}

async function inspect(
  target: AuditTarget,
  config: LocalConfig | null,
  multi: boolean,
  report: (provider?: string) => void,
): Promise<Finding | null> {
  if (!target.type) return { target, reason: 'Missing task type. Check manually.' };
  const result = await panelReview(target.type, target.content, config, multi);
  report(result.providerUsed);
  if (result.status === 'pass') return null;
  if (target.protected) return { target, reason: 'Manual edit protected. ' + result.reason };
  if (result.status === 'repair' && result.corrected) {
    try {
      return { target, reason: result.reason, patch: planAuditPatch(target, result.corrected) };
    } catch {
      return { target, reason: 'Review manually. ' + result.reason };
    }
  }
  return { target, reason: result.reason };
}

function ChangePreview({ target, patch }: { target: AuditTarget; patch: Patch }) {
  return (
    <div className="space-y-2">
      {Object.entries(patch).map(([key, after]) => {
        const before = key.startsWith(target.prefix)
          ? target.content[key.slice(target.prefix.length)]
          : target.mirrors[key];
        return (
          <div key={key}>
            <strong>{key}</strong>
            <div className="grid gap-2 md:grid-cols-2">
              {[before, after].map((value, i) => (
                <div key={i} className={i ? 'bg-emerald-50 p-2' : 'bg-amber-50 p-2'}>
                  <b>{i ? 'After' : 'Before'}</b>
                  <pre className="whitespace-pre-wrap break-words text-xs">
                    {JSON.stringify(value, null, 2) ?? '(missing)'}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function QuestionAudit() {
  const [scope, setScope] = useState<Bank | 'all'>('all');
  const [busy, setBusy] = useState<'' | 'loading' | 'scan' | 'apply'>('');
  const [cp, setCp] = useState(empty);
  const [saved, setSaved] = useState(loadCheckpoint);
  const [warning, setWarning] = useState(false);
  const [config, setConfig] = useState(loadLocalConfig);
  const [multi, setMulti] = useState(true);
  const { queue, cursor, findings, deferred } = cp;
  const total = queue.length + deferred.length;
  const report = total ? cp : saved;
  function persist(next: Checkpoint) {
    if (!mounted.current) return;
    setCp(next);
    const ok = saveCheckpoint(next);
    if (ok) setSaved(next);
    setWarning(!ok);
  }
  const [status, setStatus] = useState('');
  const stop = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stop.current = true;
    };
  }, []);

  async function load(restore = false) {
    if (
      !restore &&
      (saved || total) &&
      !window.confirm('Replace the previous audit and its findings with a fresh scan?')
    )
      return;
    const bankScope = restore && saved ? saved.scope : scope;
    setBusy('loading');
    setStatus('Loading Firebase records…');
    try {
      await requireAdmin();
      const lists = await Promise.all(
        (bankScope === 'all' ? banks : [bankScope]).map(async (bank) => {
          const snapshots = await getDocsFromServer(collection(db, bank));
          return snapshots.docs.flatMap((s) => enumerateTargets(bank, s.id, s.data()));
        }),
      );
      const tasks = lists.flat();
      if (!mounted.current || !isDevAdminUnlocked()) return;
      setScope(bankScope);
      persist(
        restore && saved ? reconcileCheckpoint(saved, tasks) : { ...empty, scope: bankScope, queue: tasks },
      );
      setStatus(
        tasks.length ? 'Ready. Start to send tasks for review.' : 'No active tasks in this selection.',
      );
    } catch {
      setStatus('Load failed. Check Dev Admin access and connection. Previous results were retained.');
    } finally {
      setBusy('');
    }
  }

  async function run(single = false) {
    if (!config) return;
    stop.current = false;
    setBusy('scan');
    let checkedBy = '';
    try {
      await requireAdmin();
      const message = await runAudit(cp, {
        single,
        inspect: (target) =>
          inspect(target, config, multi, (provider) => {
            checkedBy = provider
              ? 'Review received from ' + provider + '. '
              : 'Local checks flagged this task. ';
          }),
        progress: persist,
        status: setStatus,
        stopped: () => stop.current || !mounted.current || !isDevAdminUnlocked(),
        wait: async (ms) => {
          const until = Date.now() + ms;
          while (Date.now() < until && !stop.current && mounted.current && isDevAdminUnlocked())
            await new Promise((resolve) => setTimeout(resolve, Math.min(250, until - Date.now())));
        },
      });
      setStatus((single ? checkedBy : '') + message);
    } catch {
      setStatus('Paused. Check sign-in, Dev Admin access and provider settings. Progress was retained.');
    } finally {
      setBusy('');
    }
  }

  async function save(f: Finding) {
    setBusy('apply');
    setStatus('Saving and verifying…');
    try {
      await applyFinding(f);
      persist({ ...cp, findings: findings.map((v) => (v === f ? { ...v, saved: true } : v)) });
      setStatus('Verified in Firebase. Reload the studio after reviewing to refresh practice.');
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Apply failed. Check Firebase and reload the audit.');
    } finally {
      setBusy('');
    }
  }
  return (
    <section className="rounded-xl border border-teal-200 p-4 space-y-3 text-slate-800 text-sm">
      <h3 className="font-bold">AI Audit &amp; Repair</h3>
      <p>
        Connect FreeLLMAPI to scan Firebase tasks. Only your local router receives question
        content from Studio for this audit. It may forward requests to paid providers. AI can make mistakes. Each correction needs your approval.
      </p>
      <p className="text-xs">
        Keep this tab open while scanning. This browser saves one audit after each task. Restore checks
        Firebase again for changed tasks. Export a backup before applying changes.
      </p>
      <LocalReviewSettings config={config} onChange={setConfig} disabled={!!busy} />
      {config && (
        <label className="block">
          <input
            type="checkbox"
            checked={multi}
            disabled={!!busy}
            onChange={(e) => setMulti(e.target.checked)}
          />{' '}
          Ask additional models about flagged tasks. Repairs require two agreeing models when enabled.
        </label>
      )}
      {warning && (
        <p role="alert">
          Browser storage unavailable or full. Keep this tab open. Recent results are in memory only.
        </p>
      )}
      {report && (report.cursor > 0 || report.deferred.length > 0) && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={primary} onClick={() => downloadAudit(report, 'html')}>
            Download review
          </button>
          <button type="button" className={button} onClick={() => downloadAudit(report, 'json')}>
            Download JSON
          </button>
          <span className="text-xs">{report.cursor} checked · {report.findings.length} findings</span>
        </div>
      )}
      {saved && (
        <div className="flex flex-wrap items-center gap-2">
          {!total && (
            <button type="button" className={button} disabled={!!busy} onClick={() => load(true)}>
              Restore progress ({saved.cursor} checked · {saved.scope})
            </button>
          )}
          <button
            type="button"
            className={button}
            disabled={!!busy}
            onClick={() => {
              if (
                window.confirm(
                  'Clear this browser’s audit progress and findings? Firebase questions stay unchanged.',
                )
              ) {
                clearCheckpoint();
                setSaved(null);
                setCp(empty);
                setWarning(false);
                setStatus('');
              }
            }}
          >
            Clear progress
          </button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Audit scope"
          className="rounded-lg border p-2"
          value={scope}
          disabled={!!busy}
          onChange={(e) => {
            if (
              warning &&
              total &&
              !window.confirm('Recent progress could not be saved. Discard these results?')
            )
              return;
            setScope(e.target.value as Bank | 'all');
            setCp(empty);
            setStatus('');
          }}
        >
          <option value="all">All Firebase banks</option>
          {banks.map((b) => (
            <option key={b} value={b}>
              {auditBanks[b]}
            </option>
          ))}
        </select>
        <button type="button" className={button} disabled={!!busy} onClick={() => load()}>
          Load tasks
        </button>
        {busy === 'scan' ? (
          <button
            type="button"
            className={button}
            onClick={() => {
              stop.current = true;
              setStatus('Pausing after this task…');
            }}
          >
            Pause
          </button>
        ) : (
          cursor < total && (
            <button type="button" className={primary} disabled={!!busy || !config} onClick={() => run()}>
              {cursor === queue.length
                ? 'Retry deferred'
                : status.startsWith('Paused at task')
                  ? 'Retry and continue'
                  : cursor
                    ? 'Resume'
                    : 'Start auto audit'}{' '}
              ({total - cursor})
            </button>
          )
        )}
        {busy !== 'scan' && cursor < total && (
          <button type="button" className={button} disabled={!!busy || !config} onClick={() => run(true)}>
            Check one task
          </button>
        )}
      </div>
      {total > 0 && (
        <div>
          <progress className="w-full accent-teal-700" value={cursor} max={total} />
          <p>
            {cursor} of {total} checked · {cursor - findings.length} passed ·{' '}
            {findings.filter((f) => !f.saved).length} flagged · {findings.filter((f) => f.saved).length}{' '}
            verified repairs · {deferred.length} deferred
          </p>
        </div>
      )}
      <p role="status">{status}</p>
      {findings.map((f, i) => (
        <details key={i} className="rounded-lg border p-3 break-words">
          <summary className="cursor-pointer font-semibold">
            {f.saved ? 'Verified' : f.patch ? 'Suggested repair' : 'Review'} · {f.target.label}
          </summary>
          <p className="text-xs break-all">
            {f.target.path} · {f.target.type}
          </p>
          <p className="my-2">{f.reason}</p>
          {f.patch ? (
            <>
              <ChangePreview target={f.target} patch={f.patch} />
              {!f.saved && (
                <button type="button" className={primary + ' mt-2'} disabled={!!busy} onClick={() => save(f)}>
                  Approve and save this task to Firebase
                </button>
              )}
            </>
          ) : (
            <pre className="text-xs whitespace-pre-wrap break-words">
              {JSON.stringify(f.target.content, null, 2)}
            </pre>
          )}
        </details>
      ))}
    </section>
  );
}

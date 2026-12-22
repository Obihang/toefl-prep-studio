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
import { ReviewUnavailable, reviewTask } from '../../../utils/aiQuestionReview';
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

type Finding = { target: AuditTarget; reason: string; patch?: Patch; saved?: boolean };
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

async function inspect(target: AuditTarget, report: (provider?: string) => void): Promise<Finding | null> {
  if (!target.type) return { target, reason: 'Missing task type. Check manually.' };
  const result = await reviewTask(target.type, target.content);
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
  const [queue, setQueue] = useState<AuditTarget[]>([]);
  const [cursor, setCursor] = useState(0);
  const [findings, setFindings] = useState<Finding[]>([]);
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

  async function load() {
    setBusy('loading');
    setStatus('Loading Firebase records…');
    try {
      await requireAdmin();
      const lists = await Promise.all(
        (scope === 'all' ? banks : [scope]).map(async (bank) => {
          const snapshots = await getDocsFromServer(collection(db, bank));
          return snapshots.docs.flatMap((s) => enumerateTargets(bank, s.id, s.data()));
        }),
      );
      const tasks = lists.flat();
      setQueue(tasks);
      setCursor(0);
      setFindings([]);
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
    stop.current = false;
    setBusy('scan');
    let i = cursor;
    let authorized = false;
    let checkedBy = 'Local checks flagged the task before any AI call.';
    try {
      await requireAdmin();
      authorized = true;
      const end = single ? cursor + 1 : queue.length;
      for (; i < end && !stop.current; i++) {
        if (!isDevAdminUnlocked()) {
          authorized = false;
          throw Error();
        }
        setStatus('Checking ' + queue[i].label);
        const finding = await inspect(queue[i], (provider) => {
          if (provider) checkedBy = 'Review received from ' + provider + '.';
        });
        if (!mounted.current) return;
        if (finding) setFindings((prev) => [...prev, finding]);
        setCursor(i + 1);
      }
      setStatus(
        (single && i > cursor ? checkedBy + ' ' : '') +
          (i === queue.length
            ? 'Audit complete. Review flagged tasks below.'
            : 'Paused. Resume to continue.'),
      );
    } catch (e) {
      const reason = !authorized
        ? 'Sign in and unlock Dev Admin.'
        : e instanceof ReviewUnavailable
          ? e.message
          : 'Could not process this task. Reload and try again.';
      setStatus('Paused at task ' + (i + 1) + '. ' + reason + ' Retry keeps your progress.');
    } finally {
      setBusy('');
    }
  }

  async function save(f: Finding) {
    setBusy('apply');
    setStatus('Saving and verifying…');
    try {
      await applyFinding(f);
      setFindings((prev) => prev.map((v) => (v === f ? { ...v, saved: true } : v)));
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
        Load active Firebase tasks, then start an automatic scan. The configured AI providers receive question
        content and may charge for requests. AI can make mistakes. Each correction needs your approval.
      </p>
      <p className="text-xs">
        Keep this tab open. Closing it or loading again clears results. Export a backup before applying
        changes.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Audit scope"
          className="rounded-lg border p-2"
          value={scope}
          disabled={!!busy}
          onChange={(e) => {
            setScope(e.target.value as Bank | 'all');
            setQueue([]);
            setFindings([]);
            setCursor(0);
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
        <button type="button" className={button} disabled={!!busy} onClick={load}>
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
          cursor < queue.length && (
            <button type="button" className={primary} disabled={!!busy} onClick={() => run()}>
              {status.startsWith('Paused at task')
                ? 'Retry and continue'
                : cursor
                  ? 'Resume'
                  : 'Start auto audit'}{' '}
              ({queue.length - cursor})
            </button>
          )
        )}
        {busy !== 'scan' && cursor < queue.length && (
          <button type="button" className={button} disabled={!!busy} onClick={() => run(true)}>
            Check one task
          </button>
        )}
      </div>
      {queue.length > 0 && (
        <div>
          <progress className="w-full accent-teal-700" value={cursor} max={queue.length} />
          <p>
            {cursor} of {queue.length} checked · {cursor - findings.length} passed ·{' '}
            {findings.filter((f) => !f.saved).length} flagged · {findings.filter((f) => f.saved).length}{' '}
            verified repairs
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

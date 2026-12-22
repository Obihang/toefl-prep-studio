import React, { useState } from 'react';
import { doc, getDocFromServer, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db, ensureAuthenticated } from '../../../firebase';
import { getIdbStoreName, isDevAdminUnlocked, openIndexedDB } from '../../../utils/questionBankStorage';
import { planRepair, repairPaths, repairSaved, sameRepairValue, type Plan } from '../../../utils/planRepair';

// Only refresh a matching cached version. Do not copy unrelated cloud fields into local records.
async function refreshCache(plans: Plan[]) {
  const cache = await openIndexedDB();
  for (const plan of plans) {
    const [collection, id] = plan.path.split('/');
    const store = collection === 'questions' ? getIdbStoreName('exam') : 'toefl_mock_sets';
    if (!cache.objectStoreNames.contains(store)) continue;
    const row: any = await new Promise((resolve, reject) => {
      const req = cache.transaction(store).objectStore(store).get(id);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    if (!row) continue;
    const local = await planRepair(plan.path, row);
    if (!local.changes.length) continue;
    const original = JSON.stringify(row);
    for (const [key, value] of Object.entries(local.fields)) {
      const parts = key.split('.');
      const last = parts.pop()!;
      parts.reduce((obj, part) => obj[part], row)[last] = value;
    }
    await new Promise<void>((resolve, reject) => {
      const tx = cache.transaction(store, 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
      const table = tx.objectStore(store);
      const req = table.get(id);
      req.onsuccess = () => {
        if (JSON.stringify(req.result) === original) table.put(row);
      };
    });
  }
}

export function ReviewedRepairs() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [done, setDone] = useState(false);
  async function run(apply: boolean) {
    setBusy(true);
    setStatus('');
    try {
      if (!isDevAdminUnlocked() || !(await ensureAuthenticated()))
        throw Error('Sign in and unlock Dev Admin first.');
      if (!apply) {
        const preview = await Promise.all(
          repairPaths.map(async (path) => {
            const snapshot = await getDocFromServer(doc(db, path));
            return planRepair(path, snapshot.data());
          }),
        );
        const matched = preview.filter((p) => p.changes.length);
        setPlans(matched);
        const skipped = preview.length - matched.length;
        setStatus(
          matched.reduce((n, p) => n + p.changes.length, 0) +
            ' repairs in ' +
            matched.length +
            ' Firebase records. ' +
            skipped +
            ' records skipped. Missing, edited and already corrected items are left alone.',
        );
        return;
      }
      if (!plans.length) return;
      await runTransaction(db, async (tx) => {
        const snapshots = await Promise.all(plans.map((p) => tx.get(doc(db, p.path))));
        for (const [i, snap] of snapshots.entries()) {
          const expected = plans[i];
          const fresh = await planRepair(expected.path, snap.data());
          if (!sameRepairValue(fresh, expected))
            throw Error('Records changed. Preview again before applying.');
        }
        if (!isDevAdminUnlocked()) throw Error('Dev Admin is locked.');
        for (const p of plans) tx.update(doc(db, p.path), { ...p.fields, updatedAt: serverTimestamp() });
      });
      setStatus('Checking saved fields in Firebase…');
      const verified = await Promise.all(
        plans.map(async (plan) => {
          const saved = await getDocFromServer(doc(db, plan.path));
          return repairSaved(plan, saved.data());
        }),
      ).catch(() => {
        throw Error('Write completed, but Firebase could not be read back. Preview again to check.');
      });
      const count = verified.filter(Boolean).length;
      if (count !== plans.length)
        throw Error(`Verified ${count} of ${plans.length} records. Preview again to check remaining repairs.`);
      setDone(true);
      setPlans([]);
      setStatus(`Firebase updated. Verified all ${count} records. Reload to use the repaired questions.`);
      try {
        await refreshCache(plans);
      } catch {
        setStatus('Firebase updated. Local cache refresh failed. Reload before practicing.');
      }
    } catch (e) {
      setPlans([]);
      setStatus(e instanceof Error ? e.message : 'Unable to complete the request. Preview again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-slate-800 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold">Reviewed question repairs</h3>
          <p className="text-xs">
            Preview saved passages and sentence fixes before updating Firebase. Scores and history stay
            unchanged.
          </p>
        </div>
        {done ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => window.location.reload()}
            className="rounded-lg bg-teal-700 text-white px-3 py-2"
          >
            Reload studio
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => run(false)}
            className="rounded-lg bg-teal-700 text-white px-3 py-2 disabled:opacity-50"
          >
            {busy ? 'Working…' : 'Preview repairs'}
          </button>
        )}
      </div>
      {status && <p role="status">{status}</p>}
      {plans.map((p) => (
        <div key={p.path}>
          {p.changes.map((c, i) => (
            <details key={i} className="p-2 bg-white border-b">
              <summary className="cursor-pointer font-semibold">{c.label}</summary>
              <p className="text-xs text-slate-500 break-all">{p.path}</p>
              <p className="mt-2">
                <strong>Before</strong> {c.before}
              </p>
              <p className="mt-2 text-teal-900">
                <strong>After</strong> {c.after}
              </p>
            </details>
          ))}
        </div>
      ))}
      {plans.length > 0 && (
        <div className="flex gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => run(true)}
            className="rounded-lg bg-teal-700 text-white px-3 py-2 disabled:opacity-50"
          >
            Apply reviewed repairs to Firebase
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setPlans([]);
              setStatus('');
            }}
          >
            Cancel
          </button>
        </div>
      )}
    </section>
  );
}

import { auditBanks, planAuditPatch, type AuditTarget, type Bank, type Patch } from './auditTargets';
import { sameRepairValue } from './planRepair';
export type Scope = Bank | 'all';
export type Finding = { target: AuditTarget; reason: string; patch?: Patch; saved?: boolean };
export type Checkpoint = {
  scope: Scope;
  queue: AuditTarget[];
  cursor: number;
  findings: Finding[];
  deferred: AuditTarget[];
};
const storageKey = 'toefl_audit_checkpoint_v1';
const identity = (t: AuditTarget) => JSON.stringify([t.path, t.prefix]);
const object = (v: any) => !!v && typeof v === 'object' && !Array.isArray(v);
function validTarget(t: AuditTarget, scope: Scope) {
  if (!object(t) || typeof t.path !== 'string') return false;
  const [bank, id, ...rest] = t.path.split('/');
  return (
    Object.hasOwn(auditBanks, bank) &&
    (scope === 'all' || bank === scope) &&
    !!id &&
    !rest.length &&
    typeof t.prefix === 'string' &&
    typeof t.type === 'string' &&
    typeof t.label === 'string' &&
    typeof t.protected === 'boolean' &&
    object(t.content) &&
    object(t.mirrors)
  );
}
function validPatch(target: AuditTarget, patch: Patch) {
  if (!object(patch)) return false;
  const corrected = { ...target.content };
  for (const [path, value] of Object.entries(patch))
    if (path.startsWith(target.prefix)) corrected[path.slice(target.prefix.length)] = value;
  return sameRepairValue(planAuditPatch(target, corrected), patch);
}
export function saveCheckpoint(cp: Checkpoint): boolean {
  try {
    const { scope, queue, cursor, deferred } = cp;
    const indices = new Map(queue.map((t, i) => [identity(t), i]));
    const findings = cp.findings.map(({ target, reason, patch, saved }) => {
      const index = indices.get(identity(target));
      if (index === undefined || !sameRepairValue(queue[index], target)) throw Error('Unknown target');
      return { index, reason, patch, saved };
    });
    const data = JSON.stringify({ scope, queue, cursor, findings, deferred }, (key, value) => {
      if (
        /(api[_-]?key|authorization|access[_-]?token|refresh[_-]?token|password|secret|private[_-]?key)/i.test(
          key,
        )
      )
        throw Error('Sensitive field');
      return value;
    });
    localStorage.setItem(storageKey, data);
    return true;
  } catch {
    return false;
  }
}
export function loadCheckpoint(): Checkpoint | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const { scope, queue, cursor, findings, deferred } = JSON.parse(raw);
    if (
      (scope !== 'all' && !Object.hasOwn(auditBanks, scope)) ||
      !Array.isArray(queue) ||
      !Array.isArray(deferred) ||
      !Array.isArray(findings) ||
      !Number.isSafeInteger(cursor) ||
      cursor < 0 ||
      cursor > queue.length
    )
      return null;
    const all = [...queue, ...deferred];
    if (!all.every((t) => validTarget(t, scope)) || new Set(all.map(identity)).size !== all.length)
      return null;
    const seen = new Set<number>();
    return {
      scope,
      queue,
      cursor,
      deferred,
      findings: findings.map(({ index, reason, patch, saved }) => {
        const target = queue[index];
        if (
          !Number.isSafeInteger(index) ||
          index >= cursor ||
          seen.has(index) ||
          !target ||
          typeof reason !== 'string' ||
          (saved !== undefined && typeof saved !== 'boolean') ||
          (patch !== undefined && !validPatch(target, patch))
        )
          throw Error('Invalid finding');
        seen.add(index);
        return { target, reason, ...(patch && { patch }), ...(saved !== undefined && { saved }) };
      }),
    };
  } catch {
    return null;
  }
}
export function clearCheckpoint(): void {
  try {
    localStorage.removeItem(storageKey);
  } catch {
    /* storage disabled */
  }
}
export function reconcileCheckpoint(cp: Checkpoint, fresh: AuditTarget[]): Checkpoint {
  const remaining = new Map(fresh.map((t) => [identity(t), t]));
  const completed = new Map<string, AuditTarget>();
  const pending: AuditTarget[] = [],
    deferred: AuditTarget[] = [];
  const plain = (t: AuditTarget) => JSON.parse(JSON.stringify(t));
  cp.queue.forEach((old, i) => {
    const key = identity(old),
      current = remaining.get(key);
    if (!current) return;
    remaining.delete(key);
    if (i < cp.cursor && sameRepairValue(plain(old), plain(current))) completed.set(key, current);
    else pending.push(current);
  });
  for (const old of cp.deferred) {
    const key = identity(old),
      current = remaining.get(key);
    if (!current) continue;
    remaining.delete(key);
    if (sameRepairValue(plain(old), plain(current))) deferred.push(current);
    else pending.push(current);
  }
  return {
    scope: cp.scope,
    queue: [...completed.values(), ...pending, ...remaining.values()],
    cursor: completed.size,
    deferred,
    findings: cp.findings.flatMap((f) => {
      const target = completed.get(identity(f.target));
      return target ? [{ ...f, target }] : [];
    }),
  };
}

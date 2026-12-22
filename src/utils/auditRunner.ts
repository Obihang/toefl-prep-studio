import { ReviewUnavailable } from './aiQuestionReview';
import type { Checkpoint, Finding } from './auditCheckpoint';
import type { AuditTarget } from './auditTargets';

type Options = {
  single: boolean;
  inspect: (target: AuditTarget) => Promise<Finding | null>;
  progress: (cp: Checkpoint) => void;
  status: (message: string) => void;
  stopped: () => boolean;
  wait: (milliseconds: number) => Promise<void>;
};

export async function runAudit(initial: Checkpoint, o: Options) {
  let cp = initial;
  let pace = 1500;
  let consecutive = 0;
  let revisited = false;
  const update = (change: Partial<Checkpoint>) => {
    cp = { ...cp, ...change };
    o.progress(cp);
  };
  while (!o.stopped()) {
    if (cp.cursor === cp.queue.length) {
      if (!cp.deferred.length) return 'Audit complete. Review flagged tasks below.';
      if (revisited) return 'Paused. Some tasks are still deferred. Retry later.';
      revisited = true;
      update({ queue: [...cp.queue, ...cp.deferred], deferred: [] });
    }
    const target = cp.queue[cp.cursor];
    for (let attempt = 0; !o.stopped(); attempt++) {
      o.status('Checking ' + target.label);
      let finding;
      try {
        finding = await o.inspect(target);
      } catch (error) {
        if (!(error instanceof ReviewUnavailable)) throw error;
        const reason = error.message;
        const pause = 'Paused at task ' + (cp.cursor + 1) + '. ' + reason + ' Retry keeps your progress.';
        if (
          o.single ||
          (/Studio request limit/.test(reason) && attempt >= 2) ||
          !/429|limit|timeout|timed out|invalid AI|no answer|network|connect|50\d|unavailable|408|overload/i.test(
            reason,
          )
        )
          return pause;
        if (o.stopped()) break;
        pace = Math.min(15000, pace * 2);
        if (attempt >= 2 || revisited) {
          update({
            queue: cp.queue.filter((_, index) => index !== cp.cursor),
            deferred: [...cp.deferred, target],
          });
          if (++consecutive >= 3) return 'Paused after three unavailable tasks to conserve quota. ' + reason;
          o.status('Deferred ' + target.label + '. ' + reason);
          break;
        }
        const seconds = /429|rate limit/i.test(reason) ? 60 * (attempt + 1) : attempt ? 12 : 4;
        o.status(reason + ' Retrying in ' + seconds + ' seconds (retry ' + (attempt + 1) + ' of 2).');
        await o.wait(seconds * 1000);
        continue;
      }
      consecutive = 0;
      pace = Math.max(1500, Math.round(pace * 0.8));
      update({ cursor: cp.cursor + 1, findings: finding ? [...cp.findings, finding] : cp.findings });
      if (o.single)
        return cp.cursor === cp.queue.length && !cp.deferred.length
          ? 'Audit complete.'
          : 'Paused. Resume to continue.';
      break;
    }
    if (!o.stopped() && (cp.cursor < cp.queue.length || (cp.deferred.length && !revisited)))
      await o.wait(pace);
  }
  return 'Paused. Resume to continue.';
}

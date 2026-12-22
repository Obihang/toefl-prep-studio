import { reviewTask, ReviewUnavailable, type ReviewResult } from './aiQuestionReview';
import { askLocal, type LocalConfig } from './localReview';

type Vote = { result: ReviewResult; model: string };
function identity(name?: string) {
  const id =
    name
      ?.trim()
      .toLowerCase()
      .split('/')
      .pop()
      ?.replace(/:(free|exacto|nitro|floor|online)$/, '') || '';
  return /^(auto(:.*)?|fusion|default|free|unknown|)$/.test(id) ? '' : id;
}
function agrees(a: Vote, b: Vote) {
  if (!a.model || !b.model || a.model === b.model || a.result.status !== b.result.status) return false;
  if (a.result.status === 'pass') return true;
  if (a.result.status !== 'repair' || !a.result.corrected || !b.result.corrected) return false;
  const key = (v: Vote) =>
    JSON.stringify(v.result.corrected, (field, value) =>
      field === 'why' || field === 'explanation' ? undefined : value,
    );
  return key(a) === key(b);
}
function safeFailure(e: unknown) {
  if (e instanceof SyntaxError) return 'invalid AI review response';
  const code = (e as any)?.status;
  if (code === 0) return 'connection failed';
  if (code === 408 || code === 504) return 'request timed out';
  return Number.isInteger(code) && code >= 400 && code <= 599 ? 'HTTP ' + code : 'unavailable';
}
export function makePanelReview(local: typeof askLocal, direct: typeof reviewTask) {
  return async (
    type: string,
    content: any,
    config: LocalConfig | null,
    multi: boolean,
  ): Promise<ReviewResult> => {
    if (!config) return direct(type, content);
    const failures: string[] = [];
    const votes: Vote[] = [];
    async function query(slot: number): Promise<Vote | null> {
      let model: string | undefined;
      try {
        const result = await reviewTask(type, content, async (input) => {
          const answer = await local(config!, slot, input);
          model = answer.model;
          return answer.data;
        });
        if (model === undefined) return { result, model: '' };
        return {
          result: { ...result, providerUsed: 'local reviewer ' + (slot + 1) },
          model: identity(model),
        };
      } catch (e) {
        failures.push('Local reviewer ' + (slot + 1) + ' — ' + safeFailure(e) + '.');
        return null;
      }
    }
    let first = await query(0);
    if (!first) {
      try {
        const result = await direct(type, content);
        first = { result, model: identity(result.modelUsed) };
      } catch (e) {
        throw new ReviewUnavailable(
          failures.join(' ') +
            ' ' +
            (e instanceof ReviewUnavailable ? e.message : 'Direct review unavailable.'),
        );
      }
    }
    if (!multi || first.result.status === 'pass' || !first.result.providerUsed) return first.result;
    votes.push(first);
    const initialFailures = failures.length;
    for (const slot of [1, 2]) {
      const vote = await query(slot);
      if (!vote) continue;
      const match = votes.find((v) => agrees(v, vote));
      if (match)
        return {
          ...match.result,
          providerUsed: match.result.providerUsed + ' and ' + vote.result.providerUsed,
          reason: 'Two independent models agreed. ' + match.result.reason,
        };
      votes.push(vote);
    }
    if (failures.length > initialFailures)
      throw new ReviewUnavailable(failures.join(' ') + ' Independent review incomplete.');
    return {
      status: 'review',
      providerUsed: votes.map((v) => v.result.providerUsed).join(', '),
      reason: 'No independent agreement. Check manually. ' + votes.map((v) => v.result.reason).join(' / '),
    };
  };
}
export const panelReview = makePanelReview(askLocal, reviewTask);

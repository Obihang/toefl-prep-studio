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
  return /^(auto(:.*)?|fusion|default|free|cache|idempotency|unknown|)$/.test(id) ? '' : id;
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
export function makePanelReview(local: typeof askLocal) {
  return async (
    type: string,
    content: any,
    config: LocalConfig | null,
    multi: boolean,
    requireAgreement = false,
  ): Promise<ReviewResult> => {
    if (!config) throw new ReviewUnavailable('Connect FreeLLMAPI to audit questions.');
    const failures: string[] = [];
    const votes: Vote[] = [];
    const attempted = new Set<string>();
    async function query(slot: number): Promise<Vote | null> {
      let model: string | undefined;
      try {
        const result = await reviewTask(type, content, async (input) => {
          let selected = config!;
          const requested = selected.models[slot];
          if (slot > 0 && requested === 'auto') {
            const next = selected.availableModels?.find(id => {
              const name = identity(id);
              return name && !attempted.has(name) && !votes.some(v => v.model === name);
            });
            if (next) {
              const models: LocalConfig['models'] = [...selected.models];
              models[slot] = next;
              selected = { ...selected, models };
            }
          }
          attempted.add(identity(selected.models[slot]));
          const answer = await local(selected, slot, input);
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
    const first = await query(0);
    if (!first && !requireAgreement) throw new ReviewUnavailable(failures.join(' '));
    if (first) {
      if (!requireAgreement && (!multi || first.result.status === 'pass' || !first.result.providerUsed))
        return first.result;
      if (requireAgreement && !first.result.providerUsed) throw new ReviewUnavailable(first.result.reason);
      votes.push(first);
    }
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
    const independent = new Set(votes.map(v => v.model).filter(Boolean)).size;
    if (requireAgreement ? failures.length && independent < 2 : failures.length > initialFailures)
      throw new ReviewUnavailable(failures.join(' ') + ' Independent review incomplete.');
    if (requireAgreement && independent < 2)
      throw new ReviewUnavailable('Independent review incomplete. FreeLLMAPI did not identify two distinct reviewers. Reconnect to refresh the model list or select two different models.');
    return {
      status: 'review',
      providerUsed: votes.map((v) => v.result.providerUsed).join(', '),
      reason: 'No independent agreement. Check manually. ' + votes.map((v) => v.result.reason).join(' / '),
    };
  };
}
export const panelReview = makePanelReview(askLocal);

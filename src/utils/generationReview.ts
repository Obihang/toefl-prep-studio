import { validateNormalizedTask } from './taskNormalizer';

type Reviewer = typeof import('./aiQuestionReview').reviewTask;

// A failed review must never be treated as a usable generated task.
// Only one correction is attempted, then it must pass a fresh blind review.
export async function checkGeneratedTask(taskType: string, task: any, reviewer?: Reviewer,
  revise?: (feedback: string) => Promise<any>) {
  function checkShape(candidate: any) {
    if (!candidate || candidate.isFallback || candidate.isManualDevEdit ||
        !validateNormalizedTask(taskType, candidate)) {
      throw new Error('Automatic check rejected an invalid question');
    }
  }

  checkShape(task);
  const review = reviewer ?? (await import('./aiQuestionReview')).reviewTask;
  const result = await review(taskType, task);
  if (result.status === 'pass') return task;
  const corrected = result.status === 'repair' ? result.corrected : await revise?.(result.reason);
  if (!corrected) {
    throw new Error('Automatic check flagged this question for review. ' + result.reason);
  }
  checkShape(corrected);
  const verified = await review(taskType, corrected);
  if (verified.status !== 'pass') {
    throw new Error('Automatic check could not confirm the correction. ' + verified.reason);
  }
  return corrected;
}

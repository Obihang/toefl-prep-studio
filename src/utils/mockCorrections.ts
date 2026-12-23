import type { Plan } from './planRepair';
import { CURATED_MOCK_EXAM_SETS } from './mockExamSetsBank';

// Only the exact reviewed task versions are eligible, regardless of Firestore map order.
const reviewed = [
  ['mock_exam_sets/mock_ai_1793457311013', 'readingModule2Easy', 'readingPassage', '71c9ed4a01139c27eea1c84791dca3dd24d95d5e2bedba1b9ec4263ba11051d1'],
  ['mock_exam_sets/mock_ai_1793457311013', 'listeningModule2Hard', 'conversation', 'd2b282b377125df1973ad115c6fdb0afbd102487e3f54532c588c95b6eea2859'],
  ['mock_exam_sets/mock_ai_1793466845063', 'readingModule2Hard', 'readingPassage', 'f457c813aa7a7f3091112433b6592b513d4ff402e189bcd8da10931344422e28'],
  ['mock_exam_sets/mock_ai_1793466845063', 'writing', 'buildSentence', 'd538e951fc0edfd9ebf18538e26214e22ef4e3e98d9e46cedecc959818ba48fd'],
  ['mock_exam_sets/mock_set_1', 'readingModule2Hard', 'completeWords', 'ab6b2b64c43f47bc875e61ab303ab7a7e86c1423bea6c187375f93003dc0af9a'],
  ['mock_exam_sets/mock_set_2', 'readingModule2Hard', 'completeWords', 'c2fdf2dff9afa99a5b32f6a11b12e32e85ddd89517a4d97f68e57ec87e15ac0d'],
  ['mock_exam_sets/mock_set_2', 'listeningModule2Easy', 'chooseResponse', '8cb98eaff5ca6f2f51fe639b6b90a30487a27e85e4e6c3a79340bce6e5edc0ff'],
  ['mock_exam_sets/mock_set_2', 'listeningModule2Hard', 'chooseResponse', 'c56b51a137f313c1de890a6d76b6aa16c0b1971d025e0df9e758ebb6a0311fc2'],
  ['mock_exam_sets/mock_set_2', 'readingModule2Easy', 'completeWords', 'dc6b28bba6efc8199dc286b671df09d8c969a26b9388bb715af080bf9c614496'],
  ['mock_exam_sets/mock_set_2', 'readingModule2Easy', 'readingPassage', '65d79d64d216d971883936cacc87b97d6bd9ba1447ab7f7280e9621f90be1fbc'],
  ['mock_exam_sets/mock_set_2', 'readingModule1', 'completeWords', 'a358ebdbfb157494849a98a30bc729aef3f5347b8d730af1b77d00ef03d6d707'],
  ['mock_exam_sets/mock_set_3', 'readingModule1', 'completeWords', 'f50a72bcc503ad2b01fc5d9881cd9bef97b1d76c6b2a259b2e853648f60e5a21'],
] as const;

export const mockPaths = reviewed.map(([path]) => path);

function sortedJSON(value: unknown) {
  return JSON.stringify(value, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]]))
      : v,
  );
}

export async function addMockCorrections(plan: Plan, row: any, digest: (s: string) => Promise<string>) {
  for (const [path, stage, slot, hash] of reviewed) {
    if (path !== plan.path) continue;
    const module = row.modules?.[stage];
    const task = module?.[slot];
    if (!task || module.isEdited || module.isManualDevEdit || module.deleted) continue;
    if (await digest(sortedJSON(task)) !== hash) continue;

    const prefix = 'modules.' + stage + '.' + slot + '.';
    const label = [row.title, stage, task.title].join(' · ');
    const preview = (before: string, after: string) => plan.changes.push({ label, before, after });
    if (slot === 'readingPassage' && stage === 'readingModule2Hard') {
      const questions = structuredClone(task.questions);
      const q = questions[3];
      preview(q.q + ' ' + q.options[q.answer], q.q + ' ' + q.options[3]);
      q.correctAnswer = q.answer = 3;
      plan.fields[prefix + 'questions'] = questions;
    } else if (slot === 'buildSentence') {
      const items = structuredClone(task.items);
      const item = items[0];
      const context = 'What did the faculty committee recommend after reviewing the curriculum?';
      const sentence = 'It recommended adding a new course on academic writing.';
      preview(item.context + ' ' + item.answer, context + ' ' + sentence);
      item.context = context;
      item.framePrefix = 'It';
      item.frameSuffix = '.';
      item.targetChunks = ['recommended', 'adding', 'a new', 'course', 'on', 'academic writing'];
      item.words = item.scrambledWords = ['course', 'on', 'adding', 'academic writing', 'recommended', 'a new'];
      item.answer = item.correctSentence = item.targetSentence = sentence;
      item.grammarRule = item.explanation = 'Use a gerund after recommend to describe a proposed action.';
      plan.fields[prefix + 'items'] = items;
    } else if (slot === 'conversation') {
      const script = task.script.replace('per millimeter', 'per square millimeter');
      plan.fields[prefix + 'script'] = script;
      preview(task.script, script);
    } else if (slot === 'readingPassage' && task.passage.includes('byhorticultural')) {
      const passage = task.passage.replace('byhorticultural', 'by horticultural');
      plan.fields[prefix + 'passage'] = passage;
      preview(task.passage, passage);
    } else {
      const set = CURATED_MOCK_EXAM_SETS.find(s => 'mock_exam_sets/' + s.id === path);
      const fixed = (set?.modules[stage] as any)?.[slot];
      if (!fixed || fixed.id !== task.id) continue;
      if (slot === 'completeWords') {
        plan.fields[prefix + 'text'] = fixed.text;
        plan.fields[prefix + 'title'] = fixed.title;
        preview(task.text, fixed.title + ' · ' + fixed.text);
      } else if (slot === 'chooseResponse') {
        const items = structuredClone(task.items);
        const easy = stage === 'listeningModule2Easy';
        const display = (v: any) => easy ? v.audioPrompt : v.options[0];
        if (easy) items[0].audioPrompt = fixed.items[0].audioPrompt;
        else items[0].options[0] = fixed.items[0].options[0];
        plan.fields[prefix + 'items'] = items;
        preview(display(task.items[0]), display(items[0]));
      } else {
        plan.fields[prefix + 'passage'] = fixed.passage;
        plan.fields[prefix + 'questions'] = fixed.questions;
        const display = (v: any) => [v.passage, v.questions[0].options[1], v.questions[0].why, v.questions[2].why].join('\n');
        preview(display(task), display(fixed));
      }
    }
  }
}

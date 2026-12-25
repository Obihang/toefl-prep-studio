import { handleGenerateTask } from '../src/server/geminiHandler';
import { nextSeedTopic } from '../src/utils/examTopics';
import assert from 'node:assert/strict';
import { handleGenerateTaskEndpoint } from '../src/server/handlers';
import { callBackendGenerate, canGenerateTask } from '../src/services/geminiService';
import { draftLocal, loadLocalConfig, setLocalConfig, setLocalGeneration } from '../src/utils/localReview';
import { makePanelReview } from '../src/utils/panelReview';

const store = new Map<string, string>();
Object.assign(globalThis, {
  sessionStorage: { getItem: (k: string) => store.get(k), setItem: (k: string, v: string) => store.set(k,v) },
  window: new EventTarget(),
});
setLocalGeneration(true);
assert.equal(canGenerateTask(), false);
await assert.rejects(callBackendGenerate('write-email'), /Reconnect/);
setLocalConfig({ key: 'dummy-unified', models: ['auto','auto','auto'] });
assert.equal(canGenerateTask(), true);
let draft: any = { title: 'Seminar conflict', recipient: 'Professor Lee',
  situation: 'The seminar overlaps with a class you are required to attend.',
  goals: ['Explain the conflict', 'Ask for a recording', 'Suggest another meeting time'] };
let models: string[] = [];
let votes: boolean[] = [];
let calls = 0;
globalThis.fetch = async (url, init) => {
  const body = JSON.parse(String(init?.body));
  assert.ok(!String(init?.body).includes('dummy-unified'));
  const authorization = new Headers(init?.headers).get('Authorization');
  if (url === '/api/generate-task') {
    assert.equal(authorization, null);
    assert.ok(['prepare','validate'].includes(body.localStep));
    let status = 200;
    const res = { status(n: number) { status = n; return this; },
      json(data: unknown) { return Response.json(data, {status}); } };
    return await handleGenerateTaskEndpoint({ body } as any, res as any) as any;
  }
  assert.equal(url, 'http://127.0.0.1:3011/v1/chat/completions');
  assert.equal(authorization, 'Bearer dummy-unified');
  const i = calls++;
  if (i === 0) assert.match(body.messages[1].content, /recipient|interviewerName/);
  if (i === 2 && draft.interviewerName) assert.equal(body.model, 'two');
  if (i && models[i-1] === 'fail') return new Response('', {status: 429});
  const data = !i ? draft : models[i-1] === 'editor' ? { ...draft, title: 'Revised seminar' } : votes[i-1] ? {ok:true} : {issue:'ambiguous'};
  return Response.json({choices:[{message:{content:JSON.stringify(data)}}]},
    {headers:{'X-Routed-Via': i ? models[i-1] : 'author'}});
};
for (const [routes, answers, expected] of [
  [['one','two'], [true,true], 3],
  [['one','one','two'], [true,true,true], 4],
  [['one','two','three'], [false,true,true], 4],
  [['fail','two','three'], [false,true,true], 4],
  [['foo/one','one:free','one'], [true,true,true], 0],
  [['auto','auto','auto'], [true,true,true], 0],
  [['one','two','three','editor','one','two'], [true,false,false,false,true,true], 7],
  [['one','two','three','editor','one','two','three'], [true,false,false,false,true,false,false], 0],
  [['fail','fail','fail'], [], 0],
] as const) {
  calls = 0;
  models = [...routes];
  votes = [...answers];
  const result = callBackendGenerate('write-email');
  if (expected) {
    assert.equal((await result).data.title, expected === 7 ? "Revised seminar" : draft.title);
    assert.equal(calls, expected);
  } else {
    await assert.rejects(result, /flagged|incomplete|could not confirm/);
    assert.equal(calls, models.includes('editor') ? 8 : 4);
  }
}
setLocalConfig({key:'dummy-unified', models:['auto','auto','auto'], availableModels:['auto','foo/one:free','two']});
draft = { title:'Campus life', context:'An interview on work and study habits.',
  interviewerName:'Professor Lee', interviewerGender:'male',
  questions:['What is your favorite course?', 'How do you prepare for exams?', 'Should students work?', 'What changes would you suggest?']
    .map(question => ({question, prepTimeSeconds:0, responseTimeSeconds:45, suggestedPoints:['Example','Reason'], sampleAnswer:'I prefer to study with friends because they keep me motivated.'})) };
models = ['one','two'];
votes = [true,true];
for (let n=0; n<5; n++) {
  calls = 0;
  const { questions } = (await callBackendGenerate('speaking-interview')).data;
  assert.equal(questions.length, 4);
  assert.ok(questions.every((q: any) => q.prepTimeSeconds === 0 && q.responseTimeSeconds === 45));
  assert.equal(calls, 3);
}
const config = loadLocalConfig()!;
for (const status of [502, 504, 429, 401]) {
  const attempted: string[] = [];
  globalThis.fetch = async (url, init) => {
    assert.equal(url, 'http://127.0.0.1:3011/v1/chat/completions');
    attempted.push(JSON.parse(String(init?.body)).model);
    if (attempted.length === 1) return new Response('', {status});
    return Response.json({choices:[{message:{content:JSON.stringify(draft)}}]});
  };
  const result = draftLocal(config, 'Interview', 0.5);
  if (status >= 500) {
    assert.equal((await result).data.title, draft.title);
    assert.deepEqual(attempted, ['auto', 'foo/one:free']);
  } else {
    await assert.rejects(result, {status});
    assert.deepEqual(attempted, ['auto']);
  }
}
const item = { script: 'Where is the exit?', options: ['Red', 'Left', 'Down'], answer: 0 };
const panel = makePanelReview(async (_, i, input) => {
  assert.ok(!('answer' in input.questions[0]));
  return { model: 'model'+i, data: { answers: [{ index: 0, choice: 1, quote: item.script, reason: 'Direction' }] } };
});
const repair = await panel('listening-choose-response', item, {key:'',models:['a','b','c']}, true, true);
assert.equal(repair.status, 'repair');
assert.equal(repair.corrected.answer, 1);
assert.equal(store.size, 1);
for (const type of ['listen-repeat', 'write-email', 'speaking-interview']) {
  const topics = Array.from({ length: 6 }, () => nextSeedTopic(type, 'exam'));
  assert.equal(new Set(topics).size, 6);
}
await assert.rejects(handleGenerateTask('listen-repeat', 'intermediate', 'arts-humanities', {}, undefined, {
  step: 'validate', draft: { title: 'Museum', speakerName: 'Kim', speakerGender: 'female',
    sentences: Array(7).fill('Here is your ticket for admission.') }
}));
console.log('Local generation scenarios passed');

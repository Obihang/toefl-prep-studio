// Exercise production export and mock merge code without network or a Firebase account.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import path from 'node:path';

async function main() {
  const bundle = await build({
    entryPoints: [path.resolve(__dirname, '../src/utils/questionBankStorage.ts')],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    logLevel: 'silent',
    plugins: [{
      name: 'offline-backup',
      setup(api) {
        api.onResolve({ filter: /^(firebase\/firestore|\.\.\/firebase|\.\.\/services\/geminiService|\.\/apiKey|\.\/scoreTracker|\.\/voices|\.\/audioSpeech)$/ },
          args => ({ namespace: 'fake', path: args.path }));
        api.onLoad({ filter: /.*/, namespace: 'fake' }, () => ({ contents: 'module.exports = fake;' }));
      },
    }],
  });
  const fresh = { id: 'a', taskType: 'complete-words', content: { text: 'fixed', content: { text: 'bad' } } };
  const server: Record<string, any[]> = {
    deleted_questions: [{ id: 'removed' }],
    questions: [fresh],
    coach_questions: [{ ...fresh, id: 'c' }],
    mock_exam_sets: [{ id: 'mock_set_1', modules: { version: 'corrected' } }],
  };
  const local: Record<string, any[]> = {
    toefl_question_bank: [{ ...fresh, schemaVersion: 202612, content: { text: 'stale' } }],
    coach_questions: ['removed', 'extra'].map(id => ({ ...fresh, id, schemaVersion: 202612, content: { text: id } })),
    toefl_mock_sets: [{ id: 'mock_set_1', modules: { version: 'old' } }],
  };
  function request(result: any) {
    const req: any = { result };
    queueMicrotask(() => req.onsuccess?.());
    return req;
  }
  const idb = { open: () => request({
    objectStoreNames: { contains: () => true },
    transaction: (name: string) => {
      const tx: any = { objectStore: () => ({ getAll: () => request(local[name]), put: () => {} }) };
      queueMicrotask(() => tx.oncomplete?.());
      return tx;
    },
  }) };
  const fake = {
    db: {}, getScholarUsername: () => 'test',
    collection: (_: unknown, name: string) => name,
    getDocsFromServer: async (name: string) => {
      if (!server[name]) throw Error('offline');
      return server[name].map(row => ({ id: row.id, data: () => row }));
    },
  };
  const mod = { exports: {} as any };
  new Function('module', 'fake', 'indexedDB', bundle.outputFiles[0].text)(mod, fake, idb);
  const backup = JSON.parse(await mod.exports.exportFullDatabaseBackupJson());
  assert.equal(backup.summary.examBankTotal, 1);
  assert.equal(backup.summary.coachBankTotal, 2);
  const task = backup.examBank['complete-words'][0];
  assert.equal(task.text, 'fixed');
  assert.equal(task.content, undefined);
  assert.equal(backup.mockExamSets.find((s: any) => s.id === 'mock_set_1').modules.version, 'corrected');
  delete server.coach_questions;
  await assert.rejects(mod.exports.exportFullDatabaseBackupJson(), /offline/);
  console.log('Cold coach export, server overrides, local supplements, tombstones and offline failure passed.');
}

main().catch(error => { console.error(error); process.exitCode = 1; });

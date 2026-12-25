import assert from 'node:assert/strict';
import { chunkTextForTTS, stripSpeakerAndFormatting, playDecodedSpeech, stopSpeaking } from '../src/utils/audioSpeech';
import { parseDialogueLine } from '../src/utils/voices';

async function checkSpeech() {
  for (const sentence of ['Students must arrive at 9:30 tomorrow.', 'Meet at 10:15am.', '9:30 is fine.']) {
    assert.equal(stripSpeakerAndFormatting(sentence), sentence);
    assert.equal(parseDialogueLine(sentence).spokenText, sentence);
    assert.equal(stripSpeakerAndFormatting('Professor Evans: ' + sentence), sentence);
  }
  assert.equal(stripSpeakerAndFormatting('The manager said: wait here.'), 'The manager said: wait here.');
  assert.equal(stripSpeakerAndFormatting('Student 1: [laughs] Thanks!'), 'Thanks!');
  const prompt = 'Please return the books you borrowed from Dr. Smith before you leave the library and remember to bring your student identification card.';
  assert.deepEqual(chunkTextForTTS(prompt), [prompt]);
  const long = Array(8).fill(prompt).join(' ');
  assert.equal(chunkTextForTTS(long).join(' '), long);
  assert.deepEqual(chunkTextForTTS('extraordinary word', 6, 6), ['extraordinary', 'word']);

  let audio!: TestAudio;
  class TestAudio {
    dataset = {};
    playbackRate = 1;
    preservesPitch = false;
    onended?: () => void;
    onerror?: () => void;
    constructor() { audio = this; }
    async play() {}
    pause() {}
  }
  Object.assign(globalThis, { Audio: TestAudio });
  const sample = { duration: 13 } as AudioBuffer;
  let ended = 0;
  const run = () => playDecodedSpeech(sample, () => ended++, new Blob(), 0.85);
  const slow = run();
  assert.equal(audio.playbackRate, 0.85);
  assert.equal(audio.preservesPitch, true);
  assert.equal(ended, 0);
  audio.onended?.();
  await slow;
  const failed = run();
  audio.onerror?.();
  await assert.rejects(failed, /playback failed/);
  const stopped = run();
  stopSpeaking();
  await stopped;
  assert.equal(ended, 1);
  console.log('Speech clarity checks passed');
}

checkSpeech().then(() => process.exit(0), error => {
  console.error(error);
  process.exit(1);
});

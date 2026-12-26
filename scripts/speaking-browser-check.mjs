import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ARTIFACT_DIR =
  process.env.SCREENSHOT_DIR ||
  fs.mkdtempSync('/tmp/toefl-speaking-');
fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

const GD_URL = 'http://127.0.0.1:4445';
const APP_URL = 'http://127.0.0.1:4173';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForUrl(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await sleep(250);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function wd(sessionId, method, endpoint, body) {
  const url = sessionId ? `${GD_URL}/session/${sessionId}${endpoint}` : `${GD_URL}${endpoint}`;
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(`WebDriver ${method} ${endpoint} failed (${res.status}): ${JSON.stringify(json)}`);
  }
  return json.value;
}

async function exec(sessionId, script, args = []) {
  return wd(sessionId, 'POST', '/execute/sync', { script, args });
}

async function execAsync(sessionId, script, args = []) {
  return wd(sessionId, 'POST', '/execute/async', { script, args });
}

async function setViewport(sessionId, width, height) {
  await wd(sessionId, 'POST', '/window/rect', { width: Math.max(width, 500), height: height + 150 });
  await exec(sessionId, `window.frameElement.width=${width};window.frameElement.height=${height};`);
  assert.equal(await exec(sessionId, 'return innerWidth'), width);
  await sleep(150);
}

async function saveScreenshot(sessionId, filename) {
  assert.ok(await exec(sessionId, 'return !document.querySelector("header") || document.querySelector("header").scrollWidth <= innerWidth+1'), filename);
  const b64 = await wd(sessionId, 'GET', '/screenshot');
  const outPath = path.join(ARTIFACT_DIR, filename);
  fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
  return outPath;
}

async function installMocks(sessionId) {
  await exec(
    sessionId,
    `
    if (window.__speakingMocksInstalled) return;
    window.__speakingMocksInstalled = true;
    try { Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true }); } catch {}
    window.__mockTtsCalls = [];
    window.__mockPlaybackCalls = [];
    window.__mockLogs = [];
    const origWarn = console.warn.bind(console);
    const origErr = console.error.bind(console);
    console.warn = (...a) => { window.__mockLogs.push('WARN: ' + a.map(String).join(' ')); origWarn(...a); };
    console.error = (...a) => { window.__mockLogs.push('ERR: ' + a.map(String).join(' ')); origErr(...a); };
    window.__mockTranscript = 'This is a clear mock spoken response for testing.';

    // Valid silent WAV (> 2KB so any min-size guard accepts it)
    const wavBytes = new Uint8Array(2048);
    const view = new DataView(wavBytes.buffer);
    const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) wavBytes[off + i] = s.charCodeAt(i); };
    writeStr(0, 'RIFF'); view.setUint32(4, 2040, true); writeStr(8, 'WAVE');
    writeStr(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
    view.setUint16(22, 1, true); view.setUint32(24, 8000, true); view.setUint32(28, 8000, true);
    view.setUint16(32, 1, true); view.setUint16(34, 8, true); writeStr(36, 'data'); view.setUint32(40, 2004, true);
    const wavBlob = new Blob([wavBytes], { type: 'audio/mpeg' });
    const wavUrl = URL.createObjectURL(wavBlob);

    let wavBin = '';
    for (let i = 0; i < wavBytes.length; i++) wavBin += String.fromCharCode(wavBytes[i]);
    const wavB64 = btoa(wavBin);

    // Mock fetch for /api/tts and /api/transcribe
    const origFetch = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input?.url || '';
      if (url.includes('/api/tts')) {
        let text = '';
        try { text = JSON.parse(init?.body || '{}').text || ''; } catch {}
        window.__mockTtsCalls.push({ text, ts: Date.now() });
        return new Response(JSON.stringify({
          success: true,
          audioBase64: wavB64,
          mimeType: 'audio/wav',
          modelUsed: 'Mock TTS',
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (url.includes('/api/transcribe')) {
        return new Response(JSON.stringify({
          success: true,
          transcript: window.__mockTranscript,
          words: window.__mockTranscript.split(/\\s+/).map((w, i) => ({ word: w, start: i * 0.3, end: i * 0.3 + 0.25 })),
          durationMs: 3000
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      if (url.includes('firestore.googleapis.com') || url.includes('firebase')) {
        return new Response(JSON.stringify({ documents: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      return origFetch(input, init);
    };

    // Mock AudioContext so decodeAudioData + playRecordingBeep + mic analyser work in headless Firefox
    class MockAudioContext {
      constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; }
      resume() { this.state = 'running'; return Promise.resolve(); }
      close() { return Promise.resolve(); }
      createBuffer(channels, length, sampleRate) {
        return { duration: length / sampleRate, numberOfChannels: channels, sampleRate, length, getChannelData: () => new Float32Array(length) };
      }
      decodeAudioData() {
        return Promise.resolve({ duration: 0.05, numberOfChannels: 1, sampleRate: 24000, length: 1200, getChannelData: () => new Float32Array(1200) });
      }
      createBufferSource() {
        return {
          buffer: null,
          playbackRate: { value: 1 },
          connect() {},
          disconnect() {},
          start() {
            window.__mockPlaybackCalls.push({ via: 'AudioContext', ts: Date.now() });
            setTimeout(() => { if (typeof this.onended === 'function') this.onended(); }, 40);
          },
          stop() {},
        };
      }
      createOscillator() {
        return {
          type: 'sine',
          frequency: { value: 440, setValueAtTime() {} },
          connect() {},
          start() {},
          stop() {},
        };
      }
      createGain() {
        return {
          gain: { value: 0.1, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
          connect() {},
        };
      }
      createMediaStreamSource() { return { connect() {}, disconnect() {} }; }
      createAnalyser() {
        return {
          fftSize: 256,
          frequencyBinCount: 128,
          getByteFrequencyData(arr) { arr.fill(40); },
          getByteTimeDomainData(arr) { arr.fill(140); },
        };
      }
    }
    window.AudioContext = MockAudioContext;
    window.webkitAudioContext = MockAudioContext;

    // Fast mock Audio (supports both on* properties and addEventListener)
    window.Audio = class MockAudio {
      constructor(src) {
        this.src = src || wavUrl;
        this.playbackRate = 1;
        this.loop = false;
        this.duration = 0.05;
        this._listeners = {};
      }
      addEventListener(ev, fn) { (this._listeners[ev] ||= []).push(fn); }
      removeEventListener(ev, fn) { this._listeners[ev] = (this._listeners[ev] || []).filter(f => f !== fn); }
      _emit(ev) {
        if (typeof this['on' + ev] === 'function') this['on' + ev]();
        for (const fn of (this._listeners[ev] || [])) fn();
      }
      play() {
        window.__mockPlaybackCalls.push({ src: this.src, ts: Date.now(), via: 'Audio' });
        setTimeout(() => this._emit('loadedmetadata'), 5);
        setTimeout(() => this._emit('canplaythrough'), 10);
        setTimeout(() => this._emit('play'), 15);
        setTimeout(() => this._emit('ended'), 45);
        return Promise.resolve();
      }
      pause() {}
    };

    // Fast mock speechSynthesis
    window.speechSynthesis = {
      speaking: false,
      cancel() { this.speaking = false; },
      getVoices() { return [{ name: 'Mock English', lang: 'en-US', default: true }]; },
      speak(utt) {
        window.__mockPlaybackCalls.push({ text: utt?.text || '', ts: Date.now(), via: 'speechSynthesis' });
        this.speaking = true;
        setTimeout(() => {
          this.speaking = false;
          if (typeof utt?.onend === 'function') utt.onend();
        }, 40);
      }
    };

    // Mock getUserMedia + MediaRecorder + SpeechRecognition
    const fakeTrack = { stop() {}, readyState: 'live', kind: 'audio' };
    const fakeStream = { getTracks: () => [fakeTrack], getAudioTracks: () => [fakeTrack] };
    if (!navigator.mediaDevices) navigator.mediaDevices = {};
    navigator.mediaDevices.getUserMedia = async () => fakeStream;

    window.MediaRecorder = class MockMediaRecorder {
      constructor() { this.state = 'inactive'; }
      start() { this.state = 'recording'; }
      stop() {
        this.state = 'inactive';
        const bigBlob = new Blob([new Uint8Array(2048)], { type: 'audio/webm' });
        if (typeof this.ondataavailable === 'function') this.ondataavailable({ data: bigBlob });
        if (typeof this.onstop === 'function') this.onstop();
      }
    };
    window.MediaRecorder.isTypeSupported = () => true;

    class MockSpeechRec {
      start() {
        setTimeout(() => {
          if (typeof this.onresult === 'function') {
            this.onresult({
              resultIndex: 0,
              results: Object.assign([[{ transcript: window.__mockTranscript, confidence: 0.95 }]], {
                0: Object.assign([{ transcript: window.__mockTranscript, confidence: 0.95 }], { isFinal: true }),
                length: 1
              })
            });
          }
        }, 30);
      }
      stop() { if (typeof this.onend === 'function') this.onend(); }
      abort() {}
    }
    window.SpeechRecognition = MockSpeechRec;
    window.webkitSpeechRecognition = MockSpeechRec;
    `,
  );
}

async function clickByText(sessionId, tagSelector, textSubstring, exact = false) {
  const clicked = await exec(
    sessionId,
    `
    const els = Array.from(document.querySelectorAll(arguments[0]));
    const target = els.find(el => {
      if (el.disabled || el.offsetParent === null) return false;
      const t = (el.textContent || '').trim();
      return arguments[2] ? t === arguments[1] : t.includes(arguments[1]);
    });
    if (!target) return false;
    target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    target.click();
    return true;
    `,
    [tagSelector, textSubstring, exact],
  );
  return clicked;
}

async function waitForText(sessionId, textSubstring, timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const found = await exec(
      sessionId,
      `return (document.body.innerText || '').includes(arguments[0]);`,
      [textSubstring],
    );
    if (found) return true;
    await sleep(150);
  }
  return false;
}

async function run() {
  const viteProc = spawn('npx', ['vite', 'preview', '--port', '4173', '--strictPort'], {
    stdio: 'ignore',
    detached: true,
  });
  const gdProc = spawn('geckodriver', ['--port', '4445'], {
    stdio: 'ignore',
    detached: true,
  });

  let sessionId = null;
  try {
    await waitForUrl(APP_URL);
    await waitForUrl(`${GD_URL}/status`);

    const session = await wd(null, 'POST', '/session', {
      capabilities: {
        alwaysMatch: {
          browserName: 'firefox',
          'moz:firefoxOptions': { args: ['-headless'] },
        },
      },
    });
    sessionId = session.sessionId;
    // Size the inner viewport independently of Firefox's minimum window width.
    await wd(sessionId, 'POST', '/url', { url: APP_URL });
    await exec(sessionId, `document.open(); document.write('<body></body>'); document.close(); document.body.innerHTML='<iframe style="border:0" width="1366" height="768" src="/"></iframe>'; document.body.style.margin='0'`);
    await wd(sessionId, 'POST', '/frame', { id: 0 });
    await setViewport(sessionId, 1366, 768);
    await waitForText(sessionId, 'Speaking');
    await installMocks(sessionId);
    // Dismiss "Choose Display Name" modal if present
    await exec(
      sessionId,
      `
      localStorage.setItem('toefl_display_name', 'TestScholar');
      const input = document.querySelector('input[placeholder*="TOEFLScholar"]');
      if (input) {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(input, 'TestScholar');
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      `,
    );
    await sleep(100);
    await clickByText(sessionId, 'button', 'Continue to Practice');
    await sleep(200);
    await exec(sessionId, `document.dispatchEvent(new Event('pointerdown', { bubbles: true })); document.dispatchEvent(new Event('keydown', { bubbles: true }));`);

    // 1. Navigate to Speaking -> Listen & Repeat (Exam mode, 7 items)
    assert.ok(await clickByText(sessionId, 'button', 'Speaking'), 'Click Speaking section');
    await sleep(300);
    assert.ok(await clickByText(sessionId, 'button', 'Listen & Repeat'), 'Click Listen & Repeat');
    await sleep(400);
    // Advance once via Next Question so App.tsx syncBank sees a user-selected task (currentActive !== initialTask)
    await clickByText(sessionId, 'button', 'Next Question');
    await sleep(300);

    // Verify 7-item Exam StepProgressBar is non-interactive progressbar
    const examBar = await exec(
      sessionId,
      `
      const bar = document.querySelector('[role="progressbar"]');
      const live = document.body.innerText.includes('Item 1 of 7');
      const scrollOk = document.documentElement.scrollWidth <= window.innerWidth;
      return { hasBar: Boolean(bar), max: bar?.getAttribute('aria-valuemax'), live, scrollOk };
      `,
    );
    assert.ok(examBar.hasBar && examBar.max === '7' && examBar.live, `Expected 7-item Exam progressbar, got ${JSON.stringify(examBar)}`);
    assert.ok(examBar.scrollOk, 'No horizontal overflow on 1366x768 Exam Listen & Repeat');

    // Capture active Listen & Repeat screenshots at 1366x768 and 390x844
    await saveScreenshot(sessionId, 'lr-exam-active-1366.png');
    await setViewport(sessionId, 390, 844);
    const mobileOverflowLr = await exec(
      sessionId,
      `
      const sw = document.documentElement.scrollWidth;
      const iw = window.innerWidth;
      const card = document.querySelector('.max-w-3xl');
      const cardRect = card ? card.getBoundingClientRect() : null;
      const bar = document.querySelector('[role="progressbar"], [role="tablist"]');
      const barRect = bar ? bar.getBoundingClientRect() : null;
      return {
        iw,
        sw,
        cardOk: !cardRect || cardRect.right <= iw + 1,
        barOk: !barRect || barRect.right <= iw + 1,
      };
      `,
    );
    assert.ok(mobileOverflowLr.cardOk && mobileOverflowLr.barOk, `Speaking card/StepProgressBar overflow on narrow viewport: ${JSON.stringify(mobileOverflowLr)}`);
    await saveScreenshot(sessionId, 'lr-exam-active-390.png');
    await setViewport(sessionId, 1366, 768);

    // Start Practice on item 1, complete item 1, then immediately reset during 500ms delay
    await exec(sessionId, "window.dispatchEvent(new Event('pointerdown'));");
    await exec(sessionId, `window.__mockPlaybackCalls = [];`);
    assert.ok(await clickByText(sessionId, 'button', 'Start Practice'), 'Click Start Practice');
    const gotStop = await waitForText(sessionId, 'Stop (Enter)', 5000);
    if (!gotStop) {
      const dbg = await exec(sessionId, `return { tts: window.__mockTtsCalls.length, play: window.__mockPlaybackCalls.length, logs: window.__mockLogs.slice(-10), text: document.body.innerText.slice(0, 500) };`);
      throw new Error('Wait for Stop (Enter) failed: ' + JSON.stringify(dbg));
    }
    await clickByText(sessionId, 'button', 'Stop (Enter)');
    assert.ok(await waitForText(sessionId, '1 of 7 completed', 2000), 'Wait for item 1 completion');
    const playCountAtReset = await exec(sessionId, `return window.__mockPlaybackCalls.length;`);
    assert.ok(await clickByText(sessionId, 'button', 'More'), 'Open More menu');
    await sleep(30);
    assert.ok(await clickByText(sessionId, 'button', 'Reset Attempt'), 'Click Reset Attempt during 500ms delay');
    await sleep(750);
    const playCountAfterWait = await exec(sessionId, `return window.__mockPlaybackCalls.length;`);
    assert.equal(playCountAfterWait, playCountAtReset, 'No stale audio should play after Reset during 500ms delay');

    // Complete all 7 items via Start Practice (Auto-Flow) -> verify Review NOT available after item 1, then opens after item 7
    assert.ok(await clickByText(sessionId, 'button', 'Start Practice'), 'Start Auto-Flow for 7-item Exam');
    for (let idx = 0; idx < 7; idx++) {
      const okStop = await waitForText(sessionId, 'Stop (Enter)', 5000);
      if (!okStop) {
        const dbg = await exec(sessionId, `return { logs: window.__mockLogs.slice(-8), text: document.body.innerText.slice(450, 1300) };`);
        throw new Error(`Wait for Stop (Enter) failed on item ${idx + 1}. ` + JSON.stringify(dbg));
      }
      await clickByText(sessionId, 'button', 'Stop (Enter)');
      await sleep(200);
      if (idx === 0) {
        const hasReviewAfterOne = await exec(
          sessionId,
          `return Array.from(document.querySelectorAll('button')).some(b => /Review \\(1\\/7\\)|View Session Review/.test(b.textContent || ''));`,
        );
        assert.equal(hasReviewAfterOne, false, 'Exam Review must NOT be available after 1 of 7 items');
      }
      if (idx < 6) {
        assert.ok(await waitForText(sessionId, `Sentence ${idx + 2} of 7`, 4000), "Advance to next sentence");
      }
    }
    assert.ok(await waitForText(sessionId, 'Session Review (7 / 7 Completed)', 5000), 'Exam Review should open after all 7 items');
    await saveScreenshot(sessionId, 'lr-exam-review-1366.png');
    await setViewport(sessionId, 390, 844);
    await saveScreenshot(sessionId, 'lr-exam-review-390.png');
    await setViewport(sessionId, 1366, 768);

    // 2. Switch to Coach Mode (12-item Listen & Repeat)
    assert.ok(await clickByText(sessionId, 'button', 'Coach'), 'Switch to Coach Mode');
    await sleep(400);
    const coachBar = await exec(
      sessionId,
      `
      const tablist = document.querySelector('[role="tablist"]');
      const tabs = document.querySelectorAll('[role="tab"]');
      return { hasTablist: Boolean(tablist), count: tabs.length };
      `,
    );
    assert.ok(coachBar.hasTablist && coachBar.count === 12, `Expected 12-item Coach tablist, got ${JSON.stringify(coachBar)}`);

    // Click step 6 and step 12 -> verify no vertical page scroll & jumping to last item does not finish set
    await exec(sessionId, `window.scrollTo(0, 0);`);
    await exec(sessionId, `document.querySelectorAll('[role="tab"]')[5].click();`);
    await sleep(150);
    await exec(sessionId, `document.querySelectorAll('[role="tab"]')[11].click();`);
    await sleep(150);
    const afterJump = await exec(
      sessionId,
      `return { scrollY: window.scrollY, inReview: Boolean(document.querySelector('#listen-repeat-cumulative-result')), label: document.body.innerText.includes('Item 12 of 12') };`,
    );
    assert.equal(afterJump.scrollY, 0, 'Step changes must not cause vertical page scroll');
    assert.equal(afterJump.inReview, false, 'Jumping to last item must not finish partial set');
    assert.ok(afterJump.label, 'Should show Item 12 of 12');

    // Return to item 1, complete item 1 only, open Review (1/12), verify no future prompts appear
    await exec(sessionId, `document.querySelectorAll('[role="tab"]')[0].click();`);
    await sleep(150);
    // Disable Auto-Flow Sequence in Coach mode so item 1 completion stays idle for Review (1/12)
    await clickByText(sessionId, 'button', 'More');
    await sleep(50);
    await exec(sessionId, `const cb = Array.from(document.querySelectorAll('label')).find(l => l.textContent?.includes('Auto-Flow Sequence'))?.querySelector('input[type="checkbox"]'); if (cb && cb.checked) cb.click();`);
    await clickByText(sessionId, 'button', 'More');
    await sleep(50);
    assert.ok(await clickByText(sessionId, 'button', 'Speak', true), 'Click exact Speak button');
    assert.ok(await waitForText(sessionId, 'Stop (Enter)', 3000), 'Wait for Coach Stop (Enter)');
    await clickByText(sessionId, 'button', 'Stop (Enter)');
    assert.ok(await waitForText(sessionId, 'Check', 3000), 'Wait for Check button');
    await clickByText(sessionId, 'button', 'Check', true);
    assert.ok(await waitForText(sessionId, 'Review (1/', 3000), 'Wait for Coach Review (1/...)');
    const revOk = await clickByText(sessionId, 'button', 'Review (1/');
    if (!revOk) {
      const dbg = await exec(sessionId, `return Array.from(document.querySelectorAll('button')).filter(b => (b.textContent || '').includes('Review')).map(b => ({ t: b.textContent, d: b.disabled, op: Boolean(b.offsetParent) }));`);
      throw new Error('Review button not clickable: ' + JSON.stringify(dbg));
    }
    await sleep(250);
    const coachReviewText = await exec(sessionId, `return document.querySelector('#listen-repeat-cumulative-result')?.innerText || '';`);
    assert.ok(coachReviewText.includes('#1') && !coachReviewText.includes('#2'), 'Coach partial Review must show only attempted item #1 and no future items');

    // 3. Switch back to Exam Mode -> Take an Interview (4 questions)
    assert.ok(await clickByText(sessionId, 'button', 'Official Exam Mode'), 'Switch to Exam Mode');
    await sleep(300);
    assert.ok(await clickByText(sessionId, 'button', 'Take an Interview'), 'Click Take an Interview');
    await sleep(400);
    const ivBar = await exec(
      sessionId,
      `
      const bar = document.querySelector('[role="progressbar"]');
      return { hasBar: Boolean(bar), max: bar?.getAttribute('aria-valuemax'), label: document.body.innerText.includes('Question 1 of 4') };
      `,
    );
    assert.ok(ivBar.hasBar && ivBar.max === '4' && ivBar.label, `Expected 4-question Interview progressbar, got ${JSON.stringify(ivBar)}`);
    await saveScreenshot(sessionId, 'interview-active-1366.png');
    await setViewport(sessionId, 390, 844);
    assert.ok(await exec(sessionId, `const c = document.querySelector('.max-w-3xl'); return !c || c.getBoundingClientRect().right <= window.innerWidth + 1;`), 'No horizontal overflow on 390x844 Interview card');
    await saveScreenshot(sessionId, 'interview-active-390.png');
    await setViewport(sessionId, 1366, 768);

    // Complete all 4 interview questions via Start (Auto-Flow)
    assert.ok(await clickByText(sessionId, 'button', 'Start'), 'Start Interview Auto-Flow');
    for (let q = 0; q < 4; q++) {
      assert.ok(await waitForText(sessionId, 'Stop (Enter)', 5000), `Wait for Interview Stop (Enter) on Q${q + 1}`);
      await clickByText(sessionId, 'button', 'Stop (Enter)');
      await sleep(250);
      if (q < 3) {
        await waitForText(sessionId, `Question ${q + 2} of 4`, 4000);
      }
    }
    assert.ok(await waitForText(sessionId, 'TOEFL Speaking Diagnostic Evaluation', 5000), 'Interview Review should open after 4 questions');
    await clickByText(sessionId, 'button', 'Instant Local Grader');
    await sleep(500);
    await saveScreenshot(sessionId, 'interview-review-1366.png');
    await setViewport(sessionId, 390, 844);
    await saveScreenshot(sessionId, 'interview-review-390.png');
    await setViewport(sessionId, 1366, 768);

    // 4. Check Full Mock Test layout at 1366x768 and 390x844
    assert.ok(await clickByText(sessionId, 'button', 'Full Mock Test'), 'Open Full Mock Test');
    await sleep(400);
    const mockOk1366 = await exec(sessionId, `const c = document.querySelector('.max-w-3xl, .max-w-4xl'); return !c || c.getBoundingClientRect().right <= window.innerWidth + 1;`);
    assert.ok(mockOk1366, 'No horizontal overflow on 1366x768 Mock');
    await setViewport(sessionId, 390, 844);
    const mockOk390 = await exec(sessionId, `const c = document.querySelector('.max-w-3xl, .max-w-4xl'); return !c || c.getBoundingClientRect().right <= window.innerWidth + 1;`);
    assert.ok(mockOk390, 'No horizontal overflow on 390x844 Mock');

    console.log('speaking-browser-check: ALL BROWSER CHECKS PASSED');
    console.log('Screenshots saved to:', ARTIFACT_DIR);
  } finally {
    if (sessionId) {
      await wd(sessionId, 'DELETE', '').catch(() => {});
    }
    try { process.kill(-viteProc.pid); } catch {}
    try { process.kill(-gdProc.pid); } catch {}
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

import React, { useState } from 'react';
import { Volume2, CheckCircle2, Play, AlertCircle, Sparkles } from 'lucide-react';
import { stopSpeaking } from '../../../../utils/audioSpeech';
import {
  getTtsHeaders,
  getAuthHeaders,
  getStoredTtsApiKey,
  getStoredTtsProvider,
  setStoredTtsApiKey,
  setStoredTtsProvider,
} from '../../../../utils/apiKey';

export const VoiceAndSpeechSection: React.FC = () => {
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; warning?: string } | null>(null);
  const [ttsTestError, setTtsTestError] = useState<string | null>(null);
  const [isMale, setIsMale] = useState(false);
  const [ttsProvider, setTtsProvider] = useState<string>(() => getStoredTtsProvider());
  const [drafts, setDrafts] = useState({ groq: '', gemini: '' });
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const renderKey = (provider: 'groq' | 'gemini') => {
    const name = provider === 'groq' ? 'Groq' : 'Gemini';
    const saved = Boolean(getStoredTtsApiKey(provider));
    const update = (value: string) => {
      setStoredTtsProvider(ttsProvider);
      setStoredTtsApiKey(provider, value);
      setDrafts(current => ({ ...current, [provider]: '' }));
      setSavedNotice(name + (value ? ' TTS key saved.' : ' TTS key removed from this browser.'));
      setTestResult(null);
      setTtsTestError(null);
    };
    return (
      <div key={provider} className="space-y-1">
        <label htmlFor={'tts-' + provider} className="font-semibold">
          {name} TTS key{provider !== ttsProvider && ' (optional fallback)'}{saved && ' · Saved'}
        </label>
        <div className="flex flex-wrap gap-2">
          <input id={'tts-' + provider} type="password" autoComplete="new-password"
            className="flex-1 min-w-32 rounded-lg border border-teal-400 bg-white px-3 py-2"
            placeholder={saved ? 'Enter a replacement key' : 'Enter a dedicated TTS key'}
            value={drafts[provider]} onChange={event => {
              setDrafts({ ...drafts, [provider]: event.target.value });
              setSavedNotice(null);
            }} />
          <button type="button" disabled={!drafts[provider].trim() || isTesting}
            className="rounded-lg px-3 py-2 bg-teal-800 text-white disabled:opacity-50"
            onClick={() => update(drafts[provider].trim())}>Save</button>
          {saved && <button type="button" disabled={isTesting} aria-label={'Remove ' + name + ' TTS key'}
            className="rounded-lg px-3 py-2 text-rose-800 border border-rose-300 bg-white disabled:opacity-50"
            onClick={() => update('')}>Remove</button>}
        </div>
      </div>
    );
  };
  const activeVoice = ttsProvider === 'groq' && getStoredTtsApiKey('groq')
    ? 'Groq Orpheus' : getStoredTtsApiKey('gemini') ? 'Gemini AI Studio' : 'Edge Neural';

  const handleSelectProvider = (nextProvider: 'groq' | 'gemini' | 'free') => {
    setSavedNotice(null);
    setTtsProvider(nextProvider);
    setStoredTtsProvider(nextProvider);
    setTestResult(null);
    setTtsTestError(null);
  };

  const handleTestTts = async () => {
    stopSpeaking();
    setIsTesting(true);
    setTestResult(null);
    setTtsTestError(null);

    const testSpeaker = isMale ? 'Marcus (Male)' : 'Victoria (Female)';
    const testText = isMale
      ? 'Marcus (Male): This is a test of the TOEFL speech synthesis engine.'
      : 'Victoria (Female): This is a test of the TOEFL speech synthesis engine.';
    const voiceName = isMale ? 'en-US-GuyNeural' : 'en-US-AriaNeural';
    const startTime = Date.now();

    try {
      const authHdrs = await getAuthHeaders();
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: {
          ...getTtsHeaders(),
          ...authHdrs,
          'Content-Type': 'application/json',
          'x-tts-test': 'true',
        },
        body: JSON.stringify({
          text: testText,
          voiceName,
          gender: isMale ? 'male' : 'female',
          isMale,
          speaker: testSpeaker,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setTtsTestError(data.detail || data.error || "Unknown Error");
        return;
      }

      const audioUrl = data.audioUrl || (data.audioBase64 ? `data:${data.mimeType || 'audio/mpeg'};base64,${data.audioBase64}` : null);
      if (!audioUrl) {
        setTtsTestError('No audio returned from TTS server');
        return;
      }

      const audio = new Audio(audioUrl);
      audio.playbackRate = 0.95;
      await audio.play();

      setTestResult({
        success: true,
        message: `Playing (${Date.now() - startTime}ms) via ${data.modelUsed || 'TTS'}`,
        warning: data.fallbackReason ? `Voice fallback: ${data.fallbackReason}` : undefined,
      });
    } catch (err: any) {
      setTtsTestError(err?.message || 'Error testing voice synthesis.');
      setTestResult(null);
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4 shadow-2xs">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
            <Volume2 className="w-4 h-4 text-teal-700" />
            Voice and Speech (Speaking &amp; Listening TTS)
          </h4>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setIsMale(false)} className={`py-1 px-3 rounded-lg text-xs font-semibold cursor-pointer transition ${!isMale ? 'bg-teal-700 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>Female Voice</button>
          <button type="button" onClick={() => setIsMale(true)} className={`py-1 px-3 rounded-lg text-xs font-semibold cursor-pointer transition ${isMale ? 'bg-teal-700 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>Male Voice</button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg text-xs">
        <button
          type="button"
          onClick={() => handleSelectProvider('groq')}
          className={`flex-1 py-1.5 px-2.5 font-semibold rounded-md transition-colors cursor-pointer ${
            ttsProvider === 'groq'
              ? 'bg-teal-700 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Groq Orpheus (→ Gemini)
        </button>
        <button
          type="button"
          onClick={() => handleSelectProvider('gemini')}
          className={`flex-1 py-1.5 px-2.5 font-semibold rounded-md transition-colors cursor-pointer ${
            ttsProvider === 'gemini'
              ? 'bg-teal-700 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Gemini AI Studio
        </button>
        <button
          type="button"
          onClick={() => handleSelectProvider('free')}
          className={`flex-1 py-1.5 px-2.5 font-semibold rounded-md transition-colors cursor-pointer ${
            ttsProvider !== 'groq' && ttsProvider !== 'gemini'
              ? 'bg-teal-700 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Edge Neural (Free)
        </button>
      </div>

      {ttsProvider === 'groq' || ttsProvider === 'gemini' ? (
        <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg text-xs text-teal-900 space-y-2.5">
          <div className="flex items-center gap-1.5 font-bold">
            <Sparkles className="w-4 h-4" /> First available voice · {activeVoice}
          </div>
          <p>Playback uses dedicated TTS keys only. Edge Neural is the final fallback.</p>
          {ttsProvider === 'groq' && renderKey('groq')}
          {renderKey('gemini')}
          {savedNotice && <div role="status">{savedNotice}</div>}
        </div>
      ) : (
        <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg text-xs text-teal-900 space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-teal-800">
            <CheckCircle2 className="w-4 h-4 text-teal-600" />
            Voice Engine: Microsoft Edge Neural (100% Free &amp; Unlimited)
          </div>
          <p className="text-[11px] text-teal-700 font-normal">
            Uses high-fidelity neural streaming audio via Microsoft Edge. No API key required.
          </p>
        </div>
      )}

      <button
        onClick={handleTestTts}
        disabled={isTesting}
        className="w-full flex items-center justify-center gap-2 bg-slate-900 text-white py-2 rounded-lg text-xs font-semibold hover:bg-slate-800 transition disabled:opacity-50"
      >
        <Play className="w-3.5 h-3.5" />
        {isTesting ? 'Testing...' : 'Test Voice Synthesis'}
      </button>

      {testResult && (
        <div className="p-2 bg-green-50 text-green-700 rounded text-xs space-y-1">
          <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 shrink-0"/>{testResult.message}</div>
          {testResult.warning && <div className="text-[11px] text-amber-700 font-medium">{testResult.warning}</div>}
        </div>
      )}
      {ttsTestError && <div className="p-2 bg-red-50 text-red-700 rounded text-xs flex items-center gap-2"><AlertCircle className="w-4 h-4"/>{ttsTestError}</div>}
    </div>
  );
};

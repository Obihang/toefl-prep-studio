import React, { useState } from 'react';
import { Volume2, CheckCircle2, Play, AlertCircle, Sparkles } from 'lucide-react';
import { stopSpeaking } from '../../../../utils/audioSpeech';
import {
  getApiHeaders,
  getAuthHeaders,
  getStoredTranscriberKey,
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
  const [groqKeyOverride, setGroqKeyOverride] = useState<string>(() => {
    if (typeof localStorage === 'undefined') return '';
    return (localStorage.getItem('tts_api_key_groq') || '').trim();
  });
  const [geminiTtsKeyInput, setGeminiTtsKeyInput] = useState<string>(() => {
    if (typeof localStorage === 'undefined') return '';
    return (localStorage.getItem('tts_api_key_gemini') || '').trim();
  });
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const dedicatedSttGroqKey = getStoredTranscriberKey('groq');
  const dedicatedSttGeminiKey = getStoredTranscriberKey('gemini');
  const activeGroqTtsKey = getStoredTtsApiKey('groq');
  const activeGeminiTtsKey = getStoredTtsApiKey('gemini');

  const handleSelectProvider = (nextProvider: 'groq' | 'gemini' | 'free') => {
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
          ...getApiHeaders(),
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
      audio.playbackRate = 1.0;
      await audio.play();

      setTestResult({
        success: true,
        message: `Playing (${Date.now() - startTime}ms) via ${data.modelUsed || 'TTS'}`,
        warning: data.fallbackReason ? `Fell back to Edge TTS: ${data.fallbackReason}` : undefined,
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

      {ttsProvider === 'groq' ? (
        <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg text-xs text-teal-900 space-y-2.5">
          <div className="flex items-center gap-1.5 font-bold text-teal-800">
            <Sparkles className="w-4 h-4 text-teal-600" />
            Voice Engine: Groq Orpheus → Gemini Fallback → Edge TTS
          </div>
          <p className="text-[11px] text-teal-700 font-normal">
            {activeGroqTtsKey
              ? dedicatedSttGroqKey && !groqKeyOverride
                ? 'Primary: Reusing your dedicated Groq STT key for Speaking & Listening TTS (isolated from question generation).'
                : 'Primary: Using your dedicated Groq TTS key (isolated from question generation).'
              : 'No dedicated Groq STT/TTS key found yet. Add one in Speech-to-Text above or below.'}
          </p>
          <div className="flex gap-2">
            <input
              type="password"
              value={groqKeyOverride}
              onChange={(e) => setGroqKeyOverride(e.target.value)}
              placeholder={dedicatedSttGroqKey ? 'Optional separate Groq TTS key (leave blank to reuse STT key)' : 'gsk_... (Dedicated Groq speech key)'}
              className="flex-1 text-xs font-mono border border-teal-300 rounded-lg px-2.5 py-1.5 bg-white focus:border-teal-600 outline-hidden"
            />
            <button
              type="button"
              onClick={() => {
                setStoredTtsApiKey('groq', groqKeyOverride.trim());
                setSavedNotice(groqKeyOverride.trim() ? 'Dedicated Groq TTS key saved!' : 'Cleared override; reusing Groq STT key.');
                setTimeout(() => setSavedNotice(null), 2500);
              }}
              className="px-3 py-1.5 bg-teal-800 hover:bg-teal-900 text-white rounded-lg text-xs font-semibold transition cursor-pointer shrink-0"
            >
              Save
            </button>
          </div>

          <div className="pt-2 border-t border-teal-200/70 space-y-1.5">
            <label className="text-[11px] font-semibold text-teal-900 block">
              Google AI Studio (Gemini) Fallback Key <span className="font-normal text-teal-700">(isolated from question generation)</span>
            </label>
            <div className="flex gap-2">
              <input
                type="password"
                value={geminiTtsKeyInput}
                onChange={(e) => setGeminiTtsKeyInput(e.target.value)}
                placeholder={dedicatedSttGeminiKey ? 'Optional override (reusing dedicated Gemini STT key)' : 'AIzaSy... (Google AI Studio key for TTS fallback)'}
                className="flex-1 text-xs font-mono border border-teal-300 rounded-lg px-2.5 py-1.5 bg-white focus:border-teal-600 outline-hidden"
              />
              <button
                type="button"
                onClick={() => {
                  setStoredTtsApiKey('gemini', geminiTtsKeyInput.trim());
                  setSavedNotice(geminiTtsKeyInput.trim() ? 'Dedicated Gemini TTS fallback key saved!' : 'Cleared Gemini TTS fallback key.');
                  setTimeout(() => setSavedNotice(null), 2500);
                }}
                className="px-3 py-1.5 bg-teal-800 hover:bg-teal-900 text-white rounded-lg text-xs font-semibold transition cursor-pointer shrink-0"
              >
                Save
              </button>
            </div>
            <p className="text-[10px] text-teal-700">
              {activeGeminiTtsKey
                ? 'Fallback ready: If Groq returns any error, TTS automatically falls back to Google AI Studio Gemini before Edge TTS.'
                : 'Optional: Add a Google AI Studio key so Groq errors fall back to Gemini TTS instead of Edge TTS.'}
            </p>
          </div>
          {savedNotice && <div className="text-[11px] font-semibold text-teal-800">{savedNotice}</div>}
        </div>
      ) : ttsProvider === 'gemini' ? (
        <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg text-xs text-teal-900 space-y-2">
          <div className="flex items-center gap-1.5 font-bold text-teal-800">
            <Sparkles className="w-4 h-4 text-teal-600" />
            Voice Engine: Google AI Studio (Gemini TTS) → Edge Fallback
          </div>
          <p className="text-[11px] text-teal-700 font-normal">
            {activeGeminiTtsKey
              ? dedicatedSttGeminiKey && !geminiTtsKeyInput
                ? 'Active: Reusing your dedicated Gemini STT key (isolated from question generation).'
                : 'Active: Using your dedicated Google AI Studio TTS key (isolated from question generation).'
              : 'Enter a Google AI Studio API key below to use Gemini TTS. Strictly secluded from question generation.'}
          </p>
          <div className="flex gap-2 pt-1">
            <input
              type="password"
              value={geminiTtsKeyInput}
              onChange={(e) => setGeminiTtsKeyInput(e.target.value)}
              placeholder={dedicatedSttGeminiKey ? 'Optional override (reusing dedicated Gemini STT key)' : 'AIzaSy... (Dedicated Google AI Studio TTS key)'}
              className="flex-1 text-xs font-mono border border-teal-300 rounded-lg px-2.5 py-1.5 bg-white focus:border-teal-600 outline-hidden"
            />
            <button
              type="button"
              onClick={() => {
                setStoredTtsApiKey('gemini', geminiTtsKeyInput.trim());
                setSavedNotice(geminiTtsKeyInput.trim() ? 'Dedicated Gemini TTS key saved!' : 'Cleared Gemini TTS key.');
                setTimeout(() => setSavedNotice(null), 2500);
              }}
              className="px-3 py-1.5 bg-teal-800 hover:bg-teal-900 text-white rounded-lg text-xs font-semibold transition cursor-pointer shrink-0"
            >
              Save
            </button>
          </div>
          {savedNotice && <div className="text-[11px] font-semibold text-teal-800">{savedNotice}</div>}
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

import React, { useState } from 'react';
import { localGenerationEnabled, setLocalGeneration, listLocalModels, setLocalConfig, type LocalConfig } from '../../../utils/localReview';
type Props = { config: LocalConfig | null; onChange: (c: LocalConfig | null) => void; disabled: boolean };
export function LocalReviewSettings({ config, onChange, disabled }: Props) {
  const [route, setRoute] = useState(localGenerationEnabled);
  const [key, setKey] = useState('');
  const [models, setModels] = useState<string[]>(config?.availableModels ?? []);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  function change(c: LocalConfig | null) {
    setLocalConfig(c);
    onChange(c);
    if (route) window.dispatchEvent(new Event('generationRouteChanged'));
  }
  async function connect() {
    setLoading(true);
    try {
      const ids = await listLocalModels(key);
      const primary = ids.includes('auto') ? 'auto' : ids[0];

      setModels(ids);
      change({ key: key.trim(), availableModels: ids, models: [primary, primary === 'auto' ? primary : ids[1] || primary, primary === 'auto' ? primary : ids[2] || primary] });
      setKey('');
      setMessage('');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Connection failed.');
    } finally {
      setLoading(false);
    }
  }
  return (
    <details className="border rounded-lg p-3">
      <summary className="cursor-pointer font-semibold">
        FreeLLMAPI · {config ? 'Connected for this tab' : 'Required for audits'}
        {route && ' · Two-model generation enabled'}
      </summary>
      <fieldset className="space-y-2 mt-2" disabled={disabled || loading}>
        <p>
          Start the local bridge on this computer and allow local network access. Your unified key stays in
          page memory until disconnect or reload. Failed reviews retry or defer through FreeLLMAPI only.
          Audits never fall back to your Studio practice keys.
        </p>
        <label className="block rounded border bg-teal-50 p-3">
          <input type="checkbox" checked={route} onChange={e => {
            setLocalGeneration(e.target.checked);
            setRoute(e.target.checked);
          }} /> Use FreeLLMAPI only for generation, prefetch and Seed +5
          <span className="block text-sm mt-1">
            Primary drafts the task. Two distinct models must agree before use, including after corrections.
            The author can also review. Studio formats and validates the draft. Only the local router
            receives your unified key. This takes at least three model calls per task.
          </span>
          {route && !config && <strong>Reconnect to generate. Studio keys stay off for generation.</strong>}
        </label>
        {config ? (
          <>
            <div className="grid gap-2 md:grid-cols-3">
              {['Primary', 'Second opinion', 'Tiebreaker'].map((name, i) => (
                <label key={name} className="min-w-0">
                  {name}
                  <select
                    className="w-full rounded border p-2"
                    value={config.models[i]}
                    onChange={(e) => {
                      const next: LocalConfig['models'] = [...config.models];
                      next[i] = e.target.value;
                      change({ ...config, models: next });
                    }}
                  >
                    {Array.from(new Set([...config.models, ...models])).map((id) => (
                      <option key={id}>{id}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <p>
              Choose different models. If the router sends both requests to the same model, they count as one
              vote.
            </p>
            <button
              className="border rounded p-2"
              type="button"
              onClick={() => {
                change(null);
                setModels([]);
              }}
            >
              Disconnect FreeLLMAPI
            </button>
          </>
        ) : (
          <>
            <input
              aria-label="Unified key"
              type="password"
              className="rounded border p-2 mr-2"
              autoComplete="off"
              placeholder="Unified key"
              value={key}
              onChange={(e) => setKey(e.target.value)}
            />
            <button className="border rounded p-2" type="button" onClick={connect}>
              {loading ? 'Connecting…' : 'Connect FreeLLMAPI'}
            </button>
          </>
        )}
        {message && <p role="alert">{message}</p>}
      </fieldset>
    </details>
  );
}

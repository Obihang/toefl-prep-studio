import React, { useState } from 'react';
import { listLocalModels, setLocalConfig, type LocalConfig } from '../../../utils/localReview';
type Props = { config: LocalConfig | null; onChange: (c: LocalConfig | null) => void; disabled: boolean };
export function LocalReviewSettings({ config, onChange, disabled }: Props) {
  const [key, setKey] = useState('');
  const [models, setModels] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  function change(c: LocalConfig | null) {
    setLocalConfig(c);
    onChange(c);
  }
  async function connect() {
    setLoading(true);
    try {
      const ids = await listLocalModels(key);
      const primary = ids.includes('auto') ? 'auto' : ids[0];
      const others = ids.filter((id) => id !== primary && !/^(auto:|fusion$)/i.test(id));
      setModels(ids);
      change({ key: key.trim(), models: [primary, others[0] || primary, others[1] || primary] });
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
      </summary>
      <fieldset className="space-y-2 mt-2" disabled={disabled || loading}>
        <p>
          Start the local bridge on this computer and allow local network access. Your unified key stays in
          page memory until disconnect or reload. Failed reviews retry or defer through FreeLLMAPI only.
          Audits never fall back to your Studio practice keys.
        </p>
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

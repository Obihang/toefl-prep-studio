import { instruction } from './reviewPrompt';

export type LocalConfig = { key: string; availableModels?: string[]; models: [string, string, string] };

// Kept in this page's memory only. Neither the key nor the routing configuration
// belongs in the question bank, backup, browser storage or app provider pool.
let active: LocalConfig | null = null;
// Persist only the routing choice across reloads. Never silently switch to paid keys.
const flag = 'toefl_local_generation';
export function localGenerationEnabled() {
  return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(flag) === 'on';
}
export function setLocalGeneration(enabled: boolean) {
  sessionStorage.setItem(flag, enabled ? 'on' : 'off');
  window.dispatchEvent(new Event('generationRouteChanged'));
}
export function loadLocalConfig() {
  return active;
}
export function setLocalConfig(config: LocalConfig | null) {
  active = config;
}

function failure(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

async function localRequest(key: string, body?: string) {
  const signal = AbortSignal.timeout(body ? 65000 : 12000);
  const path = body ? '/chat/completions' : '/models';
  try {
    const response = await fetch('http://127.0.0.1:3011/v1' + path, {
      method: body ? 'POST' : 'GET',
      signal,
      body,
      headers: {
        ...(key.trim() ? { Authorization: 'Bearer ' + key.trim() } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
    });
    return {
      status: response.status,
      ok: response.ok,
      via: response.headers.get('X-Routed-Via')?.trim(),
      text: response.ok ? await response.text() : '',
    };
  } catch {
    if (signal.aborted) throw failure(408, 'FreeLLMAPI timed out.');
    throw failure(
      0,
      'Cannot reach FreeLLMAPI. Check the bridge on port 3011 and browser local network permissions.',
    );
  }
}

async function request(key: string, body?: string) {
  const { status, ok, via, text } = await localRequest(key, body);
  if (!ok) {
    const hint = [401, 403].includes(status)
      ? ' Check your unified key.'
      : status === 429
        ? ' Wait before retrying.'
        : '';
    throw failure(status, 'FreeLLMAPI returned HTTP ' + status + '.' + hint);
  }
  try {
    return { json: JSON.parse(text), via };
  } catch {
    throw new SyntaxError('FreeLLMAPI returned an invalid response.');
  }
}

export async function listLocalModels(key: string): Promise<string[]> {
  const { json } = await request(key);
  const models = new Set<string>();
  if (Array.isArray(json?.data)) {
    for (const row of json.data) {
      const id = typeof row?.id === 'string' ? row.id.trim() : '';
      if (!id || row.available === false || /^(fusion$|auto:)/i.test(id)) continue;
      if (row.execution_status !== undefined && row.execution_status !== 'ready') continue;
      // Unified models share the router's owner with compatibility aliases. Only models report readiness.
      if (row.owned_by === 'freellmapi' && id !== 'auto' && row.execution_status !== 'ready') continue;
      models.add(id);
    }
  }
  if (!models.size) throw new Error('FreeLLMAPI returned no available models.');
  return [...models];
}

export async function askLocal(
  config: LocalConfig,
  slot: number,
  input: any,
): Promise<{ data: any; model: string }> {
  const model = config.models[slot];
  if (!Number.isInteger(slot) || slot < 0 || slot > 2 || !model?.trim())
    throw failure(400, 'Select a FreeLLMAPI model for this slot.');
  const prompt = JSON.stringify(input);
  if (!['choices', 'proofread', 'sentences', 'prompt'].includes(input?.mode) || prompt.length > 50000)
    throw failure(400, 'Invalid question review input.');
  return completion(config, model, instruction, prompt, 0);
}

export async function draftLocal(config: LocalConfig, prompt: string, temperature: number) {
  const draft = (model: string) =>
    completion(config, model, 'Create one original practice task. Return JSON only.', prompt, temperature);
  const primary = config.models[0];
  try {
    return await draft(primary);
  } catch (error: any) {
    // One retry through the same bridge. Never retry quota or credential errors.
    const transient = [408, 502, 503, 504].includes(error?.status) || error instanceof SyntaxError;
    if (!transient || config !== active || !localGenerationEnabled()) throw error;
    const alternatives = config.availableModels?.filter(id => id !== 'auto' && id !== primary) ?? [];
    return draft(alternatives.find(id => id.endsWith('gpt-oss-20b')) ?? alternatives[0] ?? 'auto');
  }
}

async function completion(config: LocalConfig, model: string, system: string, prompt: string, temperature: number) {
  const { json, via } = await request(
    config.key,
    JSON.stringify({
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: prompt },
      ],
      temperature,
      stream: false,
    }),
  );
  try {
    const text = json.choices[0].message.content.trim().replace(/^<think>[\s\S]*?<\/think>\s*/i, '');
    const data = JSON.parse(text.replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/gi, ''));
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new SyntaxError();
    const reported = typeof json.model === 'string' ? json.model.trim() : '';
    return { data, model: via || reported || '' };
  } catch {
    throw new SyntaxError('FreeLLMAPI returned an incomplete or invalid response.');
  }
}

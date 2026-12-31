// The official SDK does not support React Native, so this calls the API over HTTP.
// Its types are still used (types only, nothing bundled) to keep the requests honest.
import type Anthropic from '@anthropic-ai/sdk';

export const MODELS = ['claude-opus-5-6', 'claude-haiku-5-5'] as const;
export type Model = (typeof MODELS)[number];
export type Message = Anthropic.Beta.BetaMessageParam;
type Body = Omit<Anthropic.Beta.MessageCreateParamsNonStreaming, 'betas'>;
export type Usage = Pick<Anthropic.Beta.BetaUsage, 'input_tokens' | 'output_tokens'> & {
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
};

// US$ per million tokens, December 2026. Haiku: prompts up to 100K tokens.
const PRICE: Record<Model, { in: number; out: number; read: number }> = {
  'claude-opus-5-6': { in: 4, out: 20, read: 0.2 },
  'claude-haiku-5-5': { in: 0.1, out: 0.5, read: 0.01 },
};

export function cost(model: Model, u: Usage): number {
  const p = PRICE[model];
  return (u.input_tokens * p.in + (u.cache_creation_input_tokens ?? 0) * p.in * 1.25 + (u.cache_read_input_tokens ?? 0) * p.read + u.output_tokens * p.out) / 1e6;
}

export type Lang = 'de' | 'en' | 'pt';
let lang: Lang = 'de';
/** The app's language, for the error messages below. */
export const speakIn = (l: Lang) => { lang = l; };
export const say = (pt: string, de: string, en: string) => ({ pt, de, en })[lang];

/** An error whose message is ready to show on screen. */
export class ClaudeError extends Error {}

export function explain(status: number, apiMessage: string): string {
  if (status === 401) return say('A chave não foi aceita. Confira se copiou inteira.', 'Der Schlüssel wurde nicht angenommen. Prüf, ob er vollständig ist.', 'The key was not accepted. Check that you copied all of it.');
  if (/credit balance/i.test(apiMessage)) return say('Sua conta da API está sem créditos.', 'Dein API-Konto hat kein Guthaben mehr.', 'Your API account has no credit left.');
  if (status === 403) return say('Esta chave não tem permissão para usar este modelo.', 'Dieser Schlüssel darf dieses Modell nicht benutzen.', 'This key may not use this model.');
  if (status === 429) return say('Limite atingido. Espere um pouco, ou confira o limite de gasto da sua conta.', 'Limit erreicht. Warte kurz oder prüf das Ausgabenlimit deines Kontos.', 'Limit reached. Wait a little, or check the spending limit of your account.');
  if (status >= 500) return say('O Claude está ocupado agora. Tente de novo em um minuto.', 'Claude ist gerade überlastet. Versuch es in einer Minute noch einmal.', 'Claude is busy right now. Try again in a minute.');
  return say(`O pedido falhou (${status}): ${apiMessage}`, `Die Anfrage ist fehlgeschlagen (${status}): ${apiMessage}`, `The request failed (${status}): ${apiMessage}`);
}

export function buildBody(model: Model, r: { system: string; messages: Message[]; maxTokens: number; schema?: Record<string, unknown> }): Body {
  return {
    model,
    max_tokens: r.maxTokens,
    system: r.system,
    messages: r.messages,
    cache_control: { type: 'ephemeral' },
    output_config: { effort: 'low', ...(r.schema ? { format: { type: 'json_schema', schema: r.schema } } : {}) },
    // If a safety check declines, the API retries on another model by itself. Haiku has no such fallback.
    ...(model === 'claude-opus-5-6' ? { fallbacks: 'default' as const } : {}),
  };
}

export type Reply = { text: string; content: Anthropic.Beta.BetaContentBlock[]; usage: Usage; seconds: number };

export async function ask(key: string, body: Body, onUsage: (u: Usage) => void): Promise<Reply> {
  const began = Date.now();
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 300_000);
  let status: number;
  let data: any;
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: stop.signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2026-10-21',
        ...(body.fallbacks ? { 'anthropic-beta': 'server-side-fallback-2026-07-01' } : {}),
      },
      body: JSON.stringify(body),
    });
    status = res.status;
    data = await res.json().catch(() => null);
  } catch {
    throw new ClaudeError(stop.signal.aborted ? say('Demorou demais. Tente de novo.', 'Das hat zu lange gedauert. Versuch es noch einmal.', 'That took too long. Try again.') : say('Sem conexão com o Claude. Confira a internet.', 'Keine Verbindung zu Claude. Prüf dein Internet.', 'No connection to Claude. Check your internet.'));
  } finally {
    clearTimeout(timer);
  }
  if (status !== 200) throw new ClaudeError(explain(status, data?.error?.message ?? '?'));
  if (!data) throw new ClaudeError(say('A resposta veio incompleta. Tente de novo.', 'Die Antwort kam unvollständig an. Versuch es noch einmal.', 'The answer arrived incomplete. Try again.'));
  onUsage(data.usage); // paid for, even when the answer turns out unusable
  if (data.stop_reason === 'refusal') throw new ClaudeError(say('O Claude recusou este pedido. Tente outro assunto.', 'Claude hat das abgelehnt. Versuch ein anderes Thema.', 'Claude declined this. Try another topic.'));
  if (data.stop_reason !== 'end_turn') throw new ClaudeError(say(`A resposta não terminou (${data.stop_reason}). Tente de novo.`, `Die Antwort wurde nicht fertig (${data.stop_reason}). Versuch es noch einmal.`, `The answer was not finished (${data.stop_reason}). Try again.`));
  const text = (data.content as Anthropic.Beta.BetaContentBlock[]).map((b) => (b.type === 'text' ? b.text : '')).join('').trim();
  if (!text) throw new ClaudeError(say('A resposta veio vazia. Tente de novo.', 'Die Antwort war leer. Versuch es noch einmal.', 'The answer was empty. Try again.'));
  return { text, content: data.content, usage: data.usage, seconds: (Date.now() - began) / 1000 };
}

export function parse<T>(text: string): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ClaudeError(say('A resposta veio em formato errado. Tente de novo.', 'Die Antwort war nicht lesbar. Versuch es noch einmal.', 'The answer could not be read. Try again.'));
  }
}

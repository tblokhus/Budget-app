// Cloudflare Pages Function: krypteret backup til "Mit budget".
// Serveren ser kun krypterede data. Nøglen findes kun på brugerens telefon.
// Kræver en KV-binding med navnet BUDGET_KV (se VEJLEDNING.md).

const MAX_BYTES = 5 * 1024 * 1024; // rigeligt til mange års køb
const HEX64 = /^[0-9a-f]{64}$/;

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

async function sha256(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function onRequestGet({ params, env, request }) {
  if (!env.BUDGET_KV) return json({ error: 'KV-binding BUDGET_KV mangler' }, 500);
  const id = String(params.id || '');
  if (!HEX64.test(id)) return json({ error: 'ugyldigt id' }, 400);
  const { value: blob, metadata } = await env.BUDGET_KV.getWithMetadata('b:' + id);
  if (!blob) return json({ error: 'ikke fundet' }, 404);
  const ver = metadata && metadata.t ? String(metadata.t) : '';
  // Har telefonen allerede den nyeste udgave, sendes der kun et lille svar i stedet for hele budgettet.
  if (ver && request.headers.get('x-have') === ver)
    return new Response('{"same":1}', { headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-same': '1', 'x-ver': ver } });
  return new Response(blob, {
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...(ver ? { 'x-ver': ver } : {}) },
  });
}

export async function onRequestPut({ params, env, request }) {
  if (!env.BUDGET_KV) return json({ error: 'KV-binding BUDGET_KV mangler' }, 500);
  const id = String(params.id || '');
  if (!HEX64.test(id)) return json({ error: 'ugyldigt id' }, 400);

  const token = request.headers.get('x-write-token') || '';
  if (!HEX64.test(token)) return json({ error: 'mangler nøgle' }, 401);
  const tokenHash = await sha256(token);
  const existing = await env.BUDGET_KV.get('t:' + id);
  if (existing && existing !== tokenHash) return json({ error: 'forkert nøgle' }, 403);

  const body = await request.text();
  if (body.length > MAX_BYTES) return json({ error: 'for stor' }, 413);
  try {
    const o = JSON.parse(body);
    if (!o.iv || !o.ct) throw new Error();
  } catch {
    return json({ error: 'ugyldige data' }, 400);
  }

  // Eksempel-husstande (demo) slettes automatisk, når de ikke har været brugt i 7 dage.
  // Hver gang appen synkroniserer, starter de 7 dage forfra.
  const opt = request.headers.get('x-demo') === '1' ? { expirationTtl: 7 * 24 * 3600 } : undefined;
  const t = Date.now();
  await env.BUDGET_KV.put('b:' + id, body, { ...(opt || {}), metadata: { t } });
  if (!existing || opt) await env.BUDGET_KV.put('t:' + id, tokenHash, opt);
  return json({ ok: true, t });
}

export async function onRequestDelete({ params, env, request }) {
  if (!env.BUDGET_KV) return json({ error: 'KV-binding BUDGET_KV mangler' }, 500);
  const id = String(params.id || '');
  if (!HEX64.test(id)) return json({ error: 'ugyldigt id' }, 400);
  const token = request.headers.get('x-write-token') || '';
  if (!HEX64.test(token)) return json({ error: 'mangler nøgle' }, 401);
  const existing = await env.BUDGET_KV.get('t:' + id);
  if (!existing) return json({ ok: true });
  if (existing !== (await sha256(token))) return json({ error: 'forkert nøgle' }, 403);
  await env.BUDGET_KV.delete('b:' + id);
  await env.BUDGET_KV.delete('t:' + id);
  return json({ ok: true });
}

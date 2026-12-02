// Audiência: o site avisa cada página aberta. Aqui somamos cidade/estado (da Cloudflare, sem IP)
// e o tipo de aparelho, e gravamos no banco. Robôs de busca e prévias de link são ignorados.
import { SUPA, CHAVE } from '../_lib.js';

const ROBO = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python|axios|node-fetch/i;
const ORIGENS = ['google', 'bing', 'instagram', 'facebook', 'whatsapp', 'telegram', 'twitter', 'youtube', 'tiktok', 'outros sites', 'direto', 'interno'];

export async function onRequestPost({ request }) {
  const ua = request.headers.get('user-agent') || '';
  if (ROBO.test(ua)) return new Response(null, { status: 204 });
  let d;
  try { d = await request.json(); } catch (_) { return new Response(null, { status: 400 }); }
  if (!d || typeof d !== 'object') return new Response(null, { status: 400 });

  const cf = request.cf || {};
  const dispositivo = /iPad|Tablet/i.test(ua) ? 'tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'celular' : 'computador';
  const origem = ORIGENS.includes(d.origem) ? d.origem : 'outros sites';
  const corpo = {
    v: String(d.v || ''), s: String(d.s || ''), tipo: String(d.tipo || ''),
    slug: d.slug ? String(d.slug).slice(0, 200) : null,
    novo: !!d.novo, origem, dispositivo,
    cidade: cf.city || null, estado: cf.region || null, pais: cf.country || null,
  };
  const r = await fetch(SUPA + 'rpc/registrar_acesso', {
    method: 'POST', headers: { apikey: CHAVE, 'content-type': 'application/json' }, body: JSON.stringify({ p: corpo }),
  }).catch(() => null);
  return new Response(null, { status: r && r.ok ? 204 : 202, headers: { 'cache-control': 'no-store' } });
}

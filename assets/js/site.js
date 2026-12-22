/* Origem 68 — partes comuns a todas as páginas públicas:
   links e contatos (editáveis no painel), clima, busca e boletim. */
(function () {
  const { api, util } = window.O68;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // Blocos editáveis: carregados uma vez e compartilhados com capa.js
  const blocos = window.O68.blocos = api.blocos().catch(e => { console.error(e); return {}; });

  /* ---------- Marca (painel → Capa e site → Marca) ----------
     Aplicada na hora com a última versão guardada no aparelho e atualizada quando o banco responde. */
  const hex = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '';
  const mistura = (a, b) => '#' + [1, 3, 5].map(i => Math.round((parseInt(a.substr(i, 2), 16) + parseInt(b.substr(i, 2), 16)) / 2).toString(16).padStart(2, '0')).join('');
  function aplicarMarca(m) {
    if (!m) return;
    const st = document.documentElement.style;
    const c1 = hex(m.cor1), c2 = hex(m.cor2);
    if (c1) st.setProperty('--orange', c1);
    if (c2) st.setProperty('--amber', c2);
    if (c1 || c2) st.setProperty('--tangerine', mistura(c1 || '#FF5D0A', c2 || '#FBB931'));
    const n1 = (m.nome1 || '').trim(), n2 = (m.nome2 || '').trim();
    $$('.logo').forEach(logo => {
      const mark = $('.logo__mark', logo); if (!mark) return;
      const url = util.linkSeguro(m.logo_url);
      let img = $('.logo__img', logo);
      if (url) {
        if (!img) { img = document.createElement('img'); img.className = 'logo__img'; logo.insertBefore(img, mark); }
        img.src = url; img.alt = (n1 + ' ' + n2).trim() || 'Logo'; mark.hidden = true;
      } else {
        if (img) img.remove(); mark.hidden = false;
        if (n1 && mark.firstChild && mark.firstChild.nodeType === 3) mark.firstChild.nodeValue = n1;
        const n68 = $('.logo__68', mark);
        if (n2 && n68 && n68.firstChild && n68.firstChild.nodeType === 3) n68.firstChild.nodeValue = n2;
      }
      const tag = $('.logo__tag', logo); if (tag && m.tagline) tag.textContent = m.tagline;
    });
    const p1 = n1 || 'Origem', p2 = n2 || '68', nome = p1 + ' ' + p2; // campo vazio no painel = o nome padrão, igual ao logo
    if (n1 || n2) {
      $$('.footer__word').forEach(w => { w.textContent = (p1 + p2).toUpperCase(); });
      if (!document.title.toLowerCase().includes(nome.toLowerCase())) document.title = document.title.replace(/Origem 68/g, nome);
    }
    const fav = util.linkSeguro(m.favicon_url);
    if (fav) { const l = $('link[rel="icon"]'); if (l) { l.href = fav; l.removeAttribute('type'); } }
  }
  try { aplicarMarca(JSON.parse(localStorage.getItem('o68-marca'))); } catch (_) {}
  blocos.then(b => {
    aplicarMarca(b.marca);
    try { if (b.marca) localStorage.setItem('o68-marca', JSON.stringify(b.marca)); else localStorage.removeItem('o68-marca'); } catch (_) {}
  });

  /* ---------- Clima e ar em Rio Branco (Open-Meteo, grátis, sem chave) ---------- */
  const CODIGOS = { 0: 'Céu limpo', 1: 'Poucas nuvens', 2: 'Sol entre nuvens', 3: 'Nublado', 45: 'Neblina', 48: 'Neblina', 51: 'Garoa fraca', 53: 'Garoa', 55: 'Garoa forte', 61: 'Chuva fraca', 63: 'Chuva', 65: 'Chuva forte', 80: 'Pancadas de chuva', 81: 'Pancadas de chuva', 82: 'Temporal', 95: 'Trovoadas', 96: 'Trovoadas com granizo', 99: 'Trovoadas com granizo' };
  const LAT = -9.97, LON = -67.81;
  function buscarClima() {
    const CK = 'o68-clima';
    try { const c = JSON.parse(sessionStorage.getItem(CK)); if (c && Date.now() - c.t < 30 * 60e3) return Promise.resolve(c.d); } catch (_) {}
    const tempo = fetch(`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max&timezone=America%2FRio_Branco&forecast_days=1`).then(r => r.json());
    const ar = fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${LAT}&longitude=${LON}&current=pm2_5&timezone=America%2FRio_Branco`).then(r => r.json()).catch(() => null);
    return Promise.all([tempo, ar]).then(([t, a]) => {
      const d = {
        agora: Math.round(t.current.temperature_2m),
        max: Math.round(t.daily.temperature_2m_max[0]), min: Math.round(t.daily.temperature_2m_min[0]),
        ceu: CODIGOS[t.daily.weather_code[0]] || '', chuva: t.daily.precipitation_probability_max[0],
        pm25: a && a.current ? Math.round(a.current.pm2_5) : null
      };
      try { sessionStorage.setItem(CK, JSON.stringify({ t: Date.now(), d })); } catch (_) {}
      return d;
    });
  }
  // Classificação do ar pelo MP2,5 (faixas da Resolução Conama 491/2018)
  window.O68.qualidadeAr = pm => pm == null ? null : pm <= 25 ? 'Boa' : pm <= 50 ? 'Moderada' : pm <= 75 ? 'Ruim' : pm <= 125 ? 'Muito ruim' : 'Péssima';
  const clima = window.O68.clima = buscarClima().catch(() => null);

  clima.then(d => {
    const el = $('[data-clima-topo]');
    if (!el || !d) return;
    $('b', el).textContent = d.agora + '°'; el.hidden = false;
  });

  /* ---------- Links e contatos ---------- */
  blocos.then(b => {
    const s = b.site || {};
    const wa = n => { const d = String(n || '').replace(/\D/g, ''); return d ? 'https://wa.me/' + (d.length <= 11 ? '55' + d : d) : ''; };
    const links = {
      instagram: util.linkSeguro(s.instagram), youtube: util.linkSeguro(s.youtube), x: util.linkSeguro(s.x),
      whatsapp: util.linkSeguro(s.whatsapp_canal) || wa(s.whatsapp_redacao),
      whatsapp_canal: util.linkSeguro(s.whatsapp_canal),
      whatsapp_redacao: wa(s.whatsapp_redacao),
      pauta: wa(s.whatsapp_redacao) || (s.email_redacao ? 'mailto:' + s.email_redacao : '')
    };
    $$('[data-link]').forEach(a => {
      const url = links[a.dataset.link];
      if (url) { a.href = url; a.hidden = false; if (/^https?:/.test(url)) { a.target = '_blank'; a.rel = 'noopener'; } }
      else if (a.classList.contains('icon-btn')) a.hidden = true;
    });
    // Páginas institucionais: links só aparecem se a página existir
    $$('[data-pagina]').forEach(a => {
      const existe = !!b['pagina:' + a.dataset.pagina];
      const temLink = a.dataset.link && links[a.dataset.link];
      const li = a.closest('li');
      (li || a).hidden = !existe && !temLink;
    });
    /* ---------- Anúncios (painel → Anúncios) ---------- */
    const ads = b.anuncios || {};
    $$('[data-ad]').forEach(box => {
      const a = ads[box.dataset.ad]; if (!a || !a.modo || a.modo === 'padrao') return;
      if (a.modo === 'oculto') { box.hidden = true; return; }
      const slot = $('.ad__slot', box); if (!slot) return;
      if (a.modo === 'imagem' && util.linkSeguro(a.img)) {
        const link = util.linkSeguro(a.link);
        const el = document.createElement(link ? 'a' : 'div');
        el.className = slot.className + ' ad__slot--img';
        if (link) { el.href = link; el.target = '_blank'; el.rel = 'sponsored noopener'; }
        const m = util.linkSeguro(a.img_m);
        el.innerHTML = `<picture>${m ? `<source media="(max-width: 720px)" srcset="${util.esc(m)}">` : ''}<img src="${util.esc(a.img)}" alt="${util.esc(a.alt || 'Publicidade')}" loading="lazy"></picture>`;
        slot.replaceWith(el);
      } else if (a.modo === 'codigo' && a.codigo) {
        // código de rede de anúncios (ex.: AdSense): os <script> precisam ser recriados para rodar
        const el = document.createElement('div'); el.className = slot.className + ' ad__slot--cod';
        slot.replaceWith(el);
        try { el.appendChild(document.createRange().createContextualFragment(a.codigo)); } catch (e) { console.error('anúncio', e); }
      }
    });
    // faixas de anúncio sem nenhum anúncio visível somem
    $$('.ad-band').forEach(band => { const v = $$('[data-ad]', band); if (v.length && v.every(x => x.hidden)) band.hidden = true; });

    // colunas do rodapé sem nenhum link visível somem
    $$('.footer__grid ul').forEach(ul => { ul.parentElement.hidden = ![...ul.children].some(li => !li.hidden); });
    const aviso = $('[data-site-aviso]');
    if (aviso) aviso.textContent = s.aviso_rodape || '';
    const sobre = $('[data-site-sobre]');
    if (sobre && s.sobre) sobre.textContent = s.sobre;
  });

  /* ---------- Estatísticas: visita da página e visitante único do dia ---------- */
  const pg = location.pathname.replace(/\.html$/, '').split('/').pop() || 'index';
  const tipo = { '': 'capa', index: 'capa', artigo: 'materia', lista: 'lista', ofertas: 'ofertas', pagina: 'pagina' }[pg];
  if (tipo) {
    api.registrarVisita(tipo);
    try {
      const hoje = new Date().toLocaleDateString('sv', { timeZone: 'America/Rio_Branco' });
      if (localStorage.getItem('o68-visitante') !== hoje) { localStorage.setItem('o68-visitante', hoje); api.registrarVisita('visitante'); }
    } catch (_) {}
    audiencia(tipo);
  }

  /* ---------- Audiência: quem está no site agora e de onde veio (código aleatório, sem dado pessoal) ---------- */
  function audiencia(tipo) {
    const id = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
    const guarda = (st, k, v) => { try { v === undefined ? null : st.setItem(k, v); return st.getItem(k); } catch (_) { return null; } };
    let novo = false, v = guarda(localStorage, 'o68-vid');
    if (!v) { v = id(); novo = true; guarda(localStorage, 'o68-vid', v); }
    // a visita (sessão) termina depois de 30 minutos sem abrir página nem dar sinal
    let s = null, agora = Date.now();
    try { const x = JSON.parse(sessionStorage.getItem('o68-sessao') || 'null'); if (x && agora - x.t < 30 * 60e3) s = x; } catch (_) {}
    const nova = !s;
    if (nova) s = { id: id(), o: origemDaVisita() };
    s.t = agora; guarda(sessionStorage, 'o68-sessao', JSON.stringify(s));
    const slug = tipo === 'materia' ? new URLSearchParams(location.search).get('n') : null;
    api.registrarAcesso({ v, s: s.id, tipo, slug, origem: s.o, novo: novo && nova });
    const sinal = () => {
      if (document.visibilityState !== 'visible') return;
      api.presenca(s.id, tipo, slug);
      s.t = Date.now(); guarda(sessionStorage, 'o68-sessao', JSON.stringify(s));
    };
    setInterval(sinal, 30e3);
    document.addEventListener('visibilitychange', sinal);
  }
  function origemDaVisita() {
    const utm = (new URLSearchParams(location.search).get('utm_source') || '').toLowerCase();
    let host = ''; try { host = new URL(document.referrer).hostname.replace(/^www\./, ''); } catch (_) {}
    const t = utm || host;
    if (!t) return 'direto';
    if (!utm && host === location.hostname) return 'direto';
    const regras = [['google', /google\./], ['bing', /bing\.|msn\./], ['instagram', /instagram|^ig$/], ['facebook', /facebook|^fb|fb\.com/], ['whatsapp', /whatsapp|wa\.me/],
      ['telegram', /telegram|t\.me/], ['twitter', /twitter|^x\.com|t\.co$/], ['youtube', /youtube|youtu\.be/], ['tiktok', /tiktok/]];
    const r = regras.find(([, re]) => re.test(t));
    return r ? r[0] : 'outros sites';
  }

  /* ---------- Busca ---------- */
  const fb = $('[data-search-form]');
  if (fb) fb.addEventListener('submit', e => {
    e.preventDefault();
    const q = $('input', fb).value.trim();
    if (q) location.href = 'lista.html?q=' + encodeURIComponent(q);
  });

  /* ---------- Boletim por e-mail ---------- */
  const form = $('[data-subscribe]');
  if (form) form.addEventListener('submit', async e => {
    e.preventDefault();
    const okEl = $('[data-subscribe-ok]'), btn = $('button', form);
    btn.disabled = true; okEl.textContent = 'Enviando…';
    try {
      await api.inscrever($('input[type=email]', form).value);
      okEl.textContent = 'Pronto! Seu e-mail foi cadastrado.'; form.reset();
    } catch (err) { okEl.textContent = err.message; }
    finally { btn.disabled = false; }
  });
})();

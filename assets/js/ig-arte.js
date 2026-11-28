/* Origem 68 — desenho dos cards do Instagram (usado pelo painel e pela página /card que o robô fotografa) */
(function () {
  const W = 1080;
  const FORMATOS = {
    feed:    { h: 1440, nome: 'Feed' },
    stories: { h: 1920, nome: 'Stories' },
    reels:   { h: 1920, nome: 'Reels' },
  };
  const TEMAS = {
    escuro: { bg: '#0D0806', txt: '#FFF6EA', sub: 'rgba(255,246,234,.80)', dim: 'rgba(255,246,234,.58)' },
    claro:  { bg: '#FAF5EE', txt: '#17100C', sub: '#4A3B31', dim: '#8A776A' },
  };
  const DUR = 8; // segundos do vídeo do Reels


  /* ---------- fontes e imagens ---------- */
  let fontesProntas = null;
  const fontes = () => fontesProntas || (fontesProntas = Promise.all([
    document.fonts.load('800 80px Outfit'), document.fonts.load('700 30px Onest'),
    document.fonts.load('500 30px Onest'), document.fonts.load('600 30px Onest'),
  ]).catch(() => {}));

  function carregarImg(url, viaProxy) {
    return new Promise((ok, erro) => {
      if (!url) return ok(null);
      const im = new Image();
      const local = /^(data|blob):/.test(url);
      const doSupabase = /\.supabase\.co\//.test(url);
      if (!local) im.crossOrigin = 'anonymous';
      im.onload = () => ok(im);
      im.onerror = () => (!local && !viaProxy) ? carregarImg(proxy(url), true).then(ok, erro) : erro(new Error('Não consegui carregar a foto.'));
      im.src = local || (doSupabase && !viaProxy) || viaProxy ? url : proxy(url);
    });
  }
  const proxy = url => /wsrv\.nl/.test(url) ? url : `https://wsrv.nl/?url=${encodeURIComponent(url)}&w=1800&output=jpg&q=88`;

  /* ---------- desenho ---------- */
  function linhas(ctx, texto, max) {
    const out = []; let l = '';
    for (const p of String(texto || '').trim().split(/\s+/).filter(Boolean)) {
      const t = l ? l + ' ' + p : p;
      if (ctx.measureText(t).width > max && l) { out.push(l); l = p; } else l = t;
    }
    if (l) out.push(l);
    return out;
  }
  function cortar(ctx, ls, n, max) {
    if (ls.length <= n) return ls;
    const r = ls.slice(0, n); let u = r[n - 1] + '…';
    while (ctx.measureText(u).width > max && u.length > 2) u = u.replace(/\s*\S*…$/, '…');
    r[n - 1] = u; return r;
  }
  const fTit = s => `800 ${s}px Outfit, Onest, Arial, sans-serif`;
  const fTxt = (p, s) => `${p} ${s}px Onest, Arial, sans-serif`;
  const esp = (ctx, px) => { if ('letterSpacing' in ctx) ctx.letterSpacing = px + 'px'; };

  function logo(ctx, x, y, s, cor) {
    const base = y + s * 0.8;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.font = fTit(s); esp(ctx, -s * 0.033); ctx.fillStyle = cor;
    ctx.fillText('ORIGEM', x, base);
    const w1 = ctx.measureText('ORIGEM').width;
    const s2 = s * 1.13; ctx.font = fTit(s2); esp(ctx, -s2 * 0.058);
    const x2 = x + w1 + s * 0.03, w2 = ctx.measureText('68').width;
    const g = ctx.createLinearGradient(x2, base - s2, x2 + w2, base);
    g.addColorStop(0, '#FF5D0A'); g.addColorStop(1, '#F88F22');
    ctx.fillStyle = g; ctx.fillText('68', x2, base);
    // traço do logo (o mesmo do logo.svg, convertido)
    const kx = w2 / 160, ky = s / 92;
    const P = (px, py) => [x2 + (px - 352) * kx, base + (py - 86) * ky];
    const gs = ctx.createLinearGradient(x2, 0, x2 + w2, 0);
    gs.addColorStop(0, '#FBB931'); gs.addColorStop(1, '#FFE3B3');
    ctx.beginPath(); ctx.moveTo(...P(352, 92));
    ctx.bezierCurveTo(...P(390, 104), ...P(420, 70), ...P(452, 58));
    ctx.bezierCurveTo(...P(484, 46), ...P(500, 50), ...P(512, 40));
    ctx.bezierCurveTo(...P(498, 64), ...P(470, 72), ...P(446, 82));
    ctx.bezierCurveTo(...P(422, 92), ...P(386, 112), ...P(352, 92));
    ctx.closePath(); ctx.fillStyle = gs; ctx.fill();
    esp(ctx, 0);
    return x2 + w2 - x;
  }

  function pilula(ctx, x, y, texto, s, alinhar) {
    ctx.font = fTxt(700, s); esp(ctx, s * 0.18);
    const t = String(texto || '').toUpperCase();
    const padX = s * 1.1, h = s * 2.15, w = ctx.measureText(t).width + padX * 2 - s * 0.18;
    const x0 = alinhar === 'dir' ? x - w : x;
    const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
    g.addColorStop(0, '#FF5D0A'); g.addColorStop(1, '#FBB931');
    ctx.beginPath(); ctx.roundRect(x0, y, w, h, h / 2); ctx.fillStyle = g; ctx.fill();
    ctx.fillStyle = '#17100C'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText(t, x0 + padX, y + h / 2 + s * 0.06);
    esp(ctx, 0); ctx.textBaseline = 'alphabetic';
    return { w, h };
  }

  function capa(ctx, img, x, y, w, h, fx, fy, zoom) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    if (img) {
      const k = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
      const dw = img.naturalWidth * k, dh = img.naturalHeight * k;
      ctx.drawImage(img, x + (w - dw) * fx, y + (h - dh) * fy, dw, dh);
    } else {
      ctx.fillStyle = '#1a0f09'; ctx.fillRect(x, y, w, h);
      const g = ctx.createRadialGradient(x + w * 0.68, y + h * 0.32, 10, x + w * 0.68, y + h * 0.32, Math.max(w, h) * 0.7);
      g.addColorStop(0, 'rgba(120,75,20,.85)'); g.addColorStop(1, 'rgba(13,8,6,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
      const g2 = ctx.createRadialGradient(x + w * 0.15, y + h * 0.75, 10, x + w * 0.15, y + h * 0.75, w * 0.7);
      g2.addColorStop(0, 'rgba(140,50,10,.55)'); g2.addColorStop(1, 'rgba(13,8,6,0)');
      ctx.fillStyle = g2; ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
  }

  // quanto do texto cabe: diminui o título até caber na altura disponível
  function ajustar(ctx, o, maxW, maxH, ini, min, maxLinhas, comTag) {
    for (let s = ini; s >= min; s -= 2) {
      ctx.font = fTit(s); esp(ctx, -s * 0.025);
      const tl = linhas(ctx, o.titulo, maxW);
      if (tl.length > maxLinhas && s > min) continue;
      const fs = Math.max(28, Math.min(40, Math.round(s * 0.44)));
      ctx.font = fTxt(500, fs); esp(ctx, 0);
      let fl = o.fina ? cortar(ctx, linhas(ctx, o.fina, maxW), 3, maxW) : [];
      const tagH = comTag ? Math.round(fs * 0.8) * 2.15 + 30 : 0;
      const alt = () => tagH + Math.min(tl.length, maxLinhas) * s * 1.06 + (fl.length ? 26 + fl.length * fs * 1.36 : 0);
      while (fl.length && alt() > maxH) fl = fl.slice(0, -1);
      if (alt() <= maxH || s <= min) {
        ctx.font = fTit(s); esp(ctx, -s * 0.025);
        return { s, tl: cortar(ctx, tl, maxLinhas, maxW), fs, fl, tagH, h: alt() };
      }
    }
  }

  const aparece = (t, ini) => t == null ? 1 : Math.max(0, Math.min(1, (t - ini) / 0.6));
  const suave = a => 1 - Math.pow(1 - a, 3);

  function desenhar(cv, o, t, guia) {
    const F = FORMATOS[o.fmt], T = TEMAS[o.tema], H = o.h || F.h; // o.h: 1350 (4:5) para a API do Instagram
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);

    const reels = o.fmt === 'reels', stories = o.fmt === 'stories';
    const mx = 80, dirLim = reels ? W - 190 : W - 80, maxW = dirLim - mx;
    const topo = o.fmt === 'feed' ? 90 : reels ? 230 : 210;
    const baixo = o.fmt === 'feed' ? H - 90 : reels ? H - 430 : H - 250;
    const zoom = o.zoom * (t == null ? 1 : 1 + 0.09 * (t / DUR));
    const claro = o.tema === 'claro';
    const fotoH = claro ? Math.round(H * (o.fmt === 'feed' ? 0.56 : reels ? 0.47 : 0.53)) : H;

    // foto
    capa(ctx, o.img, 0, 0, W, fotoH, o.fx, o.fy, zoom);
    // sombra no topo (logo legível)
    let g = ctx.createLinearGradient(0, 0, 0, topo + 260);
    g.addColorStop(0, 'rgba(13,8,6,.72)'); g.addColorStop(1, 'rgba(13,8,6,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, topo + 260);
    if (!claro) {
      g = ctx.createLinearGradient(0, H * 0.3, 0, H);
      g.addColorStop(0, 'rgba(13,8,6,0)'); g.addColorStop(0.45, 'rgba(13,8,6,.86)'); g.addColorStop(1, 'rgba(13,8,6,.97)');
      ctx.fillStyle = g; ctx.fillRect(0, H * 0.3, W, H * 0.7);
    } else {
      ctx.fillStyle = T.bg; ctx.fillRect(0, fotoH, W, H - fotoH);
      g = ctx.createLinearGradient(0, fotoH - 120, 0, fotoH);
      g.addColorStop(0, 'rgba(13,8,6,0)'); g.addColorStop(1, 'rgba(13,8,6,.25)');
      ctx.fillStyle = g; ctx.fillRect(0, fotoH - 120, W, 120);
    }

    // logo + etiqueta no topo
    const ls = o.fmt === 'feed' ? 56 : 62;
    logo(ctx, mx, topo, ls, '#FFF6EA');
    const tagS = o.fmt === 'feed' ? 25 : 27;
    const tagNoTopo = !reels && !claro && o.tag;
    if (tagNoTopo) pilula(ctx, W - 80, topo + ls * 0.4 - tagS * 1.07, o.tag, tagS, 'dir');

    // rodapé
    ctx.globalAlpha = aparece(t, 1.5);
    let rodH;
    if (stories || reels) {
      ctx.font = fTxt(700, 30); esp(ctx, 1);
      const cta = 'Leia no portal  •  link na bio';
      const w = ctx.measureText(cta).width + 76, h = 76, y = baixo - h;
      ctx.beginPath(); ctx.roundRect(mx, y, w, h, h / 2);
      ctx.fillStyle = claro ? '#17100C' : 'rgba(255,246,234,.12)'; ctx.fill();
      if (!claro) { ctx.strokeStyle = 'rgba(255,246,234,.28)'; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.fillStyle = claro ? '#FFF6EA' : '#FFF6EA'; ctx.textBaseline = 'middle';
      ctx.fillText(cta, mx + 38, y + h / 2 + 1); ctx.textBaseline = 'alphabetic'; esp(ctx, 0);
      rodH = h + 44;
    } else {
      ctx.font = fTxt(600, 26); esp(ctx, 26 * 0.12); ctx.fillStyle = T.dim;
      ctx.fillText('ORIGEM68.PAGES.DEV', mx, baixo); esp(ctx, 0);
      rodH = 26 + 40;
    }
    ctx.globalAlpha = 1;

    // texto principal
    const fimTexto = baixo - rodH;
    const iniTexto = claro ? fotoH + (o.tag ? 70 : 64) : topo + ls + 120;
    const comTag = !!o.tag && !tagNoTopo && !claro;
    const L = ajustar(ctx, o, maxW, fimTexto - iniTexto, o.fmt === 'feed' ? 84 : reels ? 78 : 92, 50, o.fmt === 'feed' ? 4 : 5, comTag);
    let y = claro ? iniTexto : fimTexto - L.h;

    if (claro && o.tag) { // etiqueta sobre a borda da foto
      ctx.globalAlpha = aparece(t, 0.2);
      pilula(ctx, mx, fotoH - tagS * 1.07, o.tag, tagS);
      ctx.globalAlpha = 1;
    }
    if (comTag) {
      ctx.globalAlpha = aparece(t, 0.2);
      pilula(ctx, mx, y, o.tag, Math.round(L.fs * 0.8));
      ctx.globalAlpha = 1; y += L.tagH;
    }
    const a1 = suave(aparece(t, 0.45));
    ctx.save(); ctx.globalAlpha = a1; ctx.translate(0, (1 - a1) * 40);
    ctx.font = fTit(L.s); esp(ctx, -L.s * 0.025); ctx.fillStyle = T.txt; ctx.textBaseline = 'top';
    L.tl.forEach((l, i) => ctx.fillText(l, mx, y + i * L.s * 1.06));
    ctx.restore();
    y += L.tl.length * L.s * 1.06;
    if (L.fl.length) {
      const a2 = suave(aparece(t, 0.95));
      ctx.save(); ctx.globalAlpha = a2; ctx.translate(0, (1 - a2) * 24);
      y += 26; ctx.font = fTxt(500, L.fs); esp(ctx, 0); ctx.fillStyle = T.sub; ctx.textBaseline = 'top';
      L.fl.forEach((l, i) => ctx.fillText(l, mx, y + i * L.fs * 1.36));
      ctx.restore();
    }
    ctx.textBaseline = 'alphabetic'; esp(ctx, 0);

    if (guia && (stories || reels)) { // áreas que o Instagram cobre (só na prévia)
      ctx.fillStyle = 'rgba(229,72,77,.22)';
      ctx.fillRect(0, 0, W, reels ? 220 : 200); ctx.fillRect(0, H - (reels ? 420 : 240), W, reels ? 420 : 240);
      if (reels) ctx.fillRect(W - 170, 900, 170, H - 1320);
      ctx.font = fTxt(700, 26); ctx.fillStyle = '#fff';
      ctx.fillText('Área coberta pelo Instagram', 30, H - 30);
    }
  }

  window.O68Arte = { W, FORMATOS, TEMAS, DUR, fontes, carregarImg, desenhar };
})();

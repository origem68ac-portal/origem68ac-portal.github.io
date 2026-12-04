/* Origem 68 — gerador de posts para o Instagram (aba "Instagram" do painel)
   Formatos: Feed 1080×1440 · Stories 1080×1920 · Reels 1080×1920 (vídeo) · temas escuro e claro */
(function () {
  const { api, util } = window.O68;
  const $ = (s, el = document) => el.querySelector(s);
  const raiz = $('[data-aba-view="insta"]');
  if (!raiz) return;

  const { W, FORMATOS, DUR, fontes, carregarImg, desenhar } = window.O68Arte;
  const est = { noticias: [], n: null, img: null, fmt: 'feed', tema: 'escuro', fx: 0.5, fy: 0.5, zoom: 1 };
  const prev = $('[data-ig-canvas]');
  const msg = (t, tipo) => { const m = $('[data-ig-msg]'); m.textContent = t || ''; m.className = 'msg' + (tipo ? ' is-' + tipo : ''); };

  /* ---------- estado → prévia ---------- */
  const opcoes = (extra = {}) => ({
    fmt: est.fmt, tema: est.tema, img: est.img, fx: est.fx, fy: est.fy, zoom: est.zoom,
    titulo: $('[name="ig-titulo"]').value.trim() || 'Título da notícia',
    fina: $('[name="ig-fina"]').value.trim(),
    tag: $('[name="ig-tag"]').value.trim(),
    ...extra,
  });
  let agendado = 0;
  function atualizar() {
    cancelAnimationFrame(agendado);
    agendado = requestAnimationFrame(async () => {
      await fontes();
      desenhar(prev, opcoes(), null, $('[name="ig-guia"]').checked);
      $('[data-ig-video]').hidden = est.fmt !== 'reels';
      $('[data-ig-baixar]').textContent = est.fmt === 'reels' ? 'Baixar capa do Reels (JPG)' : 'Baixar imagem (JPG)';
      $('[data-ig-dim]').textContent = `${W} × ${FORMATOS[est.fmt].h} px`;
    });
  }

  function legenda() {
    const n = est.n || {};
    const tit = $('[name="ig-titulo"]').value.trim(), fina = $('[name="ig-fina"]').value.trim();
    const tag = s => '#' + String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+(.)?/g, (_, c) => c ? c.toUpperCase() : '').replace(/^./, c => c.toUpperCase());
    const hs = [...new Set(['#Acre', n.municipio && tag(n.municipio), n.editoria && tag(n.editoria), '#Origem68', '#NotíciasDoAcre'].filter(Boolean))];
    return [tit, fina, '', '📲 Leia a matéria completa no portal: link na bio.', '', hs.join(' ')].filter((l, i, a) => l || a[i - 1]).join('\n').trim();
  }

  async function escolherNoticia(n) {
    est.n = n || null; est.img = null; est.fx = 0.5; est.fy = 0.5; est.zoom = 1;
    ['fx', 'fy'].forEach(k => $(`[name="ig-${k}"]`).value = 50); $('[name="ig-zoom"]').value = 100;
    $('[name="ig-titulo"]').value = n ? n.titulo : '';
    $('[name="ig-fina"]').value = n ? (n.linha_fina || '') : '';
    $('[name="ig-tag"]').value = n ? (n.municipio || n.editoria || '') : '';
    $('[data-ig-legenda]').value = n ? legenda() : '';
    atualizar();
    if (n && n.foto_url) {
      msg('Carregando a foto…');
      try { est.img = await carregarImg(n.foto_url); msg(''); }
      catch (e) { msg('A foto desta notícia não pôde ser usada. Envie outra pelo botão “Usar outra foto”.', 'err'); }
      atualizar();
    }
  }

  /* ---------- exportar ---------- */
  const nomeArq = (fmt, tema, ext) => `origem68-${(est.n && est.n.slug || 'post').slice(0, 50)}-${fmt}-${tema}.${ext}`;
  const paraBlob = (cv, tipo = 'image/jpeg') => new Promise(r => cv.toBlob(r, tipo, 0.93));
  function baixar(blob, nome) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  async function imagem(fmt, tema) {
    await fontes(); const cv = document.createElement('canvas');
    desenhar(cv, opcoes({ fmt, tema }), null, false);
    return new File([await paraBlob(cv)], nomeArq(fmt, tema, 'jpg'), { type: 'image/jpeg' });
  }
  async function compartilharOuBaixar(arquivos) {
    if (navigator.canShare && matchMedia('(pointer: coarse)').matches && navigator.canShare({ files: arquivos })) {
      try { await navigator.share({ files: arquivos }); return 'Enviado.'; }
      catch (e) { if (e.name === 'AbortError') return ''; }
    }
    for (const f of arquivos) { baixar(f, f.name); await new Promise(r => setTimeout(r, 350)); }
    return arquivos.length > 1 ? `${arquivos.length} imagens baixadas.` : 'Imagem baixada.';
  }

  $('[data-ig-baixar]').addEventListener('click', async () => {
    msg('Gerando…'); msg(await compartilharOuBaixar([await imagem(est.fmt, est.tema)]), 'ok');
  });
  // posta direto no Instagram o card como está na prévia (feed ajustado para 4:5, que é o limite do Instagram)
  async function cardParaPostar() {
    await fontes();
    const cv = document.createElement('canvas');
    desenhar(cv, opcoes(), null, false);
    if (est.fmt !== 'feed') return paraBlob(cv);
    const out = document.createElement('canvas'); out.width = 1080; out.height = 1350;
    const g = out.getContext('2d');
    const [r, gg, b] = cv.getContext('2d').getImageData(2, 2, 1, 1).data;
    g.fillStyle = `rgb(${r},${gg},${b})`; g.fillRect(0, 0, 1080, 1350);
    const w = Math.round(cv.width * 1350 / cv.height);
    g.drawImage(cv, Math.round((1080 - w) / 2), 0, w, 1350);
    return paraBlob(out);
  }
  $('[data-ig-postar]').addEventListener('click', async e => {
    const btn = e.currentTarget;
    if (est.fmt === 'reels') return msg('Para postar agora, escolha Feed ou Stories. O vídeo do Reels ainda precisa ser baixado e postado pelo app.', 'err');
    if (!window.O68.comandoRobo) return msg('O robô não está disponível neste painel.', 'err');
    const onde = est.fmt === 'stories' ? 'nos stories' : 'no feed';
    if (!confirm(`Publicar este card ${onde} do Instagram do Origem 68 agora?`)) return;
    btn.disabled = true; msg('Enviando a imagem e postando… (até 1 minuto)');
    try {
      const blob = await cardParaPostar();
      const url = await api.enviarArquivo(new File([blob], nomeArq(est.fmt, est.tema, 'jpg'), { type: 'image/jpeg' }), 'instagram');
      const d = await window.O68.comandoRobo('/instagram-imagem', { imagem: url, legenda: $('[data-ig-legenda]').value, stories: est.fmt === 'stories', id: est.n && est.n.id || null });
      msg(`Postado no Instagram ${onde}!${d.link ? ' ' + d.link : ''}`, 'ok');
    } catch (err) { msg(err.message, 'err'); }
    finally { btn.disabled = false; }
  });
  $('[data-ig-todos]').addEventListener('click', async () => {
    msg('Gerando as 4 imagens…');
    const arqs = [];
    for (const fmt of ['feed', 'stories']) for (const tema of ['escuro', 'claro']) arqs.push(await imagem(fmt, tema));
    msg(await compartilharOuBaixar(arqs), 'ok');
  });

  function tipoVideo() {
    if (!window.MediaRecorder) return null;
    return ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']
      .find(t => MediaRecorder.isTypeSupported(t)) || null;
  }
  $('[data-ig-video]').addEventListener('click', async e => {
    const tipo = tipoVideo(), btn = e.currentTarget;
    if (!tipo) return msg('Este navegador não grava vídeo. Use o Chrome atualizado.', 'err');
    await fontes(); btn.disabled = true;
    const cv = document.createElement('canvas'); const o = opcoes({ fmt: 'reels' });
    desenhar(cv, o, 0, false);
    const rec = new MediaRecorder(cv.captureStream(30), { mimeType: tipo, videoBitsPerSecond: 8e6 });
    const partes = []; rec.ondataavailable = ev => ev.data.size && partes.push(ev.data);
    const fim = new Promise(r => rec.onstop = r);
    rec.start(250);
    const t0 = performance.now();
    await new Promise(r => {
      (function quadro() {
        const t = (performance.now() - t0) / 1000;
        desenhar(cv, o, Math.min(t, DUR), false);
        // a prévia acompanha a gravação
        prev.getContext('2d').drawImage(cv, 0, 0);
        msg(`Gravando o vídeo… ${Math.max(0, Math.ceil(DUR - t))}s (deixe esta aba aberta)`);
        if (t < DUR) requestAnimationFrame(quadro); else r();
      })();
    });
    rec.stop(); await fim; btn.disabled = false;
    const ext = tipo.includes('mp4') ? 'mp4' : 'webm';
    const arq = new File(partes, nomeArq('reels', est.tema, ext), { type: tipo.split(';')[0] });
    const r = await compartilharOuBaixar([arq]);
    msg(r && ext === 'webm' ? 'Vídeo baixado em WebM. Se o Instagram não aceitar, use o Chrome atualizado no computador (grava em MP4).' : (r === 'Imagem baixada.' ? 'Vídeo baixado.' : r), 'ok');
    atualizar();
  });

  $('[data-ig-copiar]').addEventListener('click', async () => {
    const t = $('[data-ig-legenda]');
    try { await navigator.clipboard.writeText(t.value); } catch (_) { t.select(); document.execCommand('copy'); }
    msg('Legenda copiada.', 'ok');
  });

  /* ---------- controles ---------- */
  raiz.addEventListener('click', e => {
    const b = e.target.closest('[data-ig-fmt],[data-ig-tema]'); if (!b) return;
    if (b.dataset.igFmt) { est.fmt = b.dataset.igFmt; raiz.querySelectorAll('[data-ig-fmt]').forEach(x => x.classList.toggle('is-on', x === b)); }
    if (b.dataset.igTema) { est.tema = b.dataset.igTema; raiz.querySelectorAll('[data-ig-tema]').forEach(x => x.classList.toggle('is-on', x === b)); }
    atualizar();
  });
  raiz.addEventListener('input', e => {
    const nm = e.target.name || '';
    if (nm === 'ig-fx') est.fx = e.target.value / 100;
    if (nm === 'ig-fy') est.fy = e.target.value / 100;
    if (nm === 'ig-zoom') est.zoom = e.target.value / 100;
    if (nm === 'ig-busca') return filtrar();
    if (/^ig-(titulo|fina)$/.test(nm)) $('[data-ig-legenda]').value = legenda();
    if (nm !== 'ig-legenda') atualizar();
  });
  $('[name="ig-guia"]').addEventListener('change', atualizar);
  $('[data-ig-sel]').addEventListener('change', e => escolherNoticia(est.noticias.find(n => String(n.id) === e.target.value)));
  $('[data-ig-foto]').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { est.img = await carregarImg(URL.createObjectURL(f)); msg(''); atualizar(); } catch (err) { msg(err.message, 'err'); }
  });
  $('[data-ig-semfoto]').addEventListener('click', () => { est.img = null; atualizar(); });

  function filtrar() {
    const busca = $('[name="ig-busca"]').value.trim();
    const q = busca ? util.slugify(busca).replace(/-/g, ' ') : '';
    const sel = $('[data-ig-sel]'), atual = sel.value;
    const itens = est.noticias.filter(n => !q || util.slugify(n.titulo).replace(/-/g, ' ').includes(q));
    sel.innerHTML = '<option value="">— Escolha uma notícia —</option>' + itens.map(n =>
      `<option value="${util.esc(n.id)}">${util.esc(n.titulo.length > 90 ? n.titulo.slice(0, 88) + '…' : n.titulo)}</option>`).join('');
    sel.value = atual;
  }

  window.O68.igDesenhar = (cv, extra, t, guia) => fontes().then(() => desenhar(cv, opcoes(extra), t, guia));

  let carregado = false;
  async function abrirAba() {
    atualizar();
    if (carregado) return; carregado = true;
    try { est.noticias = await api.recentes(80); } catch (e) { msg(e.message, 'err'); }
    filtrar();
    if (est.noticias[0]) { $('[data-ig-sel]').value = est.noticias[0].id; escolherNoticia(est.noticias[0]); }
  }
  $('[data-abas]').addEventListener('click', e => { const b = e.target.closest('[data-aba]'); if (b && b.dataset.aba === 'insta') abrirAba(); });
})();

/* Origem 68 — calendário de posts: agenda, aprova e acompanha o que o robô posta no Instagram */
(function () {
  const { api, util } = window.O68, esc = util.esc;
  const raiz = document.querySelector('[data-aba-view="calendario"]'); if (!raiz) return;
  const $ = (s, el = raiz) => el.querySelector(s), $$ = (s, el = raiz) => [...el.querySelectorAll(s)];
  const ACRE = 5 * 3600e3, DIA = 864e5; // o Acre fica 5 horas atrás do UTC, sem horário de verão
  const local = iso => new Date(Date.parse(iso) - ACRE);         // lida com os campos UTC = horário do Acre
  const diaDe = iso => local(iso).toISOString().slice(0, 10), horaDe = iso => local(iso).toISOString().slice(11, 16);
  const paraISO = (dia, hora) => new Date(Date.parse(`${dia}T${hora}:00Z`) + ACRE).toISOString();
  const hoje = () => new Date(Date.now() - ACRE).toISOString().slice(0, 10);
  const soma = (dia, n) => new Date(Date.parse(dia) + n * DIA).toISOString().slice(0, 10);
  const curto = dia => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
  const SEM = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const TIPO = { feed: 'Feed', carrossel: 'Carrossel', reels: 'Reels', stories: 'Stories' };
  const SIT = { rascunho: ['Aguardando aprovação', 'st--ras'], aprovado: ['Aprovado', 'st--pos'], postando: ['Enviando', 'st--robo'], processando: ['Enviando', 'st--robo'], postado: ['Postado', 'st--pub'], erro: ['Não postou', 'st--desc'] };
  let posts = [], semana = 0, ed = null, relogio = 0;
  const msg = (t, k, s = '[data-cal-msg]') => { const m = $(s); m.textContent = t || ''; m.className = 'msg' + (k ? ' is-' + k : ''); };
  const fmsg = (t, k) => msg(t, k, '[data-cal-fmsg]');
  const cmd = c => window.O68.comandoRobo('/calendario', c);
  const video = u => /\.mp4$/i.test(u);
  const passou = p => Date.parse(p.quando) < Date.now() - 5 * 60e3;
  const mini = u => video(u) ? `<video class="cal__mini" src="${esc(u)}#t=2" muted playsinline preload="metadata"></video>` : `<img class="cal__mini" src="${esc(u)}" alt="" loading="lazy">`;

  /* ---------- lista ---------- */
  function linha(p, comDia) {
    const [nome, cor] = SIT[p.status] || [p.status, ''], link = (p.resultado.match(/https:\/\/\S+/) || [])[0];
    const nota = p.status === 'erro' || p.status === 'processando' ? p.resultado : p.status === 'rascunho' && passou(p) ? 'O horário já passou. Abra e escolha outro.' : p.status === 'postado' && /\(/.test(p.resultado) ? p.resultado.replace(/^\S+\s*/, '') : '';
    const bts = p.status === 'postado' ? (link ? `<a class="btn btn--ghost btn--sm" href="${esc(link)}" target="_blank" rel="noopener">Ver no Instagram</a>` : '')
      : ['postando', 'processando'].includes(p.status) ? '' : `<button type="button" class="btn btn--ghost btn--sm" data-abrir="${p.id}">Abrir</button>` + (p.status === 'aprovado' ? `<button type="button" class="btn btn--ghost btn--sm" data-sit="rascunho" data-id="${p.id}">Pausar</button>` : passou(p) ? '' : `<button type="button" class="btn btn--primary btn--sm" data-sit="aprovado" data-id="${p.id}">Aprovar</button>`);
    return `<article class="cal__post">${mini(p.midias[0] || '')}<div><b>${esc(p.titulo || p.legenda.split('\n')[0] || 'Sem nome')}</b><p>${comDia ? curto(diaDe(p.quando)) + ' às ' : ''}${horaDe(p.quando)} · ${TIPO[p.tipo]}${p.midias.length > 1 ? ` (${p.midias.length} imagens)` : ''}${p.telegram ? ' + Telegram' : ''}</p><span class="st ${cor}">${nome}</span>${nota ? `<p class="cal__erro">${esc(nota)}</p>` : ''}</div><div class="cal__bts">${bts}</div></article>`;
  }
  function desenhar() {
    const h = hoje(), dw = new Date(Date.parse(h)).getUTCDay(), ini = soma(h, -((dw + 6) % 7) + semana * 7), fim = soma(ini, 6);
    $('[data-cal-periodo]').textContent = `${curto(ini)} a ${curto(fim)}` + (semana ? '' : ' (esta semana)');
    $('[data-cal-dias]').innerHTML = Array.from({ length: 7 }, (_, i) => {
      const d = soma(ini, i), l = posts.filter(p => diaDe(p.quando) === d);
      return `<section class="cal__dia${d === h ? ' is-hoje' : ''}${l.length ? '' : ' is-vazio'}"><div>${d === h ? 'Hoje' : SEM[(i + 1) % 7]}<small>${curto(d)}</small></div><div class="cal__lista">${l.map(p => linha(p)).join('') || 'Nada marcado'}</div></section>`;
    }).join('');
    // problemas e rascunhos de semanas passadas não podem sumir de vista
    const velhos = posts.filter(p => ['erro', 'rascunho'].includes(p.status) && diaDe(p.quando) < ini && semana >= 0);
    $('[data-cal-pend]').innerHTML = velhos.length ? `<div class="p-card"><h2>Ficaram para trás</h2><div class="cal__lista">${velhos.map(p => linha(p, true)).join('')}</div></div>` : '';
    const apr = posts.filter(p => p.status === 'rascunho' && !passou(p) && diaDe(p.quando) >= ini && diaDe(p.quando) <= fim), b = $('[data-cal-todos]');
    b.hidden = apr.length < 2; b.textContent = `Aprovar os ${apr.length} desta semana`; b.dataset.ids = apr.map(p => p.id).join(',');
  }
  async function carregar(quieto) {
    try { posts = (await cmd({ acao: 'listar' })).posts; desenhar(); if (!quieto) msg(''); }
    catch (e) { msg(e.message, 'err'); if (!posts.length) $('[data-cal-dias]').innerHTML = ''; }
  }
  async function situacao(ids, status) {
    msg('Salvando…');
    try {
      const d = await cmd({ acao: 'status', ids, status }); await carregar(true);
      const falta = d.pedidos - d.mudados;
      msg(status === 'aprovado' ? `${d.mudados === 1 ? 'Aprovado. O robô posta na hora marcada.' : d.mudados + ' posts aprovados.'}${falta ? ' Confira o horário dos que ficaram de fora.' : ''}` : 'Pausado. Voltou para rascunho.', falta ? 'err' : 'ok');
    } catch (e) { msg(e.message, 'err'); }
  }

  /* ---------- editor ---------- */
  const dlg = $('[data-cal-dlg]'), f = $('[data-cal-form]');
  function pintar() {
    $$('[data-cal-tipo]').forEach(b => { const on = b.dataset.calTipo === ed.tipo; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    $('[data-cal-midia]').innerHTML = ed.midias.map((u, i) => `<figure>${video(u) ? `<video src="${esc(u)}" controls playsinline preload="metadata"></video>` : `<img src="${esc(u)}" alt="Arquivo ${i + 1}">`}<button type="button" data-tira="${i}">Tirar</button></figure>`).join('');
    $('[data-cal-dica]').textContent = ed.tipo === 'stories' ? 'O Instagram não mostra legenda nos Stories. Ela só vai para o Telegram.' : 'Link na legenda do Instagram não é clicável: chame para o link da bio.';
    $('[data-cal-link]').hidden = !f.elements.telegram.checked;
  }
  function abrir(p) {
    const n = new Date(Date.now() + 3600e3).toISOString();
    ed = p ? { ...p, midias: [...p.midias] } : { id: '', tipo: 'feed', midias: [], status: 'rascunho', quando: n };
    $('[data-cal-tit]').textContent = p ? 'Post do calendário' : 'Agendar post';
    f.elements.dia.value = diaDe(ed.quando); f.elements.hora.value = p ? horaDe(ed.quando) : horaDe(n).slice(0, 3) + '00';
    ['titulo', 'legenda', 'link'].forEach(k => { f.elements[k].value = ed[k] || ''; }); f.elements.telegram.checked = !!ed.telegram;
    $('[data-cal-acoes]').innerHTML = `<button type="button" class="btn btn--primary btn--sm" data-salva="aprovado">Aprovar e agendar</button><button type="button" class="btn btn--ghost btn--sm" data-salva="rascunho">Salvar rascunho</button><button type="button" class="btn btn--ghost btn--sm" data-ja>Postar agora</button>${p ? '<button type="button" class="btn btn--ghost btn--sm" data-exclui>Excluir</button>' : ''}`;
    fmsg(p && p.status === 'erro' ? p.resultado : '', 'err'); pintar(); dlg.showModal();
  }
  const ocupado = on => $$('button, input[type=file]', dlg).forEach(b => { b.disabled = on; });
  async function salvar(status) {
    const e = f.elements;
    if (!e.dia.value || !e.hora.value) throw new Error('Escolha o dia e a hora.');
    const d = await cmd({ acao: 'salvar', post: { id: ed.id, tipo: ed.tipo, midias: ed.midias, quando: paraISO(e.dia.value, e.hora.value), titulo: e.titulo.value, legenda: e.legenda.value, link: e.telegram.checked ? e.link.value.trim() : '', telegram: e.telegram.checked, status } });
    ed.id = d.post.id; return d.post;
  }
  // o Instagram só aceita JPG: converte qualquer imagem e limita o tamanho
  async function jpg(arq) {
    const im = new Image(); im.src = URL.createObjectURL(arq);
    try { await im.decode(); } catch (_) { throw new Error('Não consegui abrir a imagem “' + arq.name + '”.'); }
    const k = Math.min(1, 1440 / im.naturalWidth), cv = document.createElement('canvas'); cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(im.src);
    return new Promise(r => cv.toBlob(r, 'image/jpeg', .92));
  }
  async function enviar(blob) {
    const r = await fetch(window.O68.urlRobo + '/calendario/arquivo', { method: 'POST', headers: { authorization: 'Bearer ' + await api.token(), 'content-type': blob.type }, body: blob });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.erro || 'O envio falhou. Tente de novo.'); return d.url;
  }
  $('[data-cal-arq]').addEventListener('change', async e => {
    const arqs = [...e.target.files]; e.target.value = ''; if (!arqs.length) return;
    ocupado(true);
    try {
      const novas = [];
      for (const [i, a] of arqs.entries()) {
        fmsg(`Enviando ${arqs.length > 1 ? `${i + 1} de ${arqs.length}` : 'arquivo'}…`);
        const v = a.type.startsWith('video/');
        if (v && a.type !== 'video/mp4') throw new Error('O vídeo precisa ser MP4.');
        if (v && a.size > 24 * 1048576) throw new Error('O vídeo passa de 24 MB. Exporte mais leve e tente de novo.');
        novas.push(await enviar(v ? a : await jpg(a)));
      }
      const v = novas.some(video);
      if (v) { ed.midias = [novas.find(video)]; if (!['reels', 'stories'].includes(ed.tipo)) ed.tipo = 'reels'; }
      else if (novas.length > 1 || ed.tipo === 'carrossel') { ed.midias = [...ed.midias.filter(u => !video(u)), ...novas].slice(0, 10); if (ed.midias.length > 1) ed.tipo = 'carrossel'; }
      else { ed.midias = novas; if (ed.tipo === 'reels') ed.tipo = 'feed'; }
      fmsg('Pronto.', 'ok');
    } catch (err) { fmsg(err.message, 'err'); }
    ocupado(false); pintar();
  });
  f.elements.telegram.addEventListener('change', pintar);
  f.addEventListener('submit', e => e.preventDefault());
  dlg.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.calTipo) { ed.tipo = b.dataset.calTipo; return pintar(); }
    if (b.dataset.tira) { ed.midias.splice(+b.dataset.tira, 1); return pintar(); }
    if (b.hasAttribute('data-cal-fechar')) return dlg.close();
    const ja = b.hasAttribute('data-ja'), exclui = b.hasAttribute('data-exclui');
    if (!b.dataset.salva && !ja && !exclui) return;
    if (ja && !confirm('Postar agora no Instagram do Origem 68?')) return;
    if (exclui && !confirm('Excluir este post do calendário?')) return;
    ocupado(true); fmsg(ja ? 'Postando… (pode levar até 2 minutos)' : 'Salvando…');
    try {
      let fim = '';
      if (exclui) { await cmd({ acao: 'excluir', id: ed.id }); fim = 'Post excluído.'; }
      else if (ja) { await salvar('rascunho'); const d = await cmd({ acao: 'postar', id: ed.id }); fim = d.processando ? 'O Instagram está preparando o vídeo. O robô termina em alguns minutos.' : 'Postado no Instagram!'; }
      else { await salvar(b.dataset.salva); fim = b.dataset.salva === 'aprovado' ? 'Aprovado. O robô posta na hora marcada.' : 'Rascunho salvo.'; }
      dlg.close(); await carregar(true); msg(fim, 'ok');
    } catch (err) { fmsg(err.message, 'err'); carregar(true); }
    ocupado(false);
  });

  raiz.addEventListener('click', e => {
    if (e.target.closest('[data-cal-dlg]')) return;
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-cal-novo')) abrir();
    else if (b.dataset.abrir) abrir(posts.find(p => p.id === b.dataset.abrir));
    else if (b.dataset.sit) situacao([b.dataset.id], b.dataset.sit);
    else if (b.dataset.calSem) { semana += +b.dataset.calSem; desenhar(); }
    else if (b.dataset.ids && confirm(`${b.textContent}?`)) situacao(b.dataset.ids.split(','), 'aprovado');
  });
  document.querySelector('[data-abas]').addEventListener('click', e => {
    const b = e.target.closest('[data-aba]'); if (!b) return;
    clearInterval(relogio);
    if (b.dataset.aba === 'calendario') { carregar(); relogio = setInterval(() => { if (!dlg.open && !document.hidden) carregar(true); }, 60e3); }
  });
})();

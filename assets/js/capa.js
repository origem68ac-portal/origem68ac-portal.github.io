/* Origem 68 — preenche a capa com as notícias publicadas e os blocos editáveis */
(async function () {
  const { api, util } = window.O68;
  const { esc, fotoHTML, tempoRelativo, minutosLeitura } = util;
  const $ = s => document.querySelector(s);
  const link = n => 'artigo.html?n=' + encodeURIComponent(n.slug);
  const arrow = '<span class="btn__arrow"><svg><use href="#i-arrow"/></svg></span>';
  const fim = () => document.body.classList.remove('is-loading');
  const blocosP = window.O68.blocos || api.blocos().catch(() => ({}));

  // Municípios (não depende do banco)
  const ORDEM = ['Rio Branco', 'Cruzeiro do Sul', 'Sena Madureira', 'Tarauacá', 'Feijó', 'Brasiléia', 'Epitaciolândia', 'Xapuri', 'Senador Guiomard', 'Plácido de Castro', 'Acrelândia', 'Capixaba', 'Porto Acre', 'Bujari', 'Assis Brasil', 'Manoel Urbano', 'Santa Rosa do Purus', 'Jordão', 'Mâncio Lima', 'Rodrigues Alves', 'Porto Walter', 'Marechal Thaumaturgo'];
  const mun = $('[data-municipios]');
  if (mun) mun.innerHTML = ORDEM.map(m => `<a class="chip" href="lista.html?municipio=${encodeURIComponent(m)}">${esc(m)}</a>`).join('');

  let naCapa = new Set(); // ids já mostrados no topo (manchete, destaque e últimas)

  // Capa guardada da última visita: aparece na hora e é atualizada assim que o banco responde
  const CK = 'o68-capa';
  let guardada = null;
  try { guardada = JSON.parse(localStorage.getItem(CK)); } catch (_) {}
  if (guardada && Date.now() - guardada.t < 24 * 3600e3 && guardada.todas.length) desenhar(guardada.todas, guardada.lidas);

  let todas = [], lidas = [];
  try {
    [todas, lidas] = await Promise.all([api.publicadas(50), api.maisLidas(5)]);
    try { localStorage.setItem(CK, JSON.stringify({ t: Date.now(), todas: todas.map(({ corpo, ...n }) => ({ ...n, corpo: String(corpo || '').slice(0, 1200) })), lidas })); } catch (_) {}
  } catch (e) {
    console.error(e);
    if (guardada) ({ todas, lidas } = guardada);
  }
  desenhar(todas, lidas);
  montarSecoes();

  // Atualização automática: confere notícias novas a cada minuto (e ao voltar para a aba), sem recarregar a página
  const assinatura = (t, l) => t.slice(0, 20).map(n => n.id + n.titulo + n.posicao + (n.foto_url || '')).join('|') + '#' + l.map(n => n.slug).join('|');
  let atual = assinatura(todas, lidas), checando = false;
  async function conferir() {
    if (document.hidden || checando) return;
    checando = true;
    try {
      const [t, l] = await Promise.all([api.publicadas(50), api.maisLidas(5)]);
      const nova = assinatura(t, l);
      if (nova !== atual) {
        atual = nova; todas = t; lidas = l; desenhar(t, l); montarSecoes();
        try { localStorage.setItem(CK, JSON.stringify({ t: Date.now(), todas: t.map(({ corpo, ...n }) => ({ ...n, corpo: String(corpo || '').slice(0, 1200) })), lidas: l })); } catch (_) {}
      }
    } catch (_) { /* sem conexão: tenta na próxima */ }
    checando = false;
  }
  setInterval(conferir, 60e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) conferir(); });

  function desenhar(todas, lidas) {
  // ---------- manchete, destaque e últimas ----------
  const usados = new Set();
  const pega = cond => { const n = todas.find(x => !usados.has(x) && cond(x)); if (n) usados.add(n); return n; };
  const manchete = pega(n => n.posicao === 'manchete') || pega(() => true);
  const destaque = pega(n => n.posicao === 'destaque') || pega(() => true);

  const tagsLocal = n => `<span class="tag">${esc(n.editoria)}</span>${n.municipio && n.municipio !== n.editoria ? `<span class="tag">${esc(n.municipio)}</span>` : ''}`;

  const preencher = (sel, n, html) => {
    const el = document.querySelector(`[data-card="${sel}"]`);
    if (!el) return;
    if (!n) { el.hidden = true; return; }
    el.hidden = false; el.href = link(n); el.innerHTML = html(n);
  };

  preencher('manchete', manchete, n => `
    ${n.foto_url ? fotoHTML(n) : fotoHTML(n).replace(/ph--\d/, 'ph--waves')}
    <div class="lead__shade"></div>
    <div class="lead__bignum">68</div>
    <div class="lead__body">
      <div class="lead__tags"><span class="tag tag--hot">${esc(n.editoria)}</span>${n.municipio && n.municipio !== n.editoria ? `<span class="tag">${esc(n.municipio)}</span>` : ''}</div>
      <h1 class="lead__title">${esc(n.titulo)}</h1>
      ${n.linha_fina ? `<p class="lead__sub">${esc(n.linha_fina)}</p>` : ''}
      <div class="lead__foot">
        <div class="meta"><span>Por ${esc(n.autor)}</span><span>${minutosLeitura(n.corpo)} min de leitura</span><span>${tempoRelativo(n.publicado_em)}</span></div>
        <span class="btn btn--cream">Ler reportagem ${arrow}</span>
      </div>
    </div>`);

  preencher('destaque', destaque, n => `
    ${fotoHTML(n)}
    <div class="lead__shade"></div>
    <span class="tag tag--amber" style="align-self:flex-start">${esc(n.municipio || n.editoria)}</span>
    <h3>${esc(n.titulo)}</h3>
    <div class="meta"><span>${esc(n.editoria)}</span><span>${tempoRelativo(n.publicado_em)}</span></div>`);

  const resto = todas.filter(n => !usados.has(n));
  naCapa = new Set([...usados, ...resto.slice(0, 15)].map(n => n.id)); // não se repetem nas seções abaixo
  for (let i = 1; i <= 15; i++) {
    const n = resto[i - 1], el = document.querySelector(`[data-card="u${i}"]`);
    if (!el) continue;
    if (el.classList.contains('card--row')) {
      preencher('u' + i, n, n => `${fotoHTML(n)}<div><h3>${esc(n.titulo)}</h3><div class="meta" style="margin-top:6px"><span>${esc(n.editoria)}</span><span>${tempoRelativo(n.publicado_em)}</span></div></div>`);
    } else {
      const comResumo = i <= 3;
      preencher('u' + i, n, n => `
        ${fotoHTML(n, `<span class="card__tag">${tagsLocal(n)}</span>`)}
        <h3>${esc(n.titulo)}</h3>
        ${comResumo && n.linha_fina ? `<p>${esc(n.linha_fina)}</p>` : ''}
        <div class="meta"><span>${tempoRelativo(n.publicado_em)}</span><span>${minutosLeitura(n.corpo)} min</span></div>`);
    }
  }
  const secaoUltimas = document.querySelector('[data-card="u1"]')?.closest('section');
  if (secaoUltimas) secaoUltimas.hidden = !resto.length; // sem notícias suficientes, esconde "Últimas"
  encherUltimas(resto.slice(15));

  // Mais lidas (se ainda não há leituras, mostra as mais recentes)
  const ol = $('[data-mais-lidas]');
  const listaLidas = lidas.length ? lidas : todas.slice(0, 5);
  if (ol) {
    ol.innerHTML = listaLidas.map(n => `<li><div><a href="${link(n)}">${esc(n.titulo)}</a><small>${esc(n.editoria)}</small></div></li>`).join('');
    ol.closest('.mostread').hidden = !listaLidas.length;
  }

  // Letreiro "Agora"
  const track = $('[data-ticker]');
  if (track) {
    const itens = todas.slice(0, 6).map(n => `<a href="${link(n)}">${esc(n.titulo)}</a>`).join('');
    track.innerHTML = itens + itens; // duplicado para o letreiro girar sem emenda
    track.closest('.ticker').hidden = !todas.length;
  }
  fim();
  } // fim de desenhar()

  /* ---------- seções por editoria + "Mais notícias" ----------
     Uma consulta leve (sem o texto das matérias) traz as 150 mais recentes; cada editoria com
     pelo menos 3 notícias que ainda não apareceram no topo ganha um bloco próprio. */
  async function montarSecoes() {
    const box1 = $('[data-secoes="1"]'), box2 = $('[data-secoes="2"]'), mais = $('[data-mais]');
    if (!box1) return;
    let lista;
    try { lista = await api.recentes(150); } catch (_) { return; }
    const cfg = (await blocosP).secoes || {};
    const escolhidas = (cfg.editorias || []).filter(Boolean);
    const PADRAO = ['Rio Branco', 'Interior', 'Política', 'Economia', 'Saúde', 'Educação', 'Amazônia', 'Cidades', 'Esporte', 'Cultura', 'Negócios', 'Brasil', 'Tecnologia', 'Curiosidades', 'Segurança'];
    const ordem = escolhidas.length ? escolhidas : PADRAO;
    const vistos = new Set(naCapa);
    // Esporte Acreano: seção própria, em destaque, logo depois das últimas
    const boxEsp = $('[data-esporte-acre]');
    if (boxEsp) {
      const esp = lista.filter(n => n.editoria === 'Esporte Acreano').slice(0, 4);
      esp.forEach(n => vistos.add(n.id));
      boxEsp.innerHTML = esp.length ? `<section class="esporte-acre"><div class="wrap"><div class="esporte-acre__box">
        <div class="esporte-acre__faixa"><i></i><i></i></div>
        <div class="section__head secao-ed__head"><div><div class="eyebrow">Da nossa terra</div><h2 class="h-section">Esporte <em>acreano</em></h2></div>
        <a href="lista.html?editoria=${encodeURIComponent('Esporte Acreano')}" class="link-more">Mais do esporte acreano <svg><use href="#i-arrow"/></svg></a></div>
        <div class="grid-news">${esp.map(n => `<a href="${link(n)}" class="card col-3">${fotoHTML(n)}<h3>${esc(n.titulo)}</h3>${quando(n)}</a>`).join('')}</div>
      </div></div></section>` : '';
    }
    // cada editoria: as recentes que ainda não apareceram; se forem poucas, busca as mais antigas dela
    const cands = ordem.filter(ed => ed !== 'Esporte Acreano').map(ed => ({ ed, itens: lista.filter(n => n.editoria === ed && !vistos.has(n.id)) }));
    await Promise.all(cands.filter(c => c.itens.length < 8).slice(0, 16).map(async c => {
      try {
        const ids = new Set(c.itens.map(n => n.id));
        c.itens.push(...(await api.lista({ editoria: c.ed, limite: 12 })).itens.filter(n => !ids.has(n.id)));
      } catch (_) {}
    }));
    const secoes = [];
    for (const c of cands) {
      const disp = c.itens.filter(n => !vistos.has(n.id));
      if (disp.length < 2) continue;
      const itens = disp.slice(0, 5);
      itens.forEach(n => vistos.add(n.id));
      secoes.push({ ed: c.ed, itens, fila: disp.slice(5), html: secaoHTML(c.ed, itens, secoes.length) });
      if (secoes.length >= 14) break;
    }
    box1.innerHTML = secoes.slice(0, 3).map(x => x.html).join('');
    box2.innerHTML = secoes.slice(3).map(x => x.html).join('');
    // nenhuma editoria com buraco: completa a coluna mais curta com mais notícias da mesma editoria
    const nivelarSecoes = () => {
      [...box1.children, ...box2.children].forEach((el, k) => {
        const sec = secoes[k]; if (!sec) return;
        el.querySelectorAll('.is-extra').forEach(e => { const n = sec.usadas && sec.usadas.shift(); if (n) { vistos.delete(n.id); sec.fila.unshift(n); } e.remove(); });
        sec.usadas = [];
        const cols = el.querySelectorAll(':scope .grid-news > .stack');
        if (cols.length !== 2) return;
        const [a, b] = cols;
        const [curta, alta] = fundo(a) < fundo(b) ? [a, b] : [b, a];
        const us = nivelar(curta, alta, sec.fila, n => cardLinha(n, n.municipio || sec.ed));
        us.forEach(n => vistos.add(n.id)); sec.usadas = us;
        // sem notícias suficientes para nivelar: as que existem ficam lado a lado, sem vão
        if (ladoALado(curta, alta) && fundo(alta) - fundo(curta) > 140) {
          const todas = [...sec.itens, ...us], larg = todas.length >= 4 ? 3 : todas.length === 3 ? 4 : 6;
          el.querySelector('.grid-news').className = 'grid-news';
          el.querySelector('.grid-news').innerHTML = todas.slice(0, 4).map(n => `<a href="${link(n)}" class="card col-${larg}">${fotoHTML(n)}<h3>${esc(n.titulo)}</h3>${quando(n)}</a>`).join('');
        }
      });
    };
    nivelarSecoes();

    // Mais notícias: o que sobrou, 12 por vez
    if (!mais) return;
    let fila = lista.filter(n => !vistos.has(n.id)), pular = lista.length, acabou = lista.length < 150;
    const btn = $('[data-mais-btn]');
    const mostrar = async () => {
      if (fila.length < 12 && !acabou) {
        try {
          const ex = await api.recentes(48, pular); pular += ex.length; acabou = ex.length < 48;
          fila = fila.concat(ex.filter(n => !vistos.has(n.id)));
        } catch (_) { acabou = true; }
      }
      const lote = fila.splice(0, 16);
      lote.forEach(n => vistos.add(n.id));
      mais.insertAdjacentHTML('beforeend', lote.map(cardMais).join(''));
      btn.hidden = !fila.length && acabou;
      $('#mais').hidden = !mais.children.length;
    };
    mais.innerHTML = '';
    btn.onclick = async () => { btn.disabled = true; await mostrar(); btn.disabled = false; };
    await mostrar();
  }
  /* ---------- sem buracos: a coluna mais curta recebe notícias até nivelar com a vizinha ----------
     Só quando as duas colunas estão lado a lado (no celular elas empilham e não há buraco). */
  function fundo(el) {
    const k = [...el.children].filter(c => !c.hidden && c.getClientRects().length);
    return k.length ? Math.max(...k.map(c => c.getBoundingClientRect().bottom)) : el.getBoundingClientRect().top;
  }
  function ladoALado(a, b) {
    return !!(a.offsetParent && b.offsetParent) && Math.abs(a.getBoundingClientRect().top - b.getBoundingClientRect().top) < 6
      && Math.abs(a.getBoundingClientRect().left - b.getBoundingClientRect().left) > 40;
  }
  function nivelar(curta, alta, fila, criar, porVez = 1, antes = null) {
    const usados = [];
    if (!curta || !alta || !ladoALado(curta, alta)) return usados;
    for (let volta = 0; volta < 12 && fila.length >= porVez; volta++) {
      const falta = fundo(alta) - fundo(curta);
      if (falta <= 30) break;
      const lote = fila.splice(0, porVez);
      const els = lote.map(n => {
        const t = document.createElement('template'); t.innerHTML = criar(n).trim();
        const el = t.content.firstElementChild; el.classList.add('is-extra');
        curta.insertBefore(el, antes && antes.parentNode === curta ? antes : null);
        return el;
      });
      // passou muito do ponto? desfaz: melhor um vão pequeno do que a coluna sobrando
      if (fundo(curta) - fundo(alta) > falta) { els.forEach(e => e.remove()); fila.unshift(...lote); break; }
      usados.push(...lote);
    }
    return usados;
  }
  function cardLinha(n, rot) { return `<a href="${link(n)}" class="card card--row">${fotoHTML(n)}<div><h3>${esc(n.titulo)}</h3><div class="meta" style="margin-top:6px"><span>${esc(rot || n.municipio || n.editoria)}</span><span>${tempoRelativo(n.publicado_em)}</span></div></div></a>`; }
  function cardPeq(n) { return `<a href="${link(n)}" class="card col-4">${fotoHTML(n, `<span class="card__tag"><span class="tag">${esc(n.editoria)}</span></span>`)}<h3>${esc(n.titulo)}</h3><div class="meta"><span>${tempoRelativo(n.publicado_em)}</span><span>${minutosLeitura(n.corpo)} min</span></div></a>`; }
  // Últimas: mais notícias embaixo do bloco da esquerda (de 3 em 3) e, se precisar, na coluna do anúncio
  function encherUltimas(fila) {
    document.querySelectorAll('#ultimas .is-extra').forEach(e => e.remove());
    const esq = $('.ultimas-esq'), dir = $('#ultimas .col-4.stack');
    if (!esq || !dir) return;
    fila = fila.slice();
    const a = nivelar(esq, dir, fila, cardPeq, 3);
    const b = nivelar(dir, esq, fila, n => cardLinha(n), 1, dir.querySelector(':scope > .ad'));
    [...a, ...b].forEach(n => naCapa.add(n.id));
  }

  function quando(n) { return `<div class="meta"><span>${esc(n.municipio || n.editoria)}</span><span>${tempoRelativo(n.publicado_em)}</span></div>`; }
  function cardMais(n) { return `<a href="${link(n)}" class="card col-3">${fotoHTML(n, `<span class="card__tag"><span class="tag">${esc(n.editoria)}</span></span>`)}<h3>${esc(n.titulo)}</h3>${quando(n)}</a>`; }
  function secaoHTML(ed, itens, i) {
    const [p, ...outros] = itens;
    const grande = `<div class="col-6 stack coluna-grande"><a href="${link(p)}" class="card card--grande">${fotoHTML(p)}<h3>${esc(p.titulo)}</h3>${p.linha_fina ? `<p>${esc(p.linha_fina)}</p>` : ''}${quando(p)}</a></div>`;
    const linhas = `<div class="col-6 stack">${outros.map(n => `<a href="${link(n)}" class="card card--row">${fotoHTML(n)}<div><h3>${esc(n.titulo)}</h3><div class="meta" style="margin-top:6px"><span>${esc(n.municipio || ed)}</span><span>${tempoRelativo(n.publicado_em)}</span></div></div></a>`).join('')}</div>`;
    // varia o desenho para a página não ficar repetitiva: grande à esquerda, grande à direita, ou 4 em linha
    const corpo = i % 3 === 2 && itens.length >= 4
      ? itens.slice(0, 4).map(n => `<a href="${link(n)}" class="card col-3">${fotoHTML(n)}<h3>${esc(n.titulo)}</h3>${quando(n)}</a>`).join('')
      : i % 3 === 1 ? linhas + grande : grande + linhas;
    return `<section class="section secao-ed"><div class="wrap">
      <div class="section__head secao-ed__head"><div><div class="eyebrow">Editoria</div><h2 class="h-section">${esc(ed)}</h2></div>
      <a href="lista.html?editoria=${encodeURIComponent(ed)}" class="link-more">Mais de ${esc(ed)} <svg><use href="#i-arrow"/></svg></a></div>
      <div class="grid-news${i % 3 === 1 ? ' secao-ed--inv' : ''}">${corpo}</div></div></section>`;
  }

  // ---------- blocos editáveis ----------
  const b = await blocosP;

  // Pulso do dia
  const pulso = $('[data-pulso]');
  if (pulso) {
    // cada indicador: rótulo curto, valor e um detalhe discreto (o texto inteiro fica no "title")
    const item = (icone, rotulo, valor, texto) => `<div class="pulse__item" title="${esc(texto)}"><span class="pulse__icon"><svg><use href="#i-${icone}"/></svg></span><div><span class="pulse__rot">${esc(rotulo)}</span><b>${esc(valor)}</b><small>${esc(texto)}</small></div></div>`;
    const curto = s => String(s || '').replace(/^(Rio Acre em Rio Branco|Dólar comercial|Dólar|Gasolina comum no Acre)\s*·\s*/i, '');
    const desenhar = clima => {
      const p = b.pulso || {}, itens = [];
      if (clima) itens.push(item('sun', 'Clima', `${clima.max}° / ${clima.min}°`, `${clima.ceu}${clima.chuva != null ? ` · chuva ${clima.chuva}%` : ''}`));
      if (clima && clima.pm25 != null) itens.push(item('wind', 'Qualidade do ar', window.O68.qualidadeAr(clima.pm25), `MP2,5: ${clima.pm25} µg/m³`));
      if (p.rio_nivel) itens.push(item('drop', 'Nível do rio', p.rio_nivel, curto(p.rio_info) || 'Rio Acre em Rio Branco'));
      if (p.extra_valor) itens.push(item('fuel', 'Gasolina', p.extra_valor, curto(p.extra_info) || 'média no Acre'));
      if (p.dolar_valor) itens.push(item('coin', 'Dólar', p.dolar_valor, curto(p.dolar_info) || 'comercial'));
      pulso.innerHTML = itens.join('');
      pulso.style.setProperty('--n', Math.max(1, itens.length));
      pulso.hidden = !itens.length;
    };
    desenhar(null);
    (window.O68.clima || Promise.resolve(null)).then(desenhar);
  }

  // Vitrine de editorias: a notícia mais recente de cada uma
  const vit = $('[data-vitrine]');
  if (vit) {
    const v = b.vitrine || {};
    const eds = (v.editorias && v.editorias.length ? v.editorias : ['Amazônia', 'Cultura', 'Economia', 'Interior']).slice(0, 4);
    const cores = ['cream', 'orange', 'dark', 'amber'];
    const achados = await Promise.all(eds.map(async ed => {
      const n = todas.find(x => x.editoria === ed);
      if (n) return n;
      try { return (await api.lista({ editoria: ed, limite: 1 })).itens[0] || null; } catch (_) { return null; }
    }));
    const tiles = eds.map((ed, i) => achados[i] ? `
      <a href="${link(achados[i])}" class="tile tile--${cores[i]}">
        <div class="tile__top"><span class="tile__cat">${esc(ed)}</span><span class="tile__go"><svg><use href="#i-arrow"/></svg></span></div>
        <div><h3>${esc(achados[i].titulo)}</h3><small>${tempoRelativo(achados[i].publicado_em)} · ${minutosLeitura(achados[i].corpo)} min</small></div>
      </a>` : '').join('');
    vit.innerHTML = tiles;
    if (v.titulo) $('[data-vitrine-titulo]').textContent = v.titulo;
    $('[data-secao="vitrine"]').hidden = !tiles.trim();
  }

  // Vídeos e podcasts
  const mid = $('[data-midia]');
  if (mid) {
    const itens = ((b.midia || {}).itens || []).filter(x => x && x.titulo && util.linkSeguro(x.url));
    if (itens.length) {
      const [d, ...outros] = itens;
      const yt = util.youtubeId(d.url);
      const capa = x => { const id = util.youtubeId(x.url); return id ? `<div class="ph has-img"><img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy"></div>` : '<div class="ph ph--3"></div>'; };
      mid.innerHTML = `
        <div class="player" data-player>
          ${capa(d)}
          <div class="player__ui">
            ${d.tipo ? `<span class="tag tag--hot">${esc(d.tipo)}</span>` : ''}
            <h3>${esc(d.titulo)}</h3>
            <div class="player__row">
              ${yt ? `<button class="btn btn--cream" type="button" data-play="${yt}">Assistir ${arrow}</button>`
                   : `<a class="btn btn--cream" href="${esc(util.linkSeguro(d.url))}" target="_blank" rel="noopener">Abrir ${arrow}</a>`}
              ${d.duracao ? `<span class="meta" style="margin-left:16px"><span>${esc(d.duracao)}</span></span>` : ''}
            </div>
          </div>
        </div>
        <div class="pods">${outros.slice(0, 4).map(x => `
          <a href="${esc(util.linkSeguro(x.url))}" target="_blank" rel="noopener" class="pod">${capa(x)}<div><h4>${esc(x.titulo)}</h4><small>${esc([x.tipo, x.duracao].filter(Boolean).join(' · '))}</small></div><span class="pod__play"><svg><use href="#i-play"/></svg></span></a>`).join('')}
        </div>`;
      const btn = mid.querySelector('[data-play]');
      if (btn) btn.addEventListener('click', () => {
        mid.querySelector('[data-player]').innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${btn.dataset.play}?autoplay=1" title="${esc(d.titulo)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe>`;
      });
      $('[data-secao="midia"]').hidden = false;
    }
  }

  // Colunas de opinião
  const col = $('[data-colunas]');
  if (col) {
    const itens = ((b.colunas || {}).itens || []).filter(x => x && x.frase && x.nome);
    col.innerHTML = itens.slice(0, 3).map(x => {
      const url = util.linkSeguro(x.link) || (x.link && /^artigo\.html\?n=/.test(x.link) ? x.link : '');
      const ini = x.nome.replace(/^coluna\s+/i, '').split(/\s+/).filter(w => w.length > 2).slice(0, 2).map(w => w[0]).join('').toUpperCase();
      const tag = url ? 'a' : 'div';
      return `<${tag} ${url ? `href="${esc(url)}"` : ''} class="column"><blockquote>${esc(x.frase)}</blockquote>
        <div class="author"><span class="avatar">${esc(ini || '68')}</span><div><b>${esc(x.nome)}</b><small>${esc(x.assunto || '')}</small></div></div></${tag}>`;
    }).join('');
    $('[data-secao="colunas"]').hidden = !itens.length;
  }

  // Boletim
  const bol = b.boletim || {};
  if (bol.titulo) $('[data-boletim="titulo"]').textContent = bol.titulo;
  if (bol.texto) $('[data-boletim="texto"]').textContent = bol.texto;
})();

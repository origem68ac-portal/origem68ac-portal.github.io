/* Origem 68 — painel: aba "Audiência" (ao vivo + histórico + mídia kit para anunciantes) */
(function () {
  const { api, util } = window.O68;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = util.esc;
  const fmt = n => Number(n || 0).toLocaleString('pt-BR');
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const diaAcre = d => new Date(d).toLocaleDateString('sv', { timeZone: 'America/Rio_Branco' });
  const diaBR = s => String(s).slice(8, 10) + '/' + String(s).slice(5, 7);
  const tempo = seg => { seg = Math.round(seg || 0); const m = Math.floor(seg / 60), s = seg % 60; return m ? `${m} min ${String(s).padStart(2, '0')} s` : `${s} s`; };
  const ORIGEM = { google: 'Google (busca)', bing: 'Bing', instagram: 'Instagram', facebook: 'Facebook', whatsapp: 'WhatsApp', telegram: 'Telegram', twitter: 'X (Twitter)', youtube: 'YouTube', tiktok: 'TikTok', 'outros sites': 'Outros sites', direto: 'Direto (link salvo, digitado ou WhatsApp)' };
  const APARELHO = { celular: 'Celular', computador: 'Computador', tablet: 'Tablet' };
  const PAGINA = { capa: 'Capa', lista: 'Listas e busca', ofertas: 'Ofertas', pagina: 'Página institucional' };
  let dias = 7, timer = null, ultimo = null;

  const barras = (lista, max) => lista.length ? `<div class="barras">${lista.map(([nome, v]) => `
    <div class="barra"><span class="barra__nome" title="${esc(nome)}">${esc(nome)}</span><span class="barra__trilho"><i style="width:${max ? Math.max(2, v / max * 100) : 0}%"></i></span><b>${fmt(v)}</b></div>`).join('')}</div>` : '<p class="empty" style="padding:8px 0">Sem dados ainda.</p>';
  const lista = (arr, nome) => (arr || []).map(x => [nome(x), x.qtd]);
  const card = (titulo, html, classe = '') => `<div class="p-card ${classe}"><h2>${titulo}</h2>${html}</div>`;
  const kpi = (rotulo, valor, extra = '') => `<div class="kpi"><small>${esc(rotulo)}</small><b>${valor}</b>${extra ? `<span>${extra}</span>` : ''}</div>`;
  const nomeCidade = c => c.nome + (c.estado && c.nome !== 'Não identificada' ? ` (${c.estado})` : '');

  /* ---------- ao vivo (atualiza a cada 15 s enquanto a aba está aberta) ---------- */
  async function aoVivo() {
    const box = $('[data-aud-vivo]');
    let d;
    try { d = await api.audienciaAgora(); }
    catch (e) { box.innerHTML = `<p class="empty">${esc(/audiencia|function/i.test(e.message) ? 'A contagem de audiência ainda não foi ativada no banco.' : e.message)}</p>`; return; }
    const pags = (d.paginas || []).map(p => `<li><span title="${esc(p.titulo || '')}">${esc(p.tipo === 'materia' ? (p.titulo || 'Matéria') : (PAGINA[p.tipo] || p.tipo || '—'))}</span><b>${fmt(p.qtd)}</b></li>`).join('');
    const mini = (arr, mapa) => (arr || []).slice(0, 6).map(x => `<li><span>${esc(mapa ? (mapa[x.nome] || x.nome) : x.nome)}</span><b>${fmt(x.qtd)}</b></li>`).join('') || '<li><span>—</span></li>';
    box.innerHTML = `
      <div class="aovivo__num">
        <small><i></i>No site agora</small>
        <b>${fmt(d.online)}</b>
        <span>${d.online === 1 ? 'pessoa' : 'pessoas'} lendo neste momento</span>
        <span>${fmt(d.ultimos30)} nos últimos 30 minutos</span>
        <span>Pico de hoje: <b>${fmt(d.pico_hoje || 0)}</b>${d.recorde ? ` · Recorde: <b>${fmt(d.recorde.maximo)}</b> em ${diaBR(d.recorde.dia)}` : ''}</span>
      </div>
      <div class="aovivo__cols">
        <div><h3>O que estão lendo</h3><ul class="aovivo__lista">${pags || '<li><span>Ninguém no momento</span></li>'}</ul></div>
        <div><h3>De onde vieram</h3><ul class="aovivo__lista">${mini(d.origens, ORIGEM)}</ul></div>
        <div><h3>Cidade · aparelho</h3><ul class="aovivo__lista">${mini(d.cidades)}${mini(d.dispositivos, APARELHO)}</ul></div>
      </div>`;
  }

  /* ---------- gráficos ---------- */
  function grafDias(serie) {
    const W = 760, H = 190, base = 165, n = serie.length;
    if (!n) return '<p class="empty" style="padding:8px 0">Sem dados ainda.</p>';
    const max = Math.max(1, ...serie.map(x => x.pv));
    const larg = W / n, w = Math.max(2, larg * 0.36), rot = n <= 10 ? 1 : n <= 31 ? 5 : 15;
    const cols = serie.map((x, i) => {
      const cx = i * larg + larg / 2, ha = x.vis / max * (base - 12), hb = x.pv / max * (base - 12);
      return `<rect x="${cx - w - 1}" y="${base - ha}" width="${w}" height="${ha}" rx="2" fill="#FF5D0A"><title>${diaBR(x.dia)}: ${x.vis} visitantes</title></rect>
        <rect x="${cx + 1}" y="${base - hb}" width="${w}" height="${hb}" rx="2" fill="#FBB931"><title>${diaBR(x.dia)}: ${x.pv} páginas vistas</title></rect>
        ${i % rot === 0 || i === n - 1 ? `<text x="${cx}" y="${base + 16}" text-anchor="middle">${diaBR(x.dia)}</text>` : ''}`;
    }).join('');
    return `<svg class="grafico" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Visitantes e páginas por dia">
      <line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="currentColor" stroke-opacity=".15"/>${cols}<text x="4" y="10">${fmt(max)}</text></svg>
      <div class="legenda"><span><i style="background:#FF5D0A"></i>Visitantes únicos</span><span><i style="background:#FBB931"></i>Páginas vistas</span></div>`;
  }
  function grafHoras(porHora) {
    const m = new Map((porHora || []).map(x => [x.hora, x.pv]));
    const v = Array.from({ length: 24 }, (_, h) => m.get(h) || 0), max = Math.max(1, ...v);
    const W = 760, base = 150, larg = W / 24;
    return `<svg class="grafico" viewBox="0 0 ${W} 175" preserveAspectRatio="none" role="img" aria-label="Acessos por hora do dia">
      ${v.map((x, h) => `<rect x="${h * larg + 3}" y="${base - x / max * (base - 10)}" width="${larg - 6}" height="${x / max * (base - 10)}" rx="2" fill="#FF5D0A"><title>${h}h: ${x} páginas</title></rect>${h % 3 === 0 ? `<text x="${h * larg + larg / 2}" y="${base + 16}" text-anchor="middle">${h}h</text>` : ''}`).join('')}
    </svg><div class="legenda"><span>Horário do Acre. Use para escolher quando publicar e quando vender destaque.</span></div>`;
  }

  /* ---------- histórico ---------- */
  const desdeDe = n => new Date(diaAcre(Date.now() - (n - 1) * 864e5) + 'T00:00:00-05:00').toISOString();
  async function historico() {
    const box = $('[data-aud]'); box.innerHTML = '<p class="empty">Carregando…</p>';
    let d;
    try { d = await api.audiencia(desdeDe(dias)); ultimo = d; }
    catch (e) { box.innerHTML = `<p class="empty">${esc(/audiencia|function/i.test(e.message) ? 'A contagem de audiência ainda não foi ativada no banco (falta rodar o arquivo supabase/05-audiencia.sql).' : e.message)}</p>`; return; }
    const cel = (d.dispositivos || []).find(x => x.nome === 'celular');
    const totSess = (d.dispositivos || []).reduce((a, x) => a + x.qtd, 0);
    const acre = (d.estados || []).find(x => /^acre$/i.test(x.nome));
    const totEst = (d.estados || []).reduce((a, x) => a + x.qtd, 0);
    box.innerHTML = `
      <div class="kpis">
        ${kpi('Visitantes únicos', fmt(d.visitantes), dias > 1 ? `média de ${fmt(Math.round(d.visitantes / dias))} por dia (sem repetir)` : 'hoje')}
        ${kpi('Páginas vistas', fmt(d.pageviews), `${fmt(d.paginas_sessao)} páginas por visita`)}
        ${kpi('Visitas (sessões)', fmt(d.sessoes), `${pct(d.novos, d.visitantes)}% de visitantes novos`)}
        ${kpi('Tempo médio por visita', tempo(d.duracao), `${Math.round((d.rejeicao || 0) * 100)}% saíram logo (rejeição)`)}
        ${kpi('Pico de pessoas ao mesmo tempo', fmt(d.pico ? d.pico.maximo : 0), d.pico ? `em ${diaBR(d.pico.dia)}` : '')}
        ${kpi('Leitores no celular', pct(cel ? cel.qtd : 0, totSess) + '%', 'das visitas')}
        ${kpi('Público do Acre', pct(acre ? acre.qtd : 0, totEst) + '%', 'dos visitantes com local identificado')}
        ${kpi('Matérias mais lidas', fmt((d.top || []).reduce((a, x) => a + x.pv, 0)), 'leituras somadas do top 10')}
      </div>
      <div class="dash__grid">
        ${card('Visitantes e páginas por dia', grafDias(d.por_dia || []), 'dash__full')}
        ${card('Horários de maior audiência', grafHoras(d.por_hora), 'dash__full')}
        ${card('De onde vêm os leitores', barras(lista(d.origens, x => ORIGEM[x.nome] || x.nome), d.origens[0] ? d.origens[0].qtd : 0))}
        ${card('Aparelhos', barras(lista(d.dispositivos, x => APARELHO[x.nome] || x.nome), d.dispositivos[0] ? d.dispositivos[0].qtd : 0))}
        ${card('Cidades (visitantes)', barras(lista(d.cidades, nomeCidade), d.cidades[0] ? d.cidades[0].qtd : 0))}
        ${card('Estados (visitantes)', barras(lista(d.estados, x => x.nome), d.estados[0] ? d.estados[0].qtd : 0))}
        ${card('Matérias mais lidas', (d.top || []).length ? `<div class="p-tabela"><table><thead><tr><th>#</th><th>Matéria</th><th>Leitores</th><th>Leituras</th></tr></thead><tbody>${d.top.map((n, i) => `<tr><td>${i + 1}</td><td>${esc(n.titulo)}</td><td>${fmt(n.vis)}</td><td><b>${fmt(n.pv)}</b></td></tr>`).join('')}</tbody></table></div>` : '<p class="empty" style="padding:8px 0">Sem leituras ainda.</p>', 'dash__full')}
        ${card('Editorias mais lidas', barras(lista(d.editorias, x => x.nome || 'Sem editoria'), d.editorias[0] ? d.editorias[0].qtd : 0))}
      </div>
      <p class="nota-dash">Contagem detalhada ativa desde ${d.inicio_contagem ? util.dataHora(d.inicio_contagem) : 'agora'}. Cada navegador recebe um código aleatório (sem IP e sem dados pessoais); cidade e estado são aproximados pela rede. Robôs de busca não entram na conta.</p>`;
  }

  /* ---------- mídia kit (últimos 30 dias, pronto para imprimir/salvar em PDF) ---------- */
  async function midiaKit() {
    const janela = window.open('', '_blank');
    if (!janela) return alert('O navegador bloqueou a janela. Permita pop-ups para este site e tente de novo.');
    janela.document.write('<p style="font-family:sans-serif;padding:40px">Montando o mídia kit…</p>');
    let d, b = {};
    try { [d, b] = await Promise.all([api.audiencia(desdeDe(30)), api.blocos().catch(() => ({}))]); }
    catch (e) { janela.document.body.innerHTML = `<p style="font-family:sans-serif;padding:40px">${esc(e.message)}</p>`; return; }
    const s = b.site || {};
    const totSess = (d.dispositivos || []).reduce((a, x) => a + x.qtd, 0);
    const totEst = (d.estados || []).reduce((a, x) => a + x.qtd, 0);
    const totOri = (d.origens || []).reduce((a, x) => a + x.qtd, 0);
    const p = (arr, nome, tot, n = 5) => (arr || []).slice(0, n).map(x => `<li><span>${esc(nome(x))}</span><b>${pct(x.qtd, tot)}%</b></li>`).join('');
    const horas = (d.por_hora || []).slice().sort((a, b) => b.pv - a.pv).slice(0, 3).map(x => `${x.hora}h`).join(', ');
    const contato = [s.whatsapp_redacao && `WhatsApp ${esc(s.whatsapp_redacao)}`, s.email_redacao && esc(s.email_redacao), s.instagram && esc(s.instagram.replace(/^https?:\/\/(www\.)?/, ''))].filter(Boolean).join(' · ');
    const inicio = diaAcre(desdeDe(30)), fim = diaAcre(Date.now());
    janela.document.open();
    janela.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Mídia kit Origem 68 — ${fim}</title>
<link href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700&family=Outfit:wght@700;800&display=swap" rel="stylesheet">
<style>
  @page { size: A4; margin: 12mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: Onest, Arial, sans-serif; color: #17100C; background: #fff; }
  .capa { background: #0D0806; color: #FFF6EA; border-radius: 22px; padding: 34px 36px; position: relative; overflow: hidden; }
  .capa::after { content: ""; position: absolute; right: -80px; top: -80px; width: 320px; height: 320px; border-radius: 50%; background: radial-gradient(circle, rgba(255,93,10,.55), rgba(13,8,6,0) 70%); }
  .logo { font: 800 40px Outfit, sans-serif; letter-spacing: -1px; } .logo b { background: linear-gradient(90deg,#FF5D0A,#F88F22); -webkit-background-clip: text; color: transparent; }
  .capa h1 { font: 800 30px/1.1 Outfit, sans-serif; margin: 18px 0 6px; max-width: 520px; }
  .capa p { margin: 0; color: rgba(255,246,234,.78); font-size: 14px; }
  .nums { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 18px 0; }
  .num { border: 1px solid #eadfd3; border-radius: 16px; padding: 16px 18px; }
  .num b { display: block; font: 800 34px Outfit, sans-serif; letter-spacing: -1px; color: #FF5D0A; }
  .num span { font-size: 12.5px; color: #4A3B31; }
  h2 { font: 800 18px Outfit, sans-serif; margin: 22px 0 10px; }
  .cols { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
  .box { border: 1px solid #eadfd3; border-radius: 16px; padding: 14px 16px; }
  .box h3 { font-size: 11px; letter-spacing: .1em; text-transform: uppercase; color: #8A776A; margin: 0 0 8px; }
  ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; font-size: 13px; }
  li { display: flex; justify-content: space-between; gap: 8px; } li span { color: #4A3B31; }
  .formatos { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 13px; }
  .formatos div { background: #FAF5EE; border-radius: 12px; padding: 12px 14px; } .formatos b { display: block; margin-bottom: 2px; }
  .rodape { margin-top: 22px; padding-top: 12px; border-top: 2px solid #FF5D0A; display: flex; justify-content: space-between; font-size: 12px; color: #4A3B31; gap: 12px; flex-wrap: wrap; }
  .imprimir { position: fixed; right: 18px; bottom: 18px; background: #FF5D0A; color: #fff; border: 0; border-radius: 999px; padding: 12px 20px; font: 700 14px Onest, sans-serif; cursor: pointer; }
  @media print { .imprimir { display: none; } }
</style></head><body>
<div class="capa">
  <div class="logo">ORIGEM<b>68</b></div>
  <h1>O portal de notícias do Acre, lido no celular, todos os dias.</h1>
  <p>Mídia kit · audiência de ${diaBR(inicio)}/${inicio.slice(0, 4)} a ${diaBR(fim)}/${fim.slice(0, 4)} (últimos 30 dias) · dados medidos pelo próprio portal</p>
</div>
<div class="nums">
  <div class="num"><b>${fmt(d.visitantes)}</b><span>leitores únicos no mês</span></div>
  <div class="num"><b>${fmt(d.pageviews)}</b><span>páginas vistas no mês</span></div>
  <div class="num"><b>${fmt(Math.round(d.visitantes / 30))}</b><span>leitores por dia, em média</span></div>
  <div class="num"><b>${fmt(d.pico ? d.pico.maximo : 0)}</b><span>pessoas ao mesmo tempo no pico</span></div>
  <div class="num"><b>${tempo(d.duracao)}</b><span>tempo médio por visita</span></div>
  <div class="num"><b>${fmt(d.paginas_sessao)}</b><span>páginas por visita</span></div>
</div>
<h2>Quem é o leitor</h2>
<div class="cols">
  <div class="box"><h3>Onde mora</h3><ul>${p(d.estados, x => x.nome, totEst, 3)}${p(d.cidades, nomeCidade, (d.cidades || []).reduce((a, x) => a + x.qtd, 0), 4)}</ul></div>
  <div class="box"><h3>Como chega</h3><ul>${p(d.origens, x => ORIGEM[x.nome] || x.nome, totOri, 6)}</ul></div>
  <div class="box"><h3>Como lê</h3><ul>${p(d.dispositivos, x => APARELHO[x.nome] || x.nome, totSess, 3)}${horas ? `<li><span>Horários de pico</span><b>${horas}</b></li>` : ''}</ul></div>
</div>
<h2>O que ele lê</h2>
<div class="box"><ul>${(d.editorias || []).slice(0, 6).map(x => `<li><span>${esc(x.nome || 'Outras')}</span><b>${fmt(x.qtd)} leituras</b></li>`).join('') || '<li><span>—</span></li>'}</ul></div>
<h2>Formatos para a sua marca</h2>
<div class="formatos">
  <div><b>Banner na capa</b>Primeira coisa que o leitor vê ao abrir o portal.</div>
  <div><b>Banner nas matérias</b>Dentro das notícias, onde o leitor passa mais tempo.</div>
  <div><b>Conteúdo patrocinado</b>Matéria sobre a sua empresa, com a linguagem do portal.</div>
  <div><b>Ofertas e redes</b>Destaque na vitrine de ofertas, no Instagram e no canal do Telegram.</div>
</div>
<div class="rodape"><span><b>Origem 68</b> · Tamanhos e valores: origem68.pages.dev/anuncie</span><span>${contato || 'Fale com a redação para valores e disponibilidade.'}</span></div>
<button class="imprimir" onclick="print()">Salvar em PDF / imprimir</button>
</body></html>`);
    janela.document.close();
  }

  /* ---------- abrir/fechar a aba ---------- */
  function abrir() {
    aoVivo(); historico();
    clearInterval(timer);
    timer = setInterval(() => { if ($('[data-aba-view="audiencia"]').hidden || document.hidden) return; aoVivo(); }, 15000);
  }
  $('[data-abas]').addEventListener('click', e => { const b = e.target.closest('[data-aba]'); if (!b) return; if (b.dataset.aba === 'audiencia') abrir(); else clearInterval(timer); });
  $('[data-aud-periodo]').addEventListener('click', e => {
    const b = e.target.closest('[data-aud-dias]'); if (!b) return;
    dias = +b.dataset.audDias; $$('[data-aud-dias]').forEach(x => x.classList.toggle('is-on', x === b)); historico();
  });
  $('[data-aud-kit]').addEventListener('click', midiaKit);
})();

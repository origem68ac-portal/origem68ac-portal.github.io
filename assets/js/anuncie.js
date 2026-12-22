/* Origem 68 — manual do anunciante: tamanhos, gabaritos e valores (os valores vêm do painel → Anúncios) */
(async function () {
  const { util } = window.O68, F = window.O68Formatos, esc = util.esc;
  const $ = s => document.querySelector(s);
  document.body.classList.remove('is-loading');
  /* ---------- gabarito: PNG no tamanho certo, com a margem segura marcada ---------- */
  function gabarito(f, lado) {
    const a = f[lado], w = a[0] * f.x, h = a[1] * f.x, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d'), min = Math.min(w, h), mg = Math.round(min * .06), [top, base] = f.segura || [mg, mg];
    c.fillStyle = '#FFF6EA'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,93,10,.16)'; c.fillRect(0, 0, w, top); c.fillRect(0, h - base, w, base); c.fillRect(0, top, mg, h - top - base); c.fillRect(w - mg, top, mg, h - top - base);
    c.strokeStyle = '#FF5D0A'; c.lineWidth = Math.max(2, min / 200); c.setLineDash([min / 30, min / 45]); c.strokeRect(mg, top, w - 2 * mg, h - top - base);
    c.setLineDash([]); c.strokeRect(c.lineWidth / 2, c.lineWidth / 2, w - c.lineWidth, h - c.lineWidth);
    c.fillStyle = '#17100C'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const linhas = [[`${w} × ${h} px`, 1, 800], [`Origem 68 · ${f.nome}`, .5, 600], ['Textos e logo dentro da linha tracejada', .42, 500]];
    let tam = Math.min((h - top - base) / 4.2, w / 9);
    linhas.forEach(([x, k, p]) => { c.font = `${p} ${tam * k}px Onest, Arial, sans-serif`; const l = c.measureText(x).width; if (l > w - 4 * mg) tam *= (w - 4 * mg) / l; });
    let y = top + (h - top - base) / 2 - tam * .75;
    linhas.forEach(([x, k, p]) => { c.font = `${p} ${tam * k}px Onest, Arial, sans-serif`; c.fillText(x, w / 2, y); y += tam * (k === 1 ? 1 : .7); });
    return cv;
  }
  window.O68Gabarito = gabarito;
  document.addEventListener('click', e => {
    const bt = e.target.closest('[data-gab]'); if (!bt) return;
    const f = F.lista.find(x => x.id === bt.dataset.gab), cv = gabarito(f, bt.dataset.lado);
    cv.toBlob(bl => { const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = `gabarito-origem68-${f.id}-${cv.width}x${cv.height}.png`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); });
  });
  $('[data-an-pdf]').addEventListener('click', () => window.print());

  // os tamanhos aparecem na hora; os valores entram quando o banco responde (se ele não responder, fica "Sob consulta")
  let b = {}, t = {}, itens = {}, s = {}, pronto = false;
  desenharTudo();
  b = (await Promise.race([window.O68.blocos, new Promise(r => setTimeout(r, 12000))])) || {};
  t = b.anuncie || {}; itens = t.itens || {}; s = b.site || {}; pronto = true;
  desenharTudo();
  if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); }

  function desenharTudo() {
  const visiveis = F.lista.filter(f => (itens[f.id] || {}).mostrar !== 'nao');
  const arq = (a, x) => F.tam([a[0] * x, a[1] * x]);

  /* ---------- tabela de valores ---------- */
  $('[data-an="tabela"]').innerHTML = F.grupos.map(g => {
    const l = visiveis.filter(f => f.g === g.id); if (!l.length) return '';
    return `<div class="an-tab"><table><thead><tr><th>${esc(g.nome)}</th><th>Tamanho</th>${g.un.map(u => `<th class="an-num">Por ${u}</th>`).join('')}</tr></thead><tbody>${l.map(f => {
      const v = g.un.map((_, i) => F.preco((itens[f.id] || {})['v' + (i + 1)]));
      const cels = v.some(Boolean) ? v.map((x, i) => `<td class="an-num" data-t="Por ${g.un[i]}"><b>${esc(x || '—')}</b></td>`).join('') : `<td class="an-num an-cons" colspan="${v.length}">${pronto ? 'Sob consulta' : '…'}</td>`;
      return `<tr><td><a href="#f-${f.id}">${esc(f.nome)}</a></td><td data-t="Tamanho">${F.tam(f.d)}${f.m ? `<small>celular ${F.tam(f.m)}</small>` : ''}</td>${cels}</tr>`;
    }).join('')}</tbody></table></div>`;
  }).join('');
  if (t.condicoes) { $('[data-an="condicoes"]').innerHTML = esc(t.condicoes).replace(/\n/g, '<br>'); $('[data-an-cond]').hidden = false; }

  /* ---------- guia de cada formato, com o desenho em proporção ---------- */
  const desenho = (a, rotulo, k) => { return `<figure><div class="an-forma" style="width:${Math.round(a[0] * k)}px;aspect-ratio:${a[0]}/${a[1]}"></div><figcaption>${rotulo}<b>${F.tam(a)}</b></figcaption></figure>`; };
  $('[data-an="guia"]').innerHTML = F.grupos.map(g => {
    const l = visiveis.filter(f => f.g === g.id); if (!l.length) return '';
    const escala = f => Math.min(300 / Math.max(f.d[0], f.m ? f.m[0] : 0), 170 / Math.max(f.d[1], f.m ? f.m[1] : 0)); // computador e celular na mesma escala
    return `<h3 class="an-grupo">${esc(g.nome)}</h3><div class="an-cards">${l.map(f => `<article class="an-card" id="f-${f.id}">
      <h4>${esc(f.nome)}</h4><p>${esc(f.onde)}</p>
      <div class="an-formas">${desenho(f.d, f.m ? 'Computador' : f.g === 'site' ? 'Computador e celular' : 'Imagem', escala(f))}${f.m ? desenho(f.m, 'Celular', escala(f)) : ''}</div>
      <p class="an-arq">${f.x > 1 ? `Envie o arquivo em <b>${arq(f.d, f.x)}</b>${f.m ? ` e <b>${arq(f.m, f.x)}</b>` : ''} pixels, o dobro do espaço, para ficar nítido.` : `Envie o arquivo em <b>${F.tam(f.d)}</b> pixels.`}${f.segura ? ` Deixe livres ${f.segura[0]} px no alto e ${f.segura[1]} px embaixo: o Instagram cobre essas áreas.` : ''}</p>
      <div class="an-btns"><button type="button" class="btn btn--ghost btn--sm" data-gab="${f.id}" data-lado="d">Baixar gabarito${f.m ? ' computador' : ''}</button>${f.m ? `<button type="button" class="btn btn--ghost btn--sm" data-gab="${f.id}" data-lado="m">Baixar gabarito celular</button>` : ''}</div>
    </article>`).join('')}</div>`;
  }).join('');

  /* ---------- contato ---------- */
  const zap = String(t.whatsapp || s.whatsapp_redacao || '').replace(/\D/g, ''), email = String(t.email || s.email_redacao || '').trim();
  const msg = encodeURIComponent('Olá! Vi o manual do anunciante e quero anunciar no Origem 68.');
  const links = [];
  if (zap.length >= 10) links.push([`https://wa.me/${zap.length <= 11 ? '55' + zap : zap}?text=${msg}`, 'Falar no WhatsApp']);
  if (/^\S+@\S+\.\S+$/.test(email)) links.push([`mailto:${email}?subject=${encodeURIComponent('Quero anunciar no Origem 68')}`, email]);
  const ig = util.linkSeguro(s.instagram); if (ig) links.push([ig, 'Chamar no Instagram']);
  $('[data-an="contato"]').innerHTML = links.map(([h, x], i) => `<a class="btn ${i ? 'btn--ghost' : 'btn--primary'}" href="${esc(h)}" target="_blank" rel="noopener">${esc(x)}</a>`).join('');
  $('[data-an-contato]').hidden = !links.length;
  if (links.length) { const c = $('[data-an-topo]'); c.href = links[0][0]; c.textContent = 'Quero anunciar'; c.hidden = false; }

  }
})();

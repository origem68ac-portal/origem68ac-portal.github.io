/* Origem 68 — formatos de publicidade: usados no manual do anunciante (anuncie.html) e na tabela de preços do painel */
window.O68Formatos = {
  grupos: [
    { id: 'site', nome: 'Banners no site', un: ['semana', 'mês'] },
    { id: 'conteudo', nome: 'Conteúdo e redes', un: ['publicação'] }
  ],
  // d: computador · m: celular (largura × altura no site) · x: quantas vezes maior deve ser o arquivo
  lista: [
    { id: 'topo', g: 'site', nome: 'Topo das páginas', onde: 'Primeiro banner da capa e de todas as matérias.', d: [970, 90], m: [320, 100], x: 2, sug: [150, 500] },
    { id: 'meio-capa', g: 'site', nome: 'Meio da capa', onde: 'O maior espaço do site, entre as notícias da capa.', d: [970, 250], m: [300, 250], x: 2, sug: [130, 450] },
    { id: 'lateral-ultimas', g: 'site', nome: 'Capa, ao lado das Últimas', onde: 'Na coluna das notícias mais recentes.', d: [300, 250], x: 2, sug: [90, 300] },
    { id: 'antes-newsletter', g: 'site', nome: 'Capa, antes do boletim', onde: 'Faixa na parte final da capa.', d: [970, 90], m: [320, 100], x: 2, sug: [60, 200] },
    { id: 'dentro-materia', g: 'site', nome: 'Dentro da matéria', onde: 'No meio do texto, depois do 2º parágrafo de todas as matérias.', d: [300, 250], x: 2, sug: [120, 400] },
    { id: 'lateral-materia', g: 'site', nome: 'Lateral da matéria', onde: 'Banner alto ao lado do texto de todas as matérias.', d: [300, 600], m: [300, 250], x: 2, sug: [100, 350] },
    { id: 'fim-materia', g: 'site', nome: 'Fim da matéria', onde: 'Faixa logo depois do texto de todas as matérias.', d: [970, 90], m: [320, 100], x: 2, sug: [60, 200] },
    { id: 'publi', g: 'conteudo', nome: 'Matéria patrocinada', onde: 'Texto sobre a sua empresa no site, com foto, link e aviso de conteúdo patrocinado.', d: [1600, 900], x: 1, sug: [250] },
    { id: 'ig-feed', g: 'conteudo', nome: 'Post no feed do Instagram', onde: 'Publicação no perfil @portalorigem68.', d: [1080, 1350], x: 1, sug: [100] },
    { id: 'ig-stories', g: 'conteudo', nome: 'Story no Instagram', onde: 'Fica 24 horas nos stories do @portalorigem68.', d: [1080, 1920], x: 1, segura: [250, 340], sug: [50] },
    { id: 'telegram', g: 'conteudo', nome: 'Aviso no canal do Telegram', onde: 'Imagem com texto e link para os inscritos do canal.', d: [1280, 720], x: 1, sug: [50] }
  ],
  tam: a => `${a[0]} × ${a[1]}`,
  // "150" ou "1.250,50" vira R$; qualquer outro texto ("a combinar") aparece como foi escrito
  preco(v) {
    const s = String(v == null ? '' : v).trim(); if (!s) return '';
    const limpo = s.replace(/^R\$\s*/i, '');
    if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+([.,]\d{1,2})?$/.test(limpo)) return s;
    const n = /,/.test(limpo) || /^\d{1,3}(\.\d{3})+$/.test(limpo) ? +limpo.replace(/\./g, '').replace(',', '.') : +limpo;
    return 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  }
};

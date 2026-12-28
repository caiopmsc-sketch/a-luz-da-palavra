/* À Luz da Palavra — Diácono Günther. Tudo o que a pessoa escreve fica guardado somente neste aparelho. */
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('#conteudo');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const DIAS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const NIVEIS = { basico: 'Básico', intermediario: 'Intermediário', avancado: 'Avançado' };
const MODOS = [['leitura', 'Leitura bíblica', 3], ['p3', 'Palavra de 3 min', 3], ['p5', 'Palavra de 5 min', 5], ['p10', 'Palavra de até 10 min', 10], ['s15', 'Pregação de 15 min', 15], ['s30', 'Pregação de 30 min', 30], ['s45', 'Pregação de até 45 min', 45]];
const MODO = Object.fromEntries(MODOS.map(m => [m[0], { nome: m[1], min: m[2] }]));

/* ---------- dados pessoais ---------- */
const CHAVE = 'luz-da-palavra-1';
const VAZIO = { v: 1, tema: '', fonte: 1, notas: [], favs: [], hist: [], lic: {}, regs: [], plano: {}, grifos: {}, pulp: { pf: 26, claro: false, som: false } };
let D = { ...VAZIO };
try { D = { ...VAZIO, ...JSON.parse(localStorage.getItem(CHAVE) || '{}') }; } catch { }
D.pulp = { ...VAZIO.pulp, ...D.pulp };
function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(D)); return true; } catch { avisar('Não foi possível guardar neste aparelho. Verifique o espaço ou a navegação anônima.'); return false; } }
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const hoje = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dataBr = s => /^\d{4}-\d\d-\d\d/.test(s || '') ? s.slice(0, 10).split('-').reverse().join('/') : '';
const diaDoAno = () => { const a = new Date(); return Math.floor((Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) - Date.UTC(a.getFullYear(), 0, 0)) / 864e5); };

/* ---------- conteúdo ---------- */
let C, TEMA = {}, MOD = {}, LIV = {}, CAT = {};
const BIB = {}, pend = {};
async function baixar(u) { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }
async function livro(ab) {
  if (BIB[ab]) return BIB[ab];
  const g = LIV[ab].g; pend[g] ??= baixar(`dados/biblia-${g}.json`).catch(e => { delete pend[g]; throw e; });
  Object.assign(BIB, await pend[g]); return BIB[ab];
}

/* ---------- referências bíblicas ---------- */
let RX, NOME2AB;
const UMCAP = new Set(['Ob', 'Fm', '2Jo', '3Jo', 'Jd']);
function montarRx() {
  NOME2AB = { Salmo: 'Sl' }; C.livros.forEach(l => { NOME2AB[l.ab] = l.ab; NOME2AB[l.nome] = l.ab; });
  RX = '(' + Object.keys(NOME2AB).sort((a, b) => b.length - a.length).join('|') + ')\\s(\\d+)(?:\\.(\\d+)(?:-| a )(\\d+)\\.(\\d+)|\\.(\\d+(?:[-,]\\d+)*))?(?!\\d)';
}
function lerRef(s) {
  const m = new RegExp('^' + RX + '$').exec(s.trim()); if (!m) return null;
  let ab = NOME2AB[m[1]], cap = +m[2], vs = m[6] || '', ate = null;
  if (m[3]) { vs = m[3] + '-999'; ate = [+m[4], +m[5]]; }
  if (UMCAP.has(ab) && !vs) { vs = String(cap); cap = 1; }
  return { ab, cap, vs, ate };
}
const numeros = (vs, max) => { const o = []; if (!vs) { for (let i = 1; i <= max; i++) o.push(i); return o; } vs.split(',').forEach(p => { const [a, b] = p.split('-').map(Number); for (let i = a; i <= Math.min(b || a, max); i++) o.push(i); }); return o; };
async function versos(ref) {
  const r = typeof ref === 'string' ? lerRef(ref) : ref; if (!r) return [];
  const L = await livro(r.ab), out = [], faixa = r.ate ? r.ate[0] : r.cap;
  for (let c = r.cap; c <= faixa; c++) { const v = L[c - 1].v, q = c === r.cap ? r.vs : '', lim = r.ate && c === r.ate[0] ? r.ate[1] : v.length; numeros(q, lim).forEach(n => v[n - 1] && out.push([c, n, v[n - 1]])); }
  return out;
}
async function passagem(ref, semRotulo) {
  const v = await versos(ref); let c0 = v[0]?.[0];
  return `<div class="passagem">${semRotulo ? '' : `<span class="r">${esc(porExtenso(ref))}</span>`}${v.map(([c, n, t]) => `<sup>${c !== c0 ? (c0 = c, c + '.') : ''}${n}</sup>${esc(t)}`).join(' ')}</div>`;
}
function porExtenso(s) { const r = lerRef(s); if (!r) return s; return (r.ab === 'Sl' ? 'Salmo' : LIV[r.ab].nome) + s.trim().slice(s.trim().indexOf(' ', /^\d /.test(s) ? 2 : 0)).replace(/^ (\d+)$/, ' $1'); }
function falado(s) { // com a preposição: "em Mateus, capítulo 7, versículos 24 a 27"
  const r = lerRef(s); if (!r) return 'em ' + s; const nome = LIV[r.ab].nome, o = /^([123]) (.*)/.exec(nome), ord = ['', 'primeir', 'segund', 'terceir']; let n = 'em ' + nome;
  if (o) n = /Samuel|Reis|Crônicas/.test(o[2]) ? `no ${ord[o[1]]}o livro de ${o[2]}` : `na ${ord[o[1]]}a carta ${/Pedro|João/.test(o[2]) ? 'de' : /Timóteo/.test(o[2]) ? 'a' : 'aos'} ${o[2]}`;
  if (r.ab === 'Sl') n = 'no Salmo ' + r.cap;
  const v = r.ate ? `do versículo ${parseInt(r.vs)} até o capítulo ${r.ate[0]}, versículo ${r.ate[1]}` : r.vs ? (/[-,]/.test(r.vs) ? 'versículos ' + r.vs.replace('-', ' a ') : 'versículo ' + r.vs) : '';
  return n + (r.ab === 'Sl' ? '' : `, capítulo ${r.cap}`) + (v ? ', ' + v : '');
}
function ligar(html) { // recebe texto já escapado
  const um = new RegExp('(^|[^\\wÀ-ú])' + RX, 'g');
  let out = '', p = 0, m;
  while ((m = um.exec(html))) {
    const ini = m.index + m[1].length, txt = m[0].slice(m[1].length);
    if (m[2] === 'Os' && !/\./.test(txt)) continue;
    out += html.slice(p, ini) + `<button type="button" class="ref" data-ref="${txt}">${txt}</button>`; p = ini + txt.length;
    const ab = NOME2AB[m[2]]; let k;
    while ((k = /^(\s*;\s*)(\d+\.\d+(?:[-,]\d+)*)/.exec(html.slice(p)))) { out += k[1] + `<button type="button" class="ref" data-ref="${ab} ${k[2]}">${k[2]}</button>`; p += k[0].length; }
    um.lastIndex = p;
  }
  return out + html.slice(p);
}
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
function frases(t, doc) {
  const g = D.grifos[doc] || [];
  return String(t).replace(/([.!?]["”)]*)\s+(?=["“(]?[A-ZÀ-Ú0-9])/g, '$1\u0001').split('\u0001').map(s => { const k = hash(s); return `<span class="f${g.includes(k) ? ' g' : ''}" data-k="${k}">${ligar(esc(s))}</span>`; }).join(' ');
}

/* ---------- composição das mensagens por tempo ---------- */
function compor(t, modo) {
  const E = []; const et = (tt, min, ...b) => E.push({ t: tt, min, b: b.filter(Boolean) });
  const p = x => ({ k: 'p', x }), bib = r => ({ k: 'biblia', r }), sub = (h, x, r, ler) => ({ k: 'sub', h, x, r, ler });
  const anuncio = `Convido a igreja a abrir a Bíblia ${falado(t.R)}.`;
  const curta = t.S.split(/(?<!\d)[.!?]\s/)[0].replace(/[.!?]?$/, '.');
  if (modo === 'leitura') {
    et('Anúncio do texto', .5, p('A paz do Senhor, irmãos. ' + anuncio));
    et('Leitura', 1.5, bib(t.R));
    et('Ensinamento central', .5, { k: 'central', x: t.C });
    et('Aplicação', .5, p(t.A));
  } else if (modo === 'p3') {
    et('Saudação', .5, p(curta), p(anuncio)); et('Leitura', .5, bib(t.R)); et('Introdução', .5, p(t.I));
    et(t.D[0][0], 1, p(t.D[0][1])); et('Conclusão', .5, p(t.Z));
  } else if (modo === 'p5') {
    et('Saudação', .5, p(t.S)); et('Leitura', .5, bib(t.R)); et('Introdução', .75, p(t.I));
    t.D.slice(0, 2).forEach((d, i) => et(`${i + 1}. ${d[0]}`, 1, p(d[1]))); et('Aplicação para a igreja', .5, p(t.U)); et('Conclusão', .75, p(t.Z));
  } else if (modo === 'p10') {
    et('Saudação', .5, p(t.S)); et('Leitura', 1, bib(t.R)); et('Introdução', 1, p(t.I)); et('Entendendo o texto', 1, p(t.H), p(t.E));
    t.D.forEach((d, i) => et(`${i + 1}. ${d[0]}`, 1.25, p(d[1]))); et('Um olhar mais fundo', 1, p(t.P[0].M));
    et('Aplicação para a igreja', .75, p(t.U)); et('Reflexão final', .5, { k: 'central', x: t.F }); et('Conclusão', .5, p(t.Z));
  } else {
    const n = +modo.slice(1), m = { 15: [1, 1.5, 0, 3.5, 1.25, .75], 30: [1.5, 2.5, 2.5, 6.5, 2.5, 1.5], 45: [2, 3, 5, 9.5, 4, 2.5] }[n];
    et('Leitura do texto', m[0], p(anuncio), bib(t.R)); et('Introdução', m[1], p(t.N));
    if (n > 15) et('Contexto histórico e cultural', m[2], p(t.H), p(t.K), n === 45 && { k: 'rot', h: 'Explicação do texto', x: t.E });
    t.P.forEach((q, i) => et(`${i + 1}. ${q.t}`, m[3],
      ...q.s.slice(0, n === 15 ? 1 : 3).map((s, j) => sub(n === 15 ? s[0] : `${i + 1}.${j + 1} ${s[0]}`, s[1], s[2], n === 45)),
      { k: 'rot', h: 'Aprofundamento', x: q.M }, { k: 'il', x: q.L }, { k: 'ap', x: q.W },
      n === 45 && { k: 'ampliar', r: t.X.split(';').map(s => s.trim()).filter((_, j) => j % 3 === i) }, q.V && { k: 'tr', x: q.V }));
    et('Conclusão', m[4], n > 15 && { k: 'central', x: t.C }, p(t.Q)); et('Oração final', m[5], p(t.B));
  }
  return E;
}
function comporLicao(l) {
  return [{ t: 'Objetivo e texto-chave', min: 3, b: [{ k: 'p', x: l.O }, { k: 'biblia', r: l.V }] }, ...l.M.map(m => ({ t: m[0], min: 5, b: [{ k: 'p', x: m[1] }] })), { t: 'Perguntas para a classe', min: 6, b: l.Q.map(q => ({ k: 'perg', h: q[0], x: q[1] })) }, { t: 'Tarefa', min: 1, b: [{ k: 'p', x: l.A }] }];
}
function comporNota(n) {
  const partes = []; let a = { t: n.titulo || 'Minha mensagem', b: [] };
  n.texto.split(/\n/).forEach(l => { if (/^#\s*/.test(l)) { if (a.b.length || partes.length) partes.push(a); a = { t: l.replace(/^#+\s*/, ''), b: [] }; } else if (l.trim()) a.b.push({ k: 'p', x: l.trim() }); });
  partes.push(a); const min = (+n.min || 10) / partes.length; partes.forEach(x => x.min = min); return partes;
}
async function pintar(b, doc) {
  const F = x => frases(x, doc);
  switch (b.k) {
    case 'p': return `<p>${F(b.x)}</p>`;
    case 'biblia': return passagem(b.r);
    case 'central': return `<div class="central">${F(b.x)}</div>`;
    case 'sub': return `<div class="sub"><h3>${esc(b.h)}</h3><p>${F(b.x)}</p>${b.ler ? await passagem(b.r) : `<p class="fraco">Texto de apoio: ${ligar(esc(b.r))}</p>`}</div>`;
    case 'rot': return `<div class="sub"><span class="rot">${esc(b.h)}</span><p>${F(b.x)}</p></div>`;
    case 'il': return `<div class="ilus"><span class="rot">Ilustração</span>${F(b.x)}</div>`;
    case 'ap': return `<div class="apl"><span class="rot">Aplicação</span>${F(b.x)}</div>`;
    case 'tr': return `<p class="trans"><span class="rot">Transição</span>${F(b.x)}</p>`;
    case 'perg': return `<div class="sub"><h3>${esc(b.h)}</h3><p>${F(b.x)}</p></div>`;
    case 'ampliar': return b.r.length ? `<div class="sub"><span class="rot">Para ampliar, leia com a igreja</span>${(await Promise.all(b.r.map(r => passagem(r)))).join('')}</div>` : '';
  }
  return '';
}
const palavras = async secs => { let n = 0; for (const s of secs) for (const b of s.b) { if (b.x) n += b.x.split(/\s+/).length; if (b.k === 'biblia' || b.ler || b.k === 'ampliar') for (const r of [].concat(b.r)) n += (await versos(r)).reduce((a, v) => a + v[2].split(/\s+/).length, 0); } return n; };
const mm = x => x >= 1 ? `${String(Math.floor(x))}${x % 1 ? ' min ' + Math.round(x % 1 * 60) + ' s' : ' min'}` : Math.round(x * 60) + ' s';

/* ---------- peças de interface ---------- */
let avT; function avisar(t) { const a = $('#aviso'); a.textContent = t; a.hidden = false; clearTimeout(avT); avT = setTimeout(() => a.hidden = true, 3200); }
let focoAntes; function folha(t, html) { focoAntes ??= document.activeElement; $('#folha-t').textContent = t; $('#folha-c').innerHTML = html; $('#folha').hidden = false; $('#folha-c').scrollTop = 0; $('#folha-x').focus(); }
function fecharFolha() { $('#folha').hidden = true; focoAntes?.focus?.(); focoAntes = null; }
$('#folha-x').onclick = fecharFolha; $('.folha-fundo').onclick = fecharFolha;
const ic = { fav: '<svg viewBox="0 0 24 24"><path d="M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0 1 12 7.300 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z"/></svg>', pul: '<svg viewBox="0 0 24 24"><path d="M5 7h14l-2 6H7zM9.500 13v7M14.500 13v7M7 20h10M12 7V3"/></svg>', nota: '<svg viewBox="0 0 24 24"><path d="M5 20l1-4L16.500 5.500l3 3L9 19z"/></svg>', marca: '<svg viewBox="0 0 24 24"><path d="M4 20h16M7 15l8.500-9 3.500 3.300-8.500 9H7z"/></svg>', x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>', play: '<svg viewBox="0 0 24 24"><path d="M8 5l12 7-12 7z"/></svg>', seta: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>' };
const cartaoTema = (t, modo, extra = '') => `<li><a class="cartao" href="#/tema/${t.id}${modo ? '/' + modo : ''}"><h3>${esc(t.T)}</h3><span class="ref-t">${esc(porExtenso(t.R))}</span>${extra}</a></li>`;
const ehFav = id => D.favs.some(f => f.id === id);
function trocarFav(id, titulo, href) { if (ehFav(id)) { D.favs = D.favs.filter(f => f.id !== id); avisar('Retirado dos favoritos'); } else { D.favs.unshift({ id, titulo, href }); avisar('Guardado nos favoritos'); } salvar(); return ehFav(id); }
function historiar(titulo, href) { D.hist = [{ titulo, href, em: new Date().toISOString() }, ...D.hist.filter(h => h.href !== href)].slice(0, 60); salvar(); }
const feitas = () => Object.keys(D.lic).length;
const proxLicao = () => { for (const n of Object.keys(NIVEIS)) for (const m of C.escola) if (!D.lic[m.id + '/' + n]) return [m, m.licoes.find(l => l.n === n)]; return null; };
function temaDoDia(d = new Date().getDay(), n = diaDoAno()) { const c = ['evangelistico', 'familia', 'ensino', 'oracao', 'vitoria', 'missoes', 'jovens'][d]; let L = C.temas.filter(t => t.cat === c); if (d === 1 && n % 2) L = C.temas.filter(t => t.cat === 'gratidao'); if (d === 6 && n % 2) L = C.temas.filter(t => t.cat === 'obreiros'); return L[Math.floor(n / 7) % L.length]; }

/* ---------- telas ---------- */
const TELA = {};
TELA.inicio = () => {
  const t = temaDoDia(), pl = proxLicao(), u = D.hist[0], s = D.plano[new Date().getDay()] || [];
  return { n: 'inicio', html: `<section class="capa"><img src="icone.svg" alt=""><h1>À Luz da Palavra</h1><p class="q">Diácono Günther</p><p class="s">Estudos Bíblicos e Preparação Ministerial</p>
<a class="chamado" href="#/chamado">${ic.pul}<span><b>Fui chamado para dar uma palavra</b>Escolha o culto e o tempo; o preparo já vem pronto.</span></a></section>
<section class="bloco"><div class="cab"><h2>Estudo de hoje</h2><span class="fraco">${DIAS[new Date().getDay()]}</span></div><ul class="lista">
<li><a class="cartao" href="#/tema/${t.id}/leitura"><h3>${esc(t.T)}</h3><span class="ref-t">${esc(porExtenso(t.R))}</span><p>${esc(t.C)}</p></a></li>
${pl ? `<li><a class="cartao" href="#/licao/${pl[0].id}/${pl[1].n}"><span class="fraco">Próxima lição da escola · ${NIVEIS[pl[1].n]}</span><h3>${esc(pl[1].T)}</h3><span class="fraco">${esc(pl[0].nome)}</span></a></li>` : ''}
${u ? `<li><a class="cartao" href="${esc(u.href)}"><span class="fraco">Continuar de onde parou</span><h3>${esc(u.titulo)}</h3></a></li>` : ''}</ul></section>
${s.length ? `<section class="bloco"><div class="cab"><h2>Meu plano para hoje</h2><a href="#/plano">Ver semana</a></div><div class="cartao">${s.map((x, i) => tarefa(x, new Date().getDay(), i)).join('')}</div></section>` : ''}
<section class="bloco"><div class="cab"><h2>Tipos de culto</h2><a href="#/cultos">Ver todos</a></div>${gradeCats()}</section>
<section class="bloco"><div class="cab"><h2>Escola bíblica</h2><a href="#/escola">Abrir</a></div><a class="cartao" href="#/escola"><h3>16 módulos, do básico ao avançado</h3><div class="prog"><i style="width:${feitas() / 48 * 100}%"></i></div><p class="fraco">${feitas()} de 48 lições concluídas</p></a></section>
<section class="bloco"><div class="cab"><h2>Meu espaço</h2></div><ul class="grade">${[['notas', 'Caderno', 'Anotações e mensagens suas'], ['favoritos', 'Favoritos', 'O que você guardou'], ['registros', 'Pregações', 'Onde e quando ministrou'], ['plano', 'Semana', 'Seu planejamento']].map(a => `<li><a class="cartao" href="#/${a[0]}"><h3>${a[1]}</h3><span class="fraco">${a[2]}</span></a></li>`).join('')}</ul></section>
<p class="fraco bloco"><a href="#/sobre">Sobre o aplicativo, tradução bíblica e como instalar</a></p>` };
};
const gradeCats = (pre = '#/culto/', suf = '') => `<ul class="grade">${C.cats.map(c => `<li><a class="cartao" href="${pre}${c.id}${suf}"><h3>${esc(c.nome)}</h3><span class="fraco">${esc(c.sub)}</span></a></li>`).join('')}</ul>`;
TELA.cultos = () => ({ n: 'cultos', t: 'Cultos', html: `<h1>Tipos de culto</h1><p class="fraco">Cada tipo tem cinco temas. Cada tema traz leitura, palavra de até 10 minutos e pregação de até 45.</p>${gradeCats()}` });
TELA.culto = id => { const c = CAT[id]; if (!c) return null; const L = C.temas.filter(t => t.cat === id); return { n: 'cultos', t: c.nome, html: `<h1>${esc(c.nome)}</h1><p class="fraco">${esc(c.sub)}</p><ul class="lista">${L.map(t => cartaoTema(t, '', `<p>${esc(t.C)}</p>${jaMinistrou(t)}`)).join('')}</ul><div class="acoes"><a class="bt o" href="#/chamado/${id}">Preparar agora por tempo</a></div>` }; };
const jaMinistrou = t => { const r = D.regs.filter(r => r.tema === t.id).sort((a, b) => b.data.localeCompare(a.data))[0]; return r ? `<p class="feito">Você já ministrou em ${dataBr(r.data)}</p>` : ''; };
TELA.chamado = (cat, modo) => {
  const c = CAT[cat], m = MODO[modo];
  let L = c && m ? C.temas.filter(t => t.cat === cat) : [];
  const usados = t => D.regs.filter(r => r.tema === t.id).length;
  L = L.map((t, i) => [t, (i - diaDoAno() % 5 + 5) % 5 + usados(t) * 10]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  return { n: 'inicio', t: 'Fui chamado', html: `<h1>Fui chamado para dar uma palavra</h1><p class="fraco">Respire e ore. Em dois toques você tem o texto e o roteiro.</p>
<section class="bloco"><h2>1. Que culto é?</h2><div class="chips" role="group" aria-label="Tipo de culto">${C.cats.map(x => `<button class="chip" data-ir="#/chamado/${x.id}/${modo || ''}" aria-pressed="${x.id === cat}">${esc(x.nome)}</button>`).join('')}</div></section>
<section class="bloco"><h2>2. Quanto tempo?</h2><div class="chips" role="group" aria-label="Tempo">${MODOS.map(x => `<button class="chip" data-ir="#/chamado/${cat || '-'}/${x[0]}" aria-pressed="${x[0] === modo}">${x[1]}</button>`).join('')}</div></section>
<section class="bloco" id="sug">${L.length ? `<h2>3. Escolha o tema</h2><p class="fraco">Para ${esc(c.nome.toLowerCase())}, ${esc(m.nome.toLowerCase())}. Os temas que você já ministrou ficam no fim.</p><ul class="lista">${L.map((t, i) => `<li class="cartao"><span class="fraco">${i ? '' : 'Sugestão para hoje'}</span><h3>${esc(t.T)}</h3><span class="ref-t">${esc(porExtenso(t.R))}</span><p>${esc(t.C)}</p>${jaMinistrou(t)}<div class="acoes" style="margin-bottom:0"><a class="bt p" href="#/tema/${t.id}/${modo}">Preparar</a><button class="bt" data-pulpito="${t.id}/${modo}">${ic.pul}Púlpito</button></div></li>`).join('')}</ul>
<div class="nota"><b>Preparo em cinco minutos</b><ol><li>Ore e peça direção.</li><li>Leia o texto bíblico em voz alta uma vez.</li><li>Decore o ensinamento central.</li><li>Troque um exemplo por algo que a sua igreja conhece.</li><li>Abra o modo púlpito e confira o tempo.</li></ol></div>` : `<p class="fraco">${c || m ? 'Falta escolher ' + (c ? 'o tempo.' : 'o tipo de culto.') : 'Escolha o culto e o tempo para ver as sugestões.'}</p>`}</section>` };
};
TELA.tema = async (id, modo = 'leitura') => {
  const t = TEMA[id]; if (!t || !MODO[modo]) return null;
  const secs = compor(t, modo), M = MODO[modo], serm = modo[0] === 's', n = await palavras(secs), corr = Math.max(1, Math.round(n / 125));
  const corpo = (await Promise.all(secs.map(async s => `<section class="etapa"><header><h2>${esc(s.t)}</h2><span class="min">${mm(s.min)}</span></header><div class="leit">${(await Promise.all(s.b.map(b => pintar(b, id)))).join('')}</div></section>`))).join('');
  historiar(t.T, `#/tema/${id}/${modo}`);
  return { n: 'cultos', t: t.T, doc: id, html: `<p class="fraco"><a href="#/culto/${t.cat}">${esc(CAT[t.cat].nome)}</a></p><h1>${esc(t.T)}</h1><p class="ref-t">${ligar(esc(porExtenso(t.R)))}${serm ? ` · Mensagem ${esc(t.Y.toLowerCase())}` : ''}</p>
<div class="trilho" role="group" aria-label="Tempo disponível">${MODOS.map(x => `<button class="chip" data-troca="#/tema/${id}/${x[0]}" aria-pressed="${x[0] === modo}">${x[1]}</button>`).join('')}</div>
<div class="acoes"><button class="bt p" data-pulpito="${id}/${modo}">${ic.pul}Modo púlpito</button>${botoes(id, t.T, `#/tema/${id}/${modo}`)}</div>
${serm ? `<div class="nota"><b>Objetivo</b><br>${esc(t.O)}</div>` : ''}
${modo === 'leitura' ? '' : `<p class="fraco">Roteiro para ${M.min} minutos. Lido sem pausas, o texto escrito ocupa cerca de ${corr} min; ${corr > M.min ? 'a passagem deste tema é longa: se o tempo apertar, resuma a história em poucas frases e leia só os versículos principais.' : corr < M.min * .75 ? 'o restante fica para pausas, exemplos da sua igreja e participação do povo.' : 'conte também com as pausas.'}</p>`}
${corpo}
<section class="etapa"><h2>Para estudar antes</h2>
<details${modo === 'leitura' ? ' open' : ''}><summary>Contexto histórico</summary><div class="leit"><p>${frases(t.H, id)}</p></div></details>
<details${modo === 'leitura' ? ' open' : ''}><summary>Explicação do texto</summary><div class="leit"><p>${frases(t.E, id)}</p></div></details>
<details><summary>Referências complementares</summary><div>${(await Promise.all(t.X.split(';').map(r => passagem(r.trim())))).join('')}</div></details></section>
${relacionados(t)}` };
};
const botoes = (id, titulo, href) => `<button class="bt" data-fav="${esc(id)}" data-titulo="${esc(titulo)}" data-href="${esc(href)}" aria-pressed="${ehFav(id)}">${ic.fav}Favorito</button><button class="bt" data-marcar aria-pressed="false">${ic.marca}Destacar</button><button class="bt" data-anotar="${esc(titulo)}" data-href="${esc(href)}">${ic.nota}Anotar</button><button class="bt" data-mais="${esc(titulo)}" data-href="${esc(href)}">Mais opções</button>`;
function relacionados(t) { const g = t.G.split(',').map(x => norm(x.trim())); const L = C.temas.filter(o => o !== t).map(o => [o, o.G.split(',').filter(x => g.includes(norm(x.trim()))).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 3); return L.length ? `<section class="etapa nao-imprime"><h2>Temas próximos</h2><ul class="lista">${L.map(x => cartaoTema(x[0])).join('')}</ul></section>` : ''; }

TELA.escola = nivel => {
  return { n: 'escola', t: 'Escola bíblica', html: `<h1>Escola bíblica</h1><p class="fraco">Dezesseis módulos. Cada um tem três lições, apostila em PDF e videoaulas de professores conhecidos.</p><div class="cartao"><b>${feitas()} de 48 lições concluídas</b><div class="prog"><i style="width:${feitas() / 48 * 100}%"></i></div></div>
<div class="chips" role="group" aria-label="Nível"><button class="chip" data-troca="#/escola" aria-pressed="${!NIVEIS[nivel]}">Por módulo</button>${Object.entries(NIVEIS).map(([k, v]) => `<button class="chip" data-troca="#/escola/${k}" aria-pressed="${k === nivel}">${v}</button>`).join('')}</div>
<ul class="lista">${C.escola.map((m, i) => { if (NIVEIS[nivel]) { const l = m.licoes.find(l => l.n === nivel); return `<li><a class="cartao" href="#/licao/${m.id}/${nivel}"><span class="fraco">${i + 1}. ${esc(m.nome)}</span><h3>${esc(l.T)}</h3>${D.lic[m.id + '/' + nivel] ? '<span class="feito">Concluída</span>' : ''}</a></li>`; } const f = m.licoes.filter(l => D.lic[m.id + '/' + l.n]).length; return `<li><a class="cartao" href="#/modulo/${m.id}"><h3>${i + 1}. ${esc(m.nome)}</h3><p class="fraco">${esc(m.sub)}</p><div class="prog"><i style="width:${f / 3 * 100}%"></i></div><span class="fraco">${f} de 3 lições</span></a></li>`; }).join('')}</ul>` };
};
TELA.modulo = id => {
  const m = MOD[id]; if (!m) return null; const i = C.escola.indexOf(m);
  return { n: 'escola', t: m.nome, html: `<p class="fraco"><a href="#/escola">Escola bíblica</a> · Módulo ${i + 1}</p><h1>${esc(m.nome)}</h1><p>${esc(m.obj)}</p>
<ul class="lista">${m.licoes.map(l => `<li><a class="cartao" href="#/licao/${id}/${l.n}"><span class="fraco">${NIVEIS[l.n]}</span><h3>${esc(l.T)}</h3><p>${esc(l.O)}</p>${D.lic[id + '/' + l.n] ? '<span class="feito">Concluída</span>' : ''}</a></li>`).join('')}</ul>
<div class="acoes"><a class="bt o" href="pdf/apostila-${String(i + 1).padStart(2, '0')}-${id}.pdf" target="_blank" rel="noopener">Abrir apostila em PDF</a><a class="bt" href="pdf/apostila-${String(i + 1).padStart(2, '0')}-${id}.pdf" download>Baixar</a></div>
${m.nota ? `<div class="nota"><b>Diferenças entre tradições</b><br>${ligar(esc(m.nota))}</div>` : ''}
<section class="etapa"><h2>Videoaulas</h2><p class="fraco">Os vídeos ficam no YouTube e precisam de internet. As opiniões são dos professores.</p><ul class="lista">${m.videos.map(videoHtml).join('')}</ul></section>
<div class="passa">${i ? `<a class="bt" href="#/modulo/${C.escola[i - 1].id}">Módulo anterior</a>` : '<span></span>'}${i < 15 ? `<a class="bt" href="#/modulo/${C.escola[i + 1].id}">Próximo módulo</a>` : ''}</div>` };
};
const videoHtml = v => `<li class="cartao video"><button class="mini" data-video="${v[0]}" aria-label="Assistir: ${esc(v[2])}"><img src="https://i.ytimg.com/vi/${v[0]}/mqdefault.jpg" alt="" loading="lazy">${ic.play}</button><div><h3>${esc(v[2])}</h3><span class="fraco">${esc(v[1])}</span><br><a class="fraco" href="https://www.youtube.com/watch?v=${v[0]}" target="_blank" rel="noopener">Abrir no YouTube</a></div></li>`;
TELA.licao = async (mid, n) => {
  const m = MOD[mid], l = m?.licoes.find(l => l.n === n); if (!l) return null; const doc = `${mid}/${n}`, ns = Object.keys(NIVEIS), i = ns.indexOf(n), href = `#/licao/${doc}`;
  historiar(`${m.nome}: ${l.T}`, href);
  return { n: 'escola', t: l.T, doc, html: `<p class="fraco"><a href="#/modulo/${mid}">${esc(m.nome)}</a> · Nível ${NIVEIS[n].toLowerCase()}</p><h1>${esc(l.T)}</h1><div class="nota"><b>Objetivo</b><br>${esc(l.O)}</div>
<div class="acoes"><button class="bt p" data-pulpito="licao/${doc}">${ic.pul}Ensinar no púlpito</button>${botoes('licao/' + doc, l.T, href)}</div>
<section class="etapa"><h2>Texto-chave</h2>${await passagem(l.V)}<p class="fraco">Leia também: ${ligar(esc(l.R))}</p></section>
${l.M.map(s => `<section class="etapa"><h2>${esc(s[0])}</h2><div class="leit"><p>${frases(s[1], doc)}</p></div></section>`).join('')}
${m.nota ? `<details><summary>Diferenças entre tradições neste assunto</summary><div><p>${ligar(esc(m.nota))}</p></div></details>` : ''}
<section class="etapa"><h2>Para fixar</h2><p class="fraco">Responda antes de abrir.</p>${l.Q.map(q => `<details><summary>${esc(q[0])}</summary><div>${ligar(esc(q[1]))}</div></details>`).join('')}</section>
<section class="etapa"><h2>Tarefa</h2><p>${ligar(esc(l.A))}</p></section>
<div class="acoes"><button class="bt o" data-concluir="${doc}" aria-pressed="${!!D.lic[doc]}">${D.lic[doc] ? 'Lição concluída' : 'Marcar como concluída'}</button></div>
<div class="passa">${i ? `<a class="bt" href="#/licao/${mid}/${ns[i - 1]}">${NIVEIS[ns[i - 1]]}</a>` : '<span></span>'}${i < 2 ? `<a class="bt" href="#/licao/${mid}/${ns[i + 1]}">${NIVEIS[ns[i + 1]]}</a>` : `<a class="bt" href="#/modulo/${mid}">Voltar ao módulo</a>`}</div>` };
};

TELA.biblia = async (ab, cap, vs) => {
  if (!ab) { const g = (a, b) => `<ul class="grade">${C.livros.slice(a, b).map(l => `<li><a class="cartao" href="#/biblia/${l.ab}">${esc(l.nome)}</a></li>`).join('')}</ul>`; return { n: 'biblia', t: 'Bíblia', html: `<h1>Bíblia</h1><p class="fraco">Tradução Bíblia Livre. Funciona sem internet depois do primeiro acesso.</p><form class="linha" data-form="irref"><input name="r" aria-label="Referência" placeholder="Ex.: Jo 3.16 ou Salmo 23" style="flex:1" autocomplete="off"><button class="bt p">Abrir</button></form><section class="bloco"><h2>Antigo Testamento</h2>${g(0, 39)}</section><section class="bloco"><h2>Novo Testamento</h2>${g(39)}</section>` }; }
  const l = LIV[ab]; if (!l) return null;
  if (!cap) return { n: 'biblia', t: l.nome, html: `<h1>${esc(l.nome)}</h1><p class="fraco">Escolha o capítulo.</p><div class="caps">${Array.from({ length: l.caps }, (_, i) => `<a href="#/biblia/${ab}/${i + 1}">${i + 1}</a>`).join('')}</div>` };
  const c = +cap; if (!(c >= 1 && c <= l.caps)) return null; const L = await livro(ab), alvo = new Set(vs ? numeros(vs, L[c - 1].v.length) : []), i = C.livros.indexOf(l);
  const ant = c > 1 ? [ab, c - 1] : i ? [C.livros[i - 1].ab, C.livros[i - 1].caps] : 0, prox = c < l.caps ? [ab, c + 1] : i < 65 ? [C.livros[i + 1].ab, 1] : 0;
  historiar(nomeCap(l, c), `#/biblia/${ab}/${c}`);
  return { n: 'biblia', t: nomeCap(l, c), alvo: '.v.alvo', html: `<p class="fraco"><a href="#/biblia/${ab}">${esc(l.nome)}</a></p><h1>${esc(nomeCap(l, c))}</h1>${L[c - 1].d ? `<p class="fraco"><i>${esc(L[c - 1].d)}</i></p>` : ''}<div class="biblia">${L[c - 1].v.map((t, k) => t ? `<span class="v${alvo.has(k + 1) ? ' alvo' : ''}" data-v="${ab} ${c}.${k + 1}" tabindex="0" role="button"><sup>${k + 1}</sup>${esc(t)}</span> ` : '').join('')}</div><p class="fraco">Toque em um versículo para copiar, guardar ou anotar.</p>${estudosDoCap(ab, c)}<div class="passa">${ant ? `<a class="bt" href="#/biblia/${ant.join('/')}">Anterior</a>` : '<span></span>'}${prox ? `<a class="bt" href="#/biblia/${prox.join('/')}">Próximo</a>` : ''}</div>` };
};
function estudosDoCap(ab, c) { const L = C.temas.filter(t => { const r = lerRef(t.R); return r.ab === ab && r.cap === c; }); return L.length ? `<section class="etapa"><h2>Estudos neste capítulo</h2><ul class="lista">${L.map(t => cartaoTema(t)).join('')}</ul></section>` : ''; }

/* ---------- busca ---------- */
let IDX;
function indice() {
  if (IDX) return IDX; IDX = [];
  C.temas.forEach(t => IDX.push({ o: t, tipo: CAT[t.cat].nome, tt: t.T, href: `#/tema/${t.id}/leitura`, sub: porExtenso(t.R), alto: norm(t.T + ' ' + t.G + ' ' + t.R + ' ' + porExtenso(t.R) + ' ' + CAT[t.cat].nome), baixo: norm([t.C, t.H, t.E, t.A, t.X, t.I, t.O, t.N, t.K, ...t.D.flat(), ...t.P.flatMap(p => [p.t, ...p.s.flat(), p.M])].join(' ')) }));
  C.escola.forEach(m => { m.licoes.forEach(l => IDX.push({ o: l, tipo: `Escola · ${NIVEIS[l.n]}`, tt: l.T, sub: m.nome, href: `#/licao/${m.id}/${l.n}`, alto: norm(l.T + ' ' + m.nome + ' ' + l.R + ' ' + l.V), baixo: norm(l.O + ' ' + l.M.flat().join(' ')) })); m.videos.forEach(v => IDX.push({ tipo: 'Videoaula', tt: v[2], sub: v[1], href: `#/modulo/${m.id}`, alto: norm(v[2] + ' ' + v[1]), baixo: '' })); });
  return IDX;
}
function citadas(x) { // referências bíblicas citadas em cada estudo, calculadas uma vez
  if (x.refs) return x.refs; const o = x.o; if (!o) return x.refs = [];
  const txt = JSON.stringify(o), rx = new RegExp('(?:^|[^\\wÀ-ú])(' + RX + ')((?:\\s*;\\s*\\d+\\.\\d+(?:[-,]\\d+)*)*)', 'g'); let m; x.refs = [];
  const por = s => { const r = lerRef(s); if (r) x.refs.push([r.ab, r.cap, r.ate ? r.ate[0] : r.cap, r.ate || !r.vs ? [] : numeros(r.vs, 200)]); };
  while ((m = rx.exec(txt))) { if (m[2] === 'Os' && !/\./.test(m[1])) continue; por(m[1]); (m[8].match(/\d+\.\d+(?:[-,]\d+)*/g) || []).forEach(k => por(m[2] + ' ' + k)); rx.lastIndex--; }
  return x.refs;
}
const nomeCap = (l, c) => (l.ab === 'Sl' ? 'Salmo' : l.nome) + ' ' + c;
function acharRef(q) {
  const m = /^\s*([1-3]?)\s*([A-Za-zÀ-ú]+)\.?\s*(\d+)?(?:\s*[:.,]\s*(\d+(?:\s*[-,]\s*\d+)*))?\s*$/.exec(q); if (!m) return null;
  const a = norm(m[1] + m[2]); const l = C.livros.find(l => m[1] + m[2] === l.ab) || C.livros.find(l => norm(l.ab) === a && l.ab !== 'Jó' || norm(l.nome).replace(/ /g, '') === a) || (a === 'salmo' ? LIV.Sl : a.length >= 3 && C.livros.find(l => norm(l.nome).replace(/ /g, '').startsWith(a)));
  if (!l || !m[3]) return null; let cap = +m[3], vs = (m[4] || '').replace(/\s/g, ''); if (UMCAP.has(l.ab) && !vs && cap > 1) { vs = String(cap); cap = 1; }
  return cap >= 1 && cap <= l.caps ? { l, cap, vs } : null;
}
function buscar(q) {
  const r = acharRef(q), T = norm(q).split(/\s+/).filter(x => x.length > 1); let html = '';
  if (r) { const rot = nomeCap(r.l, r.cap) + (r.vs ? '.' + r.vs : ''); html += `<a class="cartao" href="#/biblia/${r.l.ab}/${r.cap}${r.vs ? '/' + r.vs : ''}"><span class="fraco">Abrir na Bíblia</span><h3>${esc(rot)}</h3></a>`; const n = parseInt(r.vs) || 0, acha = v => indice().filter(x => citadas(x).some(c => c[0] === r.l.ab && r.cap >= c[1] && r.cap <= c[2] && (!v || !c[3].length || c[3].includes(v)))); let L = acha(n), rt = rot; if (n && !L.length) { L = acha(0); rt = nomeCap(r.l, r.cap); } return html + lista(L, `Estudos que citam ${rt}`, 40); }
  if (!T.length) return '';
  const pts = indice().map(x => [x, T.reduce((s, w) => s + (x.alto.includes(w) ? 5 : x.baixo.includes(w) ? 1 : -99), 0)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  return lista(pts, `${pts.length} ${pts.length === 1 ? 'resultado' : 'resultados'}`, 30) + `<div class="acoes"><button class="bt" data-nabiblia="${esc(q)}">Procurar “${esc(q)}” na Bíblia</button></div><div id="nab"></div>`;
  function lista(L, tit, max) { return `<section class="bloco"><h2>${esc(tit)}</h2>${L.length ? `<ul class="lista">${L.slice(0, max).map(x => `<li><a class="cartao" href="${x.href}"><span class="fraco">${esc(x.tipo)}</span><h3>${esc(x.tt)}</h3><span class="ref-t">${esc(x.sub)}</span></a></li>`).join('')}</ul>` : '<p class="fraco">Nada encontrado nos estudos. Tente uma palavra mais simples, como “perdão” ou “fé”.</p>'}</section>`; }
}
async function naBiblia(q) {
  const T = norm(q).split(/\s+/).filter(Boolean), out = []; let n = 0; if (!T.length) return '';
  await Promise.all([1, 2, 3, 4, 5].map(g => livro(C.livros.find(l => l.g === g).ab)));
  const rx = T.map(w => new RegExp('(^|[^a-z])' + w.replace(/[^a-z0-9]/g, '\\$&')));
  for (const l of C.livros) BIB[l.ab].forEach((c, i) => c.v.forEach((v, k) => { const s = norm(v); if (rx.every(r => r.test(s))) { n++; if (out.length < 80) out.push(`<li><a class="cartao" href="#/biblia/${l.ab}/${i + 1}/${k + 1}"><span class="ref-t">${esc(nomeCap(l, i + 1))}.${k + 1}</span><p>${esc(v)}</p></a></li>`); } }));
  return `<h2>${n} ${n === 1 ? 'versículo' : 'versículos'}${n > 80 ? ' (mostrando 80)' : ''}</h2><ul class="lista">${out.join('')}</ul>`;
}
TELA.busca = (q = '') => ({ n: '', t: 'Buscar', html: `<h1>Buscar</h1><input id="q" type="search" value="${esc(q)}" placeholder="Tema, palavra ou referência" aria-label="Buscar" autocomplete="off" enterkeyhint="search"><p class="fraco">Exemplos: perdão, diácono, Rm 8.28, Salmo 23.</p><div id="res">${q ? buscar(q) : ''}</div>`, depois() { const i = $('#q'); if (!q) i.focus(); let tm; i.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { const v = i.value.trim(); $('#res').innerHTML = v ? buscar(v) : ''; history.replaceState(history.state, '', '#/busca' + (v ? '/' + encodeURIComponent(v) : '')); }, 180); }; i.onkeydown = e => { if (e.key === 'Enter') i.blur(); }; } });

/* ---------- meu espaço ---------- */
TELA.meu = () => ({ n: 'meu', t: 'Meu espaço', html: `<h1>Meu espaço</h1><p class="fraco">Tudo aqui fica guardado somente neste aparelho. Ninguém mais vê.</p><div class="numeros"><div class="cartao"><b>${feitas()}</b>lições feitas</div><div class="cartao"><b>${D.regs.length}</b>pregações</div><div class="cartao"><b>${D.notas.length}</b>anotações</div></div>
<ul class="lista bloco">${[['notas', 'Caderno de anotações', 'Escreva estudos e mensagens suas e leve-as ao púlpito'], ['favoritos', 'Favoritos', `${D.favs.length} guardados`], ['registros', 'Pregações realizadas', 'Data, local, tema e observações'], ['plano', 'Planejamento semanal', 'Monte a sua semana ou peça uma sugestão'], ['progresso', 'Progresso na escola', `${feitas()} de 48 lições`], ['historico', 'Histórico', 'O que você abriu por último'], ['ajustes', 'Ajustes e cópia de segurança', 'Letra, tema, exportar e importar'], ['sobre', 'Sobre o aplicativo', 'Tradução, posição doutrinária e instalação']].map(a => `<li><a class="cartao" href="#/${a[0]}"><h3>${a[1]}</h3><span class="fraco">${a[2]}</span></a></li>`).join('')}</ul>` });
TELA.notas = () => ({ n: 'meu', t: 'Caderno', html: `<h1>Caderno de anotações</h1><div class="acoes"><a class="bt p" href="#/nota/nova">Nova anotação</a></div>${D.notas.length ? `<ul class="lista">${D.notas.map(n => `<li><a class="cartao" href="#/nota/${n.id}"><h3>${esc(n.titulo || 'Sem título')}</h3><p>${esc(n.texto.slice(0, 140))}${n.texto.length > 140 ? '…' : ''}</p><span class="fraco">${dataBr(n.em)}</span></a></li>`).join('')}</ul>` : '<p>O caderno está vazio. Toque em “Anotar” em qualquer estudo ou crie aqui uma mensagem sua.</p>'}` });
let RASC = null;
TELA.nota = id => {
  let n = D.notas.find(x => x.id === id); if (!n) { if (id !== 'nova') return null; n = { id: '', titulo: RASC?.titulo || '', texto: RASC?.texto || '', href: RASC?.href || '', min: 10 }; }
  RASC = null;
  return { n: 'meu', t: 'Anotação', html: `<h1>${n.id ? 'Anotação' : 'Nova anotação'}</h1>${n.href ? `<p class="fraco"><a href="${esc(n.href)}">Abrir o estudo ligado a esta anotação</a></p>` : ''}<form data-form="nota" data-id="${n.id}" data-href="${esc(n.href || '')}"><label for="nt">Título</label><input id="nt" name="titulo" value="${esc(n.titulo)}" maxlength="140"><label for="nx">Texto</label><textarea id="nx" name="texto" style="min-height:45vh">${esc(n.texto)}</textarea><p class="fraco">Para usar no púlpito, comece uma linha com # para abrir um novo tópico.</p><label for="nm">Minutos no púlpito</label><input id="nm" name="min" type="number" inputmode="numeric" min="1" max="120" value="${+n.min || 10}"><div class="acoes"><button class="bt p">Salvar</button>${n.id ? `<button type="button" class="bt" data-pulpito="nota/${n.id}">${ic.pul}Púlpito</button><button type="button" class="bt perigo" data-apagar="notas/${n.id}">Apagar</button>` : ''}</div></form>` };
};
TELA.favoritos = () => ({ n: 'meu', t: 'Favoritos', html: `<h1>Favoritos</h1>${D.favs.length ? `<ul class="lista">${D.favs.map(f => `<li class="cartao linha"><a style="flex:1" href="${esc(f.href)}">${esc(f.titulo)}</a><button class="ib" data-desfav="${esc(f.id)}" aria-label="Retirar">${ic.x}</button></li>`).join('')}</ul>` : '<p>Nada guardado ainda. Toque em “Favorito” em um estudo ou em um versículo da Bíblia.</p>'}` });
TELA.historico = () => ({ n: 'meu', t: 'Histórico', html: `<h1>Histórico</h1>${D.hist.length ? `<ul class="lista">${D.hist.map(h => `<li><a class="cartao" href="${esc(h.href)}">${esc(h.titulo)}<br><span class="fraco">${dataBr(hoje(new Date(h.em)))}${/tema\/[^/]+\/(\w+)/.test(h.href) ? ' · ' + (MODO[/tema\/[^/]+\/(\w+)/.exec(h.href)[1]]?.nome || '') : ''}</span></a></li>`).join('')}</ul><div class="acoes"><button class="bt perigo" data-limparhist>Limpar histórico</button></div>` : '<p>O que você abrir aparecerá aqui.</p>'}` });
TELA.progresso = () => ({ n: 'meu', t: 'Progresso', html: `<h1>Progresso na escola</h1><div class="cartao"><b>${feitas()} de 48 lições (${Math.round(feitas() / 48 * 100)}%)</b><div class="prog"><i style="width:${feitas() / 48 * 100}%"></i></div></div>${Object.entries(NIVEIS).map(([k, v]) => { const q = C.escola.filter(m => D.lic[m.id + '/' + k]).length; return `<section class="bloco"><div class="cab"><h2>${v}</h2><span class="fraco">${q} de 16</span></div><div class="chips">${C.escola.map(m => `<a class="bt" style="font-size:.85rem" aria-pressed="${!!D.lic[m.id + '/' + k]}" href="#/licao/${m.id}/${k}">${D.lic[m.id + '/' + k] ? '✓ ' : ''}${esc(m.nome)}</a>`).join('')}</div></section>`; }).join('')}` });
TELA.registros = () => ({ n: 'meu', t: 'Pregações', html: `<h1>Pregações realizadas</h1><div class="acoes"><a class="bt p" href="#/registro/novo">Registrar pregação</a></div>${D.regs.length ? `<ul class="lista">${[...D.regs].sort((a, b) => b.data.localeCompare(a.data)).map(r => `<li><a class="cartao" href="#/registro/${r.id}"><span class="fraco">${dataBr(r.data)}${r.local ? ' · ' + esc(r.local) : ''}</span><h3>${esc(r.titulo)}</h3><span class="ref-t">${esc(r.ref || '')}</span>${r.obs ? `<p>${esc(r.obs)}</p>` : ''}</a></li>`).join('')}</ul>` : '<p>Registre onde e quando ministrou. Assim você não repete a mesma palavra no mesmo lugar.</p>'}` });
TELA.registro = (id, tema, modo) => {
  let r = D.regs.find(x => x.id === id); const t = TEMA[tema]; if (!r) { if (id !== 'novo') return null; r = { id: '', data: hoje(), titulo: t?.T || '', ref: t ? porExtenso(t.R) : '', cat: t?.cat || '', min: MODO[modo]?.min || '', local: '', obs: '', tema: t?.id || '' }; }
  return { n: 'meu', t: 'Registro', html: `<h1>${r.id ? 'Pregação' : 'Registrar pregação'}</h1><form data-form="reg" data-id="${r.id}" data-tema="${esc(r.tema || '')}"><label for="rt">Tema</label><input id="rt" name="titulo" required maxlength="160" value="${esc(r.titulo)}"><div class="duas"><div><label for="rd">Data</label><input id="rd" name="data" type="date" required value="${esc(r.data)}"></div><div><label for="rm">Minutos</label><input id="rm" name="min" type="number" inputmode="numeric" min="1" max="180" value="${esc(r.min)}"></div></div><label for="rr">Texto bíblico</label><input id="rr" name="ref" value="${esc(r.ref)}"><label for="rc">Tipo de culto</label><select id="rc" name="cat"><option value="">Outro</option>${C.cats.map(c => `<option value="${c.id}"${c.id === r.cat ? ' selected' : ''}>${esc(c.nome)}</option>`).join('')}</select><label for="rl">Igreja ou local</label><input id="rl" name="local" value="${esc(r.local)}"><label for="ro">Observações</label><textarea id="ro" name="obs">${esc(r.obs)}</textarea><div class="acoes"><button class="bt p">Salvar</button>${r.id ? `<button type="button" class="bt perigo" data-apagar="regs/${r.id}">Apagar</button>` : ''}</div></form>` };
};
const tarefa = (x, d, i) => `<div class="tarefa${x.ok ? ' ok' : ''}"><input type="checkbox" data-tarefa="${d}/${i}" aria-label="Concluir: ${esc(x.titulo)}"${x.ok ? ' checked' : ''}>${x.href ? `<a href="${esc(x.href)}">${esc(x.titulo)}</a>` : `<span>${esc(x.titulo)}</span>`}<button class="ib" data-tiratarefa="${d}/${i}" aria-label="Retirar">${ic.x}</button></div>`;
TELA.plano = () => ({ n: 'meu', t: 'Semana', html: `<h1>Planejamento semanal</h1><div class="acoes"><button class="bt o" data-sugerir>Sugerir minha semana</button><button class="bt" data-novasemana>Desmarcar tudo</button></div><ul class="lista">${[0, 1, 2, 3, 4, 5, 6].map(d => `<li class="cartao"><div class="cab" style="margin:0"><h3>${DIAS[d]}</h3>${d === new Date().getDay() ? '<span class="feito">Hoje</span>' : ''}</div>${(D.plano[d] || []).map((x, i) => tarefa(x, d, i)).join('')}<form class="linha" data-form="tarefa" data-dia="${d}" style="margin-top:.5rem"><input name="t" aria-label="Acrescentar em ${DIAS[d]}" placeholder="Acrescentar" style="flex:1" maxlength="140"><button class="bt">Incluir</button></form></li>`).join('')}</ul>` });
function sugerirSemana() {
  const L = []; for (const n of Object.keys(NIVEIS)) for (const m of C.escola) if (!D.lic[m.id + '/' + n]) L.push([m, m.licoes.find(l => l.n === n)]);
  const n0 = diaDoAno(); for (let d = 0; d < 7; d++) { const t = temaDoDia(d, n0 + 7), l = [1, 3, 5].includes(d) ? L[[1, 3, 5].indexOf(d)] : null; const it = []; if (l) it.push({ titulo: `Lição: ${l[1].T} (${l[0].nome})`, href: `#/licao/${l[0].id}/${l[1].n}` }); else it.push({ titulo: `Leitura: ${t.T} (${t.R})`, href: `#/tema/${t.id}/leitura` }); if (d === 6) it.push({ titulo: 'Ensaiar uma palavra de 5 minutos no púlpito', href: '#/chamado' }); D.plano[d] = [...(D.plano[d] || []).filter(x => !x.sug), ...it.map(x => ({ ...x, sug: 1 }))]; } salvar();
}
TELA.ajustes = () => ({ n: 'meu', t: 'Ajustes', html: `<h1>Ajustes</h1><h2 class="bloco">Aparência</h2><div class="chips" role="group" aria-label="Aparência">${[['', 'Como o aparelho'], ['claro', 'Claro'], ['escuro', 'Escuro']].map(x => `<button class="chip" data-tema="${x[0]}" aria-pressed="${D.tema === x[0]}">${x[1]}</button>`).join('')}</div><h2 class="bloco">Tamanho da letra</h2><div class="chips" role="group" aria-label="Tamanho da letra">${[[.9, 'Menor'], [1, 'Normal'], [1.15, 'Grande'], [1.3, 'Muito grande']].map(x => `<button class="chip" data-fonte="${x[0]}" aria-pressed="${D.fonte === x[0]}">${x[1]}</button>`).join('')}</div>
<h2 class="bloco">Cópia de segurança</h2><p>Suas anotações ficam só neste aparelho. Se trocar de celular ou limpar o navegador, elas se perdem. Exporte um arquivo de vez em quando e guarde-o.</p><div class="acoes"><button class="bt p" data-exportar>Exportar meus dados</button><label class="bt" style="margin:0">Importar arquivo<input type="file" accept="application/json,.json" data-importar hidden></label></div><h2 class="bloco">Recomeçar</h2><button class="bt perigo" data-zerar>Apagar todos os meus dados</button>` });
TELA.sobre = () => ({ n: 'meu', t: 'Sobre', html: `<h1>Sobre o aplicativo</h1><p>Feito para ajudar o diácono Günther, da Assembleia de Deus de Brusque, a estudar, preparar-se e servir a igreja.</p>
<h2 class="bloco">Instalar na tela inicial</h2><button class="bt o" id="instalar" hidden>Instalar agora</button><p><b>Android (Chrome):</b> toque nos três pontos e em “Adicionar à tela inicial” ou “Instalar app”.</p><p><b>iPhone (Safari):</b> toque em Compartilhar e depois em “Adicionar à Tela de Início”.</p><p>Se o link abriu dentro do WhatsApp, escolha primeiro “Abrir no navegador”. Depois do primeiro acesso, os textos funcionam sem internet. Vídeos precisam de conexão.</p>
<h2 class="bloco">Texto bíblico</h2><p>Bíblia Livre (BLIVRE), © Diego Santos, Mario Sérgio e Marco Teles, <a href="http://sites.google.com/site/biblialivre/" target="_blank" rel="noopener">sites.google.com/site/biblialivre</a>, fevereiro de 2018. Licença <a href="http://creativecommons.org/licenses/by/3.0/br/" target="_blank" rel="noopener">Creative Commons Atribuição 3.0 Brasil</a>. O texto foi apenas organizado para leitura na tela; as notas de rodapé foram retiradas.</p><p>Nos comentários, algumas frases curtas seguem a redação tradicional que o povo conhece de cor, e podem ter palavras diferentes das que aparecem na Bíblia Livre. Na igreja, leia na tradução que a sua congregação usa.</p>
<h2 class="bloco">Posição doutrinária</h2><p>Os estudos seguem a fé evangélica pentecostal das Assembleias de Deus: um só Deus em três pessoas; a Bíblia como regra de fé; salvação pela graça, mediante a fé em Cristo; batismo em águas por imersão; batismo no Espírito Santo com a evidência inicial de falar em outras línguas; atualidade dos dons; volta de Cristo com arrebatamento antes da Grande Tribulação e reino milenar.</p><p>Várias videoaulas são de professores reformados ou batistas. Eles são respeitados pelo ensino bíblico e, em alguns assuntos, pensam de outro modo. Os módulos avisam onde há diferença: Espírito Santo, dons, salvação, igreja e últimas coisas.</p>
<h2 class="bloco">Como usar os estudos</h2><p>As mensagens são originais e foram preparadas com ajuda de inteligência artificial. Servem de apoio. Ore, confira na Bíblia, adapte à sua igreja e, em caso de dúvida, converse com o seu pastor. Os tempos são estimativas; cada pessoa fala em um ritmo.</p>
<h2 class="bloco">Privacidade</h2><p>Não há cadastro nem propaganda. O que você escreve fica no seu aparelho. Ao tocar em um vídeo, ele é carregado do YouTube.</p>`, depois() { const b = $('#instalar'); if (convite) { b.hidden = false; b.onclick = async () => { convite.prompt(); await convite.userChoice; convite = null; b.hidden = true; }; } } });

/* ---------- navegação ---------- */
let convite = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; });
const rolagem = {}; let atual = '', vez = 0, voltando = false;
addEventListener('popstate', () => { voltando = true; });
async function ir() {
  const h = location.hash.replace(/^#\/?/, ''), [nome, ...a] = h.split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } }); const eu = ++vez;
  if (atual) rolagem[atual] = scrollY; const v = voltando; voltando = false;
  let r = null; try { r = await (TELA[Object.hasOwn(TELA, nome || 'inicio') ? nome || 'inicio' : 'x'] || (() => null))(...a.map(x => x === '-' || x === '' ? undefined : x)); }
  catch (e) { console.error(e); if (eu === vez) { main.innerHTML = '<h1>Não foi possível abrir</h1><p>Confira a internet e tente de novo. No primeiro uso, o aplicativo precisa de conexão para baixar os textos.</p><button class="bt p" data-recarregar>Tentar de novo</button>'; } return; }
  if (eu !== vez) return;
  r ??= { t: 'Não encontrado', html: '<h1>Página não encontrada</h1><p>O endereço mudou ou o item foi apagado.</p><a class="bt p" href="#/">Voltar ao início</a>' };
  main.innerHTML = r.html; main.classList.remove('marcando'); main.dataset.doc = r.doc || ''; atual = location.hash;
  document.title = (r.t ? r.t + ' — ' : '') + 'À Luz da Palavra';
  $$('#barra a').forEach(x => x.dataset.n === r.n ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
  $('#voltar').hidden = !h; r.depois?.(); const ch = $('.trilho [aria-pressed=true]', main); if (ch) ch.parentNode.scrollLeft = ch.offsetLeft - innerWidth / 2 + ch.offsetWidth / 2;
  const al = r.alvo && $(r.alvo, main); if (al && !v) al.scrollIntoView({ block: 'center' }); else if (!manter) scrollTo(0, v ? rolagem[atual] || 0 : 0); manter = false;
}
let manter = false;
addEventListener('hashchange', ir);
$('#voltar').onclick = () => { if (history.length > 1 && Object.keys(rolagem).length) history.back(); else location.hash = '#/'; };
const recarregar = () => { manter = true; ir(); };

/* ---------- ações ---------- */
async function abrirRef(s) { const r = lerRef(s); if (!r) return; const v = r.vs.replace('-999', '-200'); let h; try { h = await passagem(s, true); } catch { h = '<p>Para ler este texto pela primeira vez, conecte-se à internet.</p>'; } folha(porExtenso(s), h + (PU ? '' : `<div class="acoes"><a class="bt p" data-fecha href="#/biblia/${r.ab}/${r.cap}${v ? '/' + v : ''}">Ler o capítulo</a></div>`)); }
function alternarGrifo(el, doc) { const L = new Set(D.grifos[doc] || []), k = el.dataset.k; L.has(k) ? L.delete(k) : L.add(k); if (L.size) D.grifos[doc] = [...L]; else delete D.grifos[doc]; salvar(); $$(`[data-k="${k}"]`).forEach(x => x.classList.toggle('g', L.has(k))); }
async function copiar(t) { try { await navigator.clipboard.writeText(t); avisar('Copiado'); } catch { folha('Copie o texto', `<textarea style="min-height:40vh">${esc(t)}</textarea>`); } }
document.addEventListener('click', async e => {
  const q = s => e.target.closest(s); let b;
  if ((b = q('button.ref'))) { if (!q('.marcando') && !(PU && PU.marcar)) return abrirRef(b.dataset.ref); }
  if ((b = q('.marcando .f'))) return alternarGrifo(b, main.dataset.doc);
  if (q('[data-fecha]')) return fecharFolha();
  if ((b = q('[data-ir]'))) { manter = true; location.hash = b.dataset.ir; setTimeout(() => $('#sug .lista') && $('#sug').scrollIntoView({ behavior: 'smooth', block: 'start' }), 120); return; }
  if ((b = q('[data-troca]'))) { manter = true; location.replace(b.dataset.troca); return; }
  if ((b = q('[data-pulpito]'))) return abrirPulpito(b.dataset.pulpito);
  if ((b = q('[data-fav]'))) return b.setAttribute('aria-pressed', trocarFav(b.dataset.fav, b.dataset.titulo, b.dataset.href));
  if ((b = q('[data-desfav]'))) { D.favs = D.favs.filter(f => f.id !== b.dataset.desfav); salvar(); return recarregar(); }
  if ((b = q('[data-marcar]'))) { const on = main.classList.toggle('marcando'); b.setAttribute('aria-pressed', on); return avisar(on ? 'Toque nas frases que quer destacar' : 'Destaques guardados'); }
  if ((b = q('[data-anotar]'))) { RASC = { titulo: b.dataset.anotar, href: b.dataset.href }; location.hash = '#/nota/nova'; return; }
  if ((b = q('[data-mais]'))) { const k = /#\/tema\/([^/]+\/\w+)/.exec(b.dataset.href)?.[1]; return folha('Mais opções', `<div class="lista"><button class="bt" data-planejar="${esc(b.dataset.mais)}" data-href="${esc(b.dataset.href)}">Pôr no plano da semana</button>${k ? `<button class="bt" data-fecha2 data-registrar="${k}">Registrar que preguei</button><button class="bt" data-fecha2 data-enviar="${k}">Compartilhar resumo</button>` : ''}<button class="bt" data-fecha2 data-imprimir>Imprimir ou salvar em PDF</button></div>`); }
  if (q('[data-fecha2]')) fecharFolha();
  if ((b = q('[data-planejar]'))) return folha('Pôr na semana', `<p>${esc(b.dataset.planejar)}</p><div class="chips">${DIAS.map((d, i) => `<button class="chip" data-pordia="${i}" data-titulo="${esc(b.dataset.planejar)}" data-href="${esc(b.dataset.href)}">${d}</button>`).join('')}</div>`);
  if ((b = q('[data-pordia]'))) { (D.plano[b.dataset.pordia] ??= []).push({ titulo: b.dataset.titulo, href: b.dataset.href }); salvar(); fecharFolha(); return avisar('Incluído: ' + DIAS[b.dataset.pordia]); }
  if ((b = q('[data-registrar]'))) { const [t, m] = b.dataset.registrar.split('/'); location.hash = `#/registro/novo/${t}/${m}`; return; }
  if ((b = q('[data-imprimir]'))) { $$('main details').forEach(d => d.open = true); return window.print(); }
  if ((b = q('[data-enviar]'))) return compartilhar(...b.dataset.enviar.split('/'));
  if ((b = q('[data-concluir]'))) { const k = b.dataset.concluir; if (D.lic[k]) delete D.lic[k]; else D.lic[k] = hoje(); salvar(); b.setAttribute('aria-pressed', !!D.lic[k]); b.textContent = D.lic[k] ? 'Lição concluída' : 'Marcar como concluída'; return; }
  if ((b = q('[data-video]'))) { const li = b.closest('.video'); li.classList.add('toca'); b.outerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${b.dataset.video}?autoplay=1&rel=0&hl=pt-BR" title="Videoaula" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`; return; }
  if ((b = q('.biblia .v'))) return verso(b);
  if ((b = q('[data-copiar]'))) { await copiar(b.dataset.copiar); return; }
  if ((b = q('[data-nabiblia]'))) { $('#nab').innerHTML = '<p class="fraco">Procurando…</p>'; $('#nab').innerHTML = await naBiblia(b.dataset.nabiblia).catch(() => '<p>Conecte-se à internet para baixar a Bíblia pela primeira vez.</p>'); return; }
  if ((b = q('[data-tiratarefa]'))) { const [d, i] = b.dataset.tiratarefa.split('/'); D.plano[d].splice(i, 1); salvar(); return recarregar(); }
  if (q('[data-sugerir]')) { sugerirSemana(); recarregar(); return avisar('Semana sugerida. Ajuste como quiser.'); }
  if (q('[data-novasemana]')) { Object.values(D.plano).flat().forEach(x => x.ok = 0); salvar(); return recarregar(); }
  if (q('[data-limparhist]')) { D.hist = []; salvar(); return recarregar(); }
  if ((b = q('[data-apagar]'))) { const [l, id] = b.dataset.apagar.split('/'); return folha('Apagar?', `<p>Isso não pode ser desfeito.</p><div class="acoes"><button class="bt perigo" data-apagarok="${l}/${id}">Apagar</button><button class="bt" data-fecha>Manter</button></div>`); }
  if ((b = q('[data-apagarok]'))) { const [l, id] = b.dataset.apagarok.split('/'); D[l] = D[l].filter(x => x.id !== id); salvar(); fecharFolha(); location.hash = l === 'notas' ? '#/notas' : '#/registros'; return avisar('Apagado'); }
  if ((b = q('[data-tema]'))) { D.tema = b.dataset.tema; salvar(); aparencia(); return recarregar(); }
  if ((b = q('[data-fonte]'))) { D.fonte = +b.dataset.fonte; salvar(); aparencia(); return recarregar(); }
  if (q('[data-exportar]')) { const u = URL.createObjectURL(new Blob([JSON.stringify(D)], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = `a-luz-da-palavra-${hoje()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5e3); return avisar('Arquivo criado'); }
  if (q('[data-zerar]')) return folha('Apagar todos os dados?', '<p>Anotações, favoritos, registros, destaques e progresso serão apagados deste aparelho. Isso não pode ser desfeito.</p><div class="acoes"><button class="bt perigo" data-zerarok>Apagar tudo</button><button class="bt" data-fecha>Manter</button></div>');
  if (q('[data-zerarok]')) { D = JSON.parse(JSON.stringify(VAZIO)); salvar(); aparencia(); fecharFolha(); location.hash = '#/meu'; return avisar('Dados apagados'); }
  if (q('[data-recarregar]')) location.reload();
});
function verso(b) { const r = b.dataset.v, t = b.textContent.replace(/^\d+/, ''), s = `“${t}” (${porExtenso(r)})`, p = lerRef(r); folha(porExtenso(r), `<p class="leit">${esc(t)}</p><div class="acoes"><button class="bt p" data-copiar="${esc(s)}">Copiar</button><button class="bt" data-fav="v:${r}" data-titulo="${esc(porExtenso(r) + ': ' + t.slice(0, 90))}" data-href="#/biblia/${p.ab}/${p.cap}/${p.vs}" aria-pressed="${ehFav('v:' + r)}">${ic.fav}Favorito</button><button class="bt" data-fecha data-anotar="${esc(porExtenso(r))}" data-href="#/biblia/${p.ab}/${p.cap}/${p.vs}">${ic.nota}Anotar</button></div>`); }
document.addEventListener('click', e => { const b = e.target.closest('#folha [data-anotar]'); if (b) { RASC = { titulo: b.dataset.anotar, href: b.dataset.href }; location.hash = '#/nota/nova'; } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#folha').hidden) { e.stopPropagation(); return fecharFolha(); } if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.biblia .v')) { e.preventDefault(); verso(e.target); } });
document.addEventListener('change', async e => {
  const b = e.target;
  if (b.matches('[data-tarefa]')) { const [d, i] = b.dataset.tarefa.split('/'); D.plano[d][i].ok = b.checked ? 1 : 0; salvar(); b.closest('.tarefa').classList.toggle('ok', b.checked); }
  if (b.matches('[data-importar]')) { try { const x = JSON.parse(await b.files[0].text()); if (x.v !== 1 || !Array.isArray(x.notas) || !Array.isArray(x.regs) || !Array.isArray(x.favs) || !Array.isArray(x.hist)) throw 0; const ok = h => typeof h !== 'string' || !h || h.startsWith('#/'); [...x.notas, ...x.favs, ...x.hist, ...Object.values(x.plano || {}).flat()].forEach(i => { if (!ok(i.href)) i.href = '#/'; }); D = { ...VAZIO, ...x, pulp: { ...VAZIO.pulp, ...x.pulp } }; salvar(); aparencia(); recarregar(); avisar('Dados importados'); } catch { avisar('Este arquivo não é uma cópia do aplicativo'); } b.value = ''; }
});
document.addEventListener('submit', e => {
  const f = e.target; if (!f.dataset.form) return; e.preventDefault(); const v = Object.fromEntries(new FormData(f));
  if (f.dataset.form === 'irref') { const r = acharRef(v.r); if (r) location.hash = `#/biblia/${r.l.ab}/${r.cap}${r.vs ? '/' + r.vs : ''}`; else location.hash = '#/busca/' + encodeURIComponent(v.r.trim()); }
  if (f.dataset.form === 'tarefa' && v.t.trim()) { (D.plano[f.dataset.dia] ??= []).push({ titulo: v.t.trim() }); salvar(); recarregar(); }
  if (f.dataset.form === 'nota') { if (!v.titulo.trim() && !v.texto.trim()) return avisar('Escreva algo antes de salvar'); let n = D.notas.find(x => x.id === f.dataset.id); const novo = !n; if (novo) { n = { id: novoId(), href: f.dataset.href }; D.notas.unshift(n); } Object.assign(n, { titulo: v.titulo.trim(), texto: v.texto, min: +v.min || 10, em: hoje() }); if (salvar()) avisar('Anotação salva'); if (novo) location.replace('#/nota/' + n.id); }
  if (f.dataset.form === 'reg') { let r = D.regs.find(x => x.id === f.dataset.id); if (!r) { r = { id: novoId(), tema: f.dataset.tema }; D.regs.push(r); } Object.assign(r, v); if (salvar()) avisar('Pregação registrada'); location.replace('#/registros'); }
});
async function compartilhar(id, modo) {
  const t = TEMA[id], v = await versos(t.R), L = [`*${t.T}*`, porExtenso(t.R), '', v.map(x => `${x[1]} ${x[2]}`).join(' '), '', `*Ensinamento central:* ${t.C}`, '', `*Aplicação:* ${t.A}`, '', location.href.split('#')[0] + `#/tema/${id}/${modo}`].join('\n');
  if (navigator.share) { try { await navigator.share({ title: t.T, text: L }); } catch (e) { if (e.name !== 'AbortError') copiar(L); } } else copiar(L);
}

/* ---------- modo púlpito ---------- */
let PU = null, trava = null;
async function abrirPulpito(cod) {
  const p = cod.split('/'); let secs, doc, tit, total, tema = '';
  if (p[0] === 'licao') { const l = MOD[p[1]].licoes.find(l => l.n === p[2]); secs = comporLicao(l); doc = `${p[1]}/${p[2]}`; tit = l.T; }
  else if (p[0] === 'nota') { const n = D.notas.find(n => n.id === p[1]); secs = comporNota(n); doc = 'nota/' + n.id; tit = n.titulo; }
  else { const t = TEMA[p[0]]; secs = compor(t, p[1]); doc = t.id; tit = t.T; tema = cod; }
  total = secs.reduce((a, s) => a + s.min, 0) * 60;
  PU = { secs, doc, tit, tema, base: total, total, i: 0, ini: 0, acum: 0, rod: false, marcar: false, avisos: {}, html: [] };
  const el = $('#pulpito'); el.innerHTML = `<div class="p-topo"><button class="ib" data-p="sair" aria-label="Sair do modo púlpito">${ic.x}</button><button class="p-rel" data-p="play" aria-label="Iniciar ou pausar o cronômetro"><span id="p-t"></span><small id="p-s">Toque para iniciar</small></button><button class="ib" data-p="aj" aria-label="Ajustes" aria-expanded="false"><svg viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg></button></div><div class="p-barra"><i></i></div>
<div class="p-aj" hidden><button class="bt" data-p="menos" aria-label="Diminuir letra">A−</button><button class="bt" data-p="mais" aria-label="Aumentar letra">A+</button><button class="bt" data-p="marcar" aria-pressed="false">Destacar</button><button class="bt" data-p="lista">Tópicos</button><button class="bt" data-p="tempo">Tempo</button><button class="bt" data-p="zerar">Zerar</button><button class="bt" data-p="cor">Claro ou escuro</button><button class="bt" data-p="som" aria-pressed="${D.pulp.som}">Som no fim</button><button class="bt" data-p="tela">Tela cheia</button></div>
<div class="p-corpo" tabindex="-1"></div><div class="p-pe"><button class="bt" data-p="ant">Anterior</button><span class="n"></span><button class="bt" data-p="prox">Próximo</button></div>`;
  el.classList.remove('fim', 'perto', 'pisca'); el.classList.toggle('claro', D.pulp.claro); el.style.setProperty('--pf', D.pulp.pf + 'px'); el.hidden = false; document.body.style.overflow = 'hidden';
  history.pushState({ pulpito: 1 }, ''); marcas(); await mostrar(0); relogio(); PU.tm = setInterval(relogio, 250); travar();
}
function marcas() { $$('.p-barra b').forEach(x => x.remove()); let s = 0; const t = PU.secs.reduce((a, x) => a + x.min, 0); PU.secs.slice(0, -1).forEach(x => { s += x.min; const b = document.createElement('b'); b.style.left = s / t * 100 + '%'; $('.p-barra').append(b); }); }
async function mostrar(i) {
  if (!PU || i < 0 || i >= PU.secs.length) return; PU.i = i; const s = PU.secs[i];
  let c; try { c = (await Promise.all(s.b.map(b => pintar(b, PU.doc)))).join(''); } catch { c = '<p>Conecte-se à internet para baixar o texto bíblico pela primeira vez.</p>'; }
  if (!PU || PU.i !== i) return; const k = $('.p-corpo'); k.innerHTML = `<h2>${esc(s.t)}</h2><div class="leit">${c}</div>`; k.scrollTop = 0;
  $('.p-pe .n').textContent = `${i + 1} de ${PU.secs.length}`; $('[data-p=ant]').disabled = !i; $('[data-p=prox]').textContent = i === PU.secs.length - 1 ? 'Concluir' : 'Próximo'; relogio();
}
const passou = () => PU.acum + (PU.rod ? (Date.now() - PU.ini) / 1000 : 0);
const rel = s => { const n = s < 0; s = Math.abs(Math.trunc(s)); return (n ? '+' : '') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function relogio() {
  if (!PU) return; const p = passou(), r = PU.total - p, el = $('#pulpito'), fator = PU.total / PU.base; $('#p-t').textContent = rel(r > 0 ? Math.ceil(r) : r); $('.p-barra i').style.width = Math.min(100, p / PU.total * 100) + '%';
  const ate = PU.secs.slice(0, PU.i + 1).reduce((a, s) => a + s.min * 60, 0) * fator, d = ate - p, lim = PU.total >= 600 ? 120 : 30;
  $('#p-s').textContent = r <= 0 && p ? 'Tempo encerrado' : !PU.rod ? (p ? 'Pausado. Toque para continuar' : `Toque para iniciar · ${mm(PU.total / 60)}`) : d >= 0 ? `Esta parte: ${rel(d)}` : `Passou ${rel(-d)} nesta parte`;
  el.classList.toggle('perto', r > 0 && r <= lim); el.classList.toggle('fim', r <= 0);
  if (PU.rod && r <= lim && r > 0 && !PU.avisos.perto) { PU.avisos.perto = 1; navigator.vibrate?.(200); }
  if (PU.rod && r <= 0 && !PU.avisos.fim) { PU.avisos.fim = 1; navigator.vibrate?.([400, 150, 400, 150, 700]); el.classList.add('pisca'); setTimeout(() => el.classList.remove('pisca'), 2600); if (D.pulp.som) apitar(); }
}
let AC; function apitar() { try { AC ??= new (window.AudioContext || window.webkitAudioContext)(); [0, .4, .8].forEach(t => { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = 660; g.gain.setValueAtTime(.18, AC.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + t + .3); o.connect(g).connect(AC.destination); o.start(AC.currentTime + t); o.stop(AC.currentTime + t + .3); }); } catch { } }
async function travar() { try { trava = await navigator.wakeLock?.request('screen'); } catch { } }
document.addEventListener('visibilitychange', () => { if (PU && !document.hidden) travar(); });
function tocar() { if (PU.rod) { PU.acum = passou(); PU.rod = false; } else { PU.ini = Date.now(); PU.rod = true; if (D.pulp.som) { try { AC ??= new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); } catch { } } } relogio(); }
function sairPulpito(registrar) { if (!PU) return; const p = PU; clearInterval(p.tm); PU = null; $('#pulpito').hidden = true; $('#pulpito').innerHTML = ''; $('#folha').hidden = true; document.body.style.overflow = ''; trava?.release?.().catch(() => { }); trava = null; if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); if (registrar && p.tema) { const [t, m] = p.tema.split('/'); location.replace(`#/registro/novo/${t}/${m}`); } else recarregar(); }
addEventListener('popstate', () => { if (PU) sairPulpito(); });
$('#pulpito').addEventListener('click', e => {
  const f = e.target.closest('.f'); if (f && PU.marcar) return alternarGrifo(f, PU.doc);
  const b = e.target.closest('[data-p]'); if (!b) return; const a = b.dataset.p, P = D.pulp, el = $('#pulpito');
  if (a === 'play') tocar();
  if (a === 'ant') mostrar(PU.i - 1);
  if (a === 'prox') { if (PU.i < PU.secs.length - 1) mostrar(PU.i + 1); else concluir(); }
  if (a === 'sair') { if (PU.rod) concluir(); else history.back(); }
  if (a === 'aj') { const x = $('.p-aj'); x.hidden = !x.hidden; b.setAttribute('aria-expanded', !x.hidden); }
  if (a === 'mais' || a === 'menos') { P.pf = Math.max(18, Math.min(52, P.pf + (a === 'mais' ? 3 : -3))); el.style.setProperty('--pf', P.pf + 'px'); salvar(); }
  if (a === 'cor') { P.claro = !P.claro; el.classList.toggle('claro', P.claro); salvar(); }
  if (a === 'som') { P.som = !P.som; b.setAttribute('aria-pressed', P.som); salvar(); if (P.som) apitar(); }
  if (a === 'marcar') { PU.marcar = !PU.marcar; b.setAttribute('aria-pressed', PU.marcar); avisar(PU.marcar ? 'Toque nas frases para destacar' : 'Destaques guardados'); }
  if (a === 'tela') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => avisar('Este navegador não permite tela cheia')); }
  if (a === 'zerar') { PU.acum = 0; PU.ini = Date.now(); PU.rod = false; PU.avisos = {}; relogio(); }
  if (a === 'lista') { let s = 0; folha('Tópicos', `<ul class="lista">${PU.secs.map((x, i) => { const r = `<li><button class="cartao" style="width:100%;text-align:left" data-topico="${i}"><b>${esc(x.t)}</b><br><span class="fraco">começa em ${rel(s)}</span></button></li>`; s += x.min * 60 * PU.total / PU.base; return r; }).join('')}</ul>`); }
  if (a === 'tempo') folha('Quanto tempo você tem?', `<p class="fraco">As etapas se ajustam ao novo tempo.</p><div class="chips">${[3, 5, 7, 10, 12, 15, 20, 25, 30, 40, 45, 60].map(n => `<button class="chip" data-minutos="${n}" aria-pressed="${PU.total === n * 60}">${n} min</button>`).join('')}</div>`);
});
function concluir() { folha('Encerrar?', `<p>${PU.rod || PU.acum ? `Tempo usado: ${rel(passou())}.` : ''} Que Deus abençoe a palavra semeada.</p><div class="acoes">${PU.tema ? '<button class="bt p" data-sair="1">Encerrar e registrar</button>' : ''}<button class="bt" data-sair="0">Encerrar</button><button class="bt" data-fecha>Continuar</button></div>`); }
$('#folha').addEventListener('click', e => { if (!PU) return; let b;
  if ((b = e.target.closest('[data-topico]'))) { mostrar(+b.dataset.topico); fecharFolha(); }
  if ((b = e.target.closest('[data-minutos]'))) { PU.total = b.dataset.minutos * 60; PU.avisos = {}; fecharFolha(); relogio(); }
  if ((b = e.target.closest('[data-sair]'))) { fecharFolha(); if (b.dataset.sair === '1') sairPulpito(true); else history.back(); } });
document.addEventListener('keydown', e => { if (!PU || !$('#folha').hidden || e.target.matches('input,textarea')) return; if (['ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); mostrar(PU.i + 1); } if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); mostrar(PU.i - 1); } if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); tocar(); } });
let tx = null; $('#pulpito').addEventListener('touchstart', e => { tx = e.touches.length === 1 && e.target.closest('.p-corpo') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
$('#pulpito').addEventListener('touchend', e => { if (!tx || !PU) return; const dx = e.changedTouches[0].clientX - tx[0], dy = e.changedTouches[0].clientY - tx[1]; tx = null; if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 2.2) mostrar(PU.i + (dx < 0 ? 1 : -1)); }, { passive: true });

/* ---------- aparência e início ---------- */
const mq = matchMedia('(prefers-color-scheme: dark)');
function aparencia() { const e = D.tema === 'escuro' || (!D.tema && mq.matches); document.documentElement.dataset.tema = e ? 'escuro' : 'claro'; document.documentElement.style.setProperty('--fs', D.fonte || 1); }
mq.addEventListener?.('change', aparencia);
$('#modo').onclick = () => { D.tema = document.documentElement.dataset.tema === 'escuro' ? 'claro' : 'escuro'; salvar(); aparencia(); };
aparencia();
(async () => {
  try { C = await baixar('dados/conteudo.json'); } catch { main.innerHTML = '<h1>Sem conexão</h1><p>No primeiro uso, o aplicativo precisa de internet para baixar os textos.</p><button class="bt p" data-recarregar>Tentar de novo</button>'; return; }
  C.temas.forEach(t => TEMA[t.id] = t); C.escola.forEach(m => MOD[m.id] = m); C.livros.forEach(l => LIV[l.ab] = l); C.cats.forEach(c => CAT[c.id] = c); montarRx();
  if (history.state?.pulpito) history.replaceState(null, ''); ir();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) { const tinha = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha) avisar('Aplicativo atualizado. A nova versão entra na próxima abertura.'); }); navigator.serviceWorker.register('sw.js').catch(() => { }); }
})();

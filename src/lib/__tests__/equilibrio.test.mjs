/** O EQUILÍBRIO — simula uma semana de trabalho com as regras de verdade (jogo.ts e sede/bolso.ts) e falha
 *  se alguém mudar um número e o jogo passar a pagar mais pra quem passeia do que pra quem trabalha.
 *  Moeda só sai de ação no CRM: o `faz` de cada jeito (passear, conversar, bater bola) entra na conta do dia, mas não paga nada.
 *    node src/lib/__tests__/equilibrio.test.mjs            confere
 *    node src/lib/__tests__/equilibrio.test.mjs --tabela   mostra também as tabelas que estão no guia
 *  Os jeitos de trabalhar são inventados. O sorteio tem semente fixa: dá sempre o mesmo resultado. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import ts from 'typescript';
const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'equilibrio-'));
for (const f of ['jogo', 'sede/rua', 'sede/bolso', 'sede/salas']) fs.writeFileSync(path.join(pasta, `${path.basename(f)}.mjs`), ts.transpileModule(fs.readFileSync(path.resolve(`src/lib/${f}.ts`), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText.replace(/from '\.\/(\w+)'/g, "from './$1.mjs'"), 'utf8');
const abre = (f) => import('file://' + path.join(pasta, `${f}.mjs`).replace(/\\/g, '/')); const J = await abre('jogo'); const R = await abre('rua'); const B = await abre('bolso'); const S = await abre('salas');
let falhas = 0; const checa = (nome, ok, veio) => { if (!ok) falhas++; console.log(`${ok ? 'ok  ' : 'FALHOU'} ${nome}${ok ? '' : `\n        veio ${JSON.stringify(veio)}`}`); };
const sorteio = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const soma = (l) => l.reduce((a, b) => a + b, 0); const MIN = 60_000;

// ── a semana: 11 a 15 de janeiro de 2027, das 9h às 18h, com 10 leads caindo por dia ──
const diaUtil = (n) => J.ymd(new Date(2027, 0, 11 + Math.floor(n / 5) * 7 + (n % 5))); const SEMANA = { inicio: '2027-01-11', fim: '2027-01-17' }; const DEPOIS = new Date(2027, 0, 20).getTime();
const LEADS_DIA = 10; const horaLead = (dia, i) => J.inicioMs(dia) + (9 * 60 + 20 + i * 52) * MIN; const TIPOS = ['retorno', 'atrasado', 'retorno', 'visita', 'proposta', 'atrasado'];
/** Cada lista tem um número por dia. `quer` = leads que tenta pegar no dia; `fala` = liga pra eles; `limpo` = fecha o dia sem atraso */
const JEITOS = [
  { nome: 'Liga muito', estilo: 'competir', contatos: [26, 24, 28, 22, 25], rua: [6, 6, 5, 6, 5], marcou: [1, 0, 1, 0, 1], fez: [0, 0, 0, 1, 1], proposta: [0, 0, 0, 0, 0], limpo: [1, 1, 0, 1, 1], quer: 4, fala: true, faz: { moeda: 8, sala: 4, papo: 1, chat: 1 }, giros: 2, aposta: 10, compra: true },
  { nome: 'Marca e faz visita', estilo: 'ajudar', contatos: [10, 8, 7, 9, 8], rua: [5, 4, 4, 5, 4], marcou: [1, 1, 1, 1, 0], fez: [0, 1, 0, 1, 1], proposta: [0, 0, 0, 0, 1], limpo: [1, 1, 1, 0, 1], quer: 2, fala: true, faz: { moeda: 8, sala: 4, papo: 2, chat: 2 }, giros: 0, aposta: 5, compra: true },
  { nome: 'Equilibrado', estilo: 'acertar', contatos: [13, 11, 14, 12, 10], rua: [4, 4, 5, 4, 3], marcou: [0, 1, 0, 1, 0], fez: [0, 0, 1, 0, 1], proposta: [0, 0, 0, 0, 0], limpo: [1, 1, 1, 1, 1], quer: 2, fala: true, faz: { moeda: 14, sala: 5, papo: 2, chat: 2, foco: 1 }, giros: 2, aposta: 5, compra: true },
  { nome: 'Volta depois de sumir', estilo: 'aparecer', contatos: [9, 10, 12, 12, 11], rua: [9, 6, 4, 4, 4], marcou: [0, 0, 1, 0, 1], fez: [0, 0, 0, 0, 1], proposta: [0, 0, 0, 0, 0], limpo: [0, 0, 1, 1, 1], quer: 2, fala: true, faz: { moeda: 10, sala: 6, papo: 3, chat: 3 }, giros: 0, aposta: 5, compra: true },
  { nome: 'Caça moeda passeando', estilo: 'competir', contatos: [2, 2, 2, 2, 2], rua: [1, 1, 1, 1, 1], marcou: [0, 0, 0, 0, 0], fez: [0, 0, 0, 0, 0], proposta: [0, 0, 0, 0, 0], limpo: [0, 0, 0, 0, 0], quer: 2, fala: true, faz: { moeda: 99, sala: 9, papo: 4, chat: 4, gol: 5, carinho: 2, foco: 5 }, giros: 99, aposta: 20, compra: false },
  { nome: 'Só resenha na churrasqueira', estilo: 'aparecer', contatos: [0, 0, 0, 0, 0], rua: [0, 0, 0, 0, 0], marcou: [0, 0, 0, 0, 0], fez: [0, 0, 0, 0, 0], proposta: [0, 0, 0, 0, 0], limpo: [0, 0, 0, 0, 0], quer: 0, fala: false, faz: { moeda: 4, sala: 2, papo: 4, chat: 6 }, giros: 1, aposta: 5, compra: true },
  { nome: 'Registra contato falso', estilo: 'competir', contatos: [40, 40, 40, 40, 40], deUmaVez: true, rua: [0, 0, 0, 0, 0], marcou: [0, 0, 0, 0, 0], fez: [0, 0, 0, 0, 0], proposta: [0, 0, 0, 0, 0], limpo: [0, 0, 0, 0, 0], quer: 10, fala: true, faz: { moeda: 4, sala: 2 }, giros: 2, aposta: 10, compra: true },
];
const registros = (j, d, dia) => { const n = j.contatos[d % 5]; const ini = J.inicioMs(dia) + 9 * 60 * MIN; return Array.from({ length: n }, (_, i) => ({ cliente: `${j.nome}-${d}-${i}`, ms: j.deUmaVez ? ini + 530 * MIN + i * 7000 : ini + Math.round(((i + 0.5) * 540) / n) * MIN })); };

/** Quantos leads a energia deixa pegar, tentando `quer` por dia. Com `compra`, paga lead extra (moeda sobrando) quando a energia acaba. */
function leads(j, quer, compra = false) {
  let presos = 0; let extras = 0; const pegos = []; const energias = [];
  for (let d = 0; d < 5; d++) {
    const dia = diaUtil(d); const cs = B.contatosQueValem(registros(j, d, dia)); let hoje = 0; let c = 0; let b = { ...B.abrirDia(B.bolsoVazio(), dia), moedas: 9999 };
    const fila = [...cs.map((x) => ({ ms: x.ms, c: true })), ...Array.from({ length: LEADS_DIA }, (_, i) => ({ ms: horaLead(dia, i), c: false }))].sort((a, b) => a.ms - b.ms);
    const energia = () => B.energiaCom(c, hoje, presos, b.hoje.leadsExtra);
    for (const ev of fila) {
      if (ev.c) { c++; if (j.fala && presos) presos--; continue; } if (hoje >= quer) continue;
      if (compra && energia() < B.ENERGIA_LEAD) { const r = B.comprarLead(b, c, hoje); if (r.bolso) { b = r.bolso; extras++; } }
      if (energia() >= B.ENERGIA_LEAD) { hoje++; presos++; pegos.push({ chegouMs: ev.ms, aceitoMs: ev.ms + MIN, tempoSeg: 60 }); }
    }
    energias.push(energia());
  }
  return { pegos, energias, extras };
}
/** Um dia no bolso: tudo que entrou, sem contar a loja */
function diaNoBolso(b0, j, d, sorte) {
  const dia = diaUtil(d); let b = B.abrirDia(b0, dia); const k = d % 5; const c = B.contatosQueValem(registros(j, d, dia)).length; const antes = b.moedas;
  for (let i = 0; i < c; i++) b = B.fazer(B.pagarContatos(b, i, i + 1), 'contato').bolso;
  for (let i = 0; i < j.rua[k]; i++) { const p = TIPOS[(d + i) % TIPOS.length]; b = B.fazer(B.guardarCliente(b, p, sorte() < 1 / 16, R.fichaDe(p).moedas + (sorte() < 0.4 ? 5 : 0)), 'cliente').bolso; }
  if (j.marcou[k]) b = B.fazer(b, 'lenha', j.marcou[k]).bolso;
  for (const [f, n] of Object.entries(j.faz || {})) if (['papo', 'chat', 'sala', 'carinho'].includes(f)) b = B.fazer(b, f, n).bolso; // conta, mas não paga
  return { b, ganhou: b.moedas - antes };
}
function carteira(j, semente) {
  const sorte = sorteio(semente); let b = { ...B.bolsoVazio(), estilo: j.estilo }; if (j.nome.startsWith('Volta')) b = { ...b, ultimoDia: '2026-12-18', sequencia: 9, moedas: 120, comprados: ['palha'] }; const inicial = b.moedas; let ganhou = 0; let loja = 0; let giros = 0;
  for (let d = 0; d < 5; d++) {
    const r = diaNoBolso(b, j, d, sorte); b = r.b; ganhou += r.ganhou;
    if (j.compra) for (const p of B.LOJA) { const x = B.comprar(b, p.id); if (x) { b = x; loja += p.preco; break; } }
  }
  return { ganhou, loja, sobrou: b.moedas, inicial, itens: b.comprados.length, sequencia: b.sequencia };
}
/** A semana de uma pessoa. O bolso é a média de 200 semanas iguais, porque VIP e o tipo de cliente têm sorte no meio. */
function semana(j, i) {
  const vezes = Array.from({ length: 200 }, (_, k) => carteira(j, i * 1000 + k)); const media = Object.fromEntries(Object.keys(vezes[0]).map((k) => [k, Math.round(soma(vezes.map((v) => v[k])) / vezes.length)]));
  const feitos = J.feitosVazios(); const l = leads(j, j.quer); feitos.leadsAceitos = l.pegos;
  for (let d = 0; d < 5; d++) { const dia = diaUtil(d); const ini = J.inicioMs(dia); feitos.contatos.push(...B.contatosQueValem(registros(j, d, dia))); for (let n = 0; n < j.marcou[d]; n++) feitos.marcouMs.push(ini + (11 + n) * 60 * MIN); for (let n = 0; n < j.fez[d]; n++) feitos.fezMs.push(ini + (16 + n) * 60 * MIN); for (let n = 0; n < j.proposta[d]; n++) feitos.propostas.push({ cliente: `p${d}-${n}`, ms: ini + 17 * 60 * MIN }); feitos.tarefas.push({ venceMs: ini + 10 * 60 * MIN, fechadaMs: j.limpo[d] ? ini + 15 * 60 * MIN : ini + 30 * 60 * MIN }); }
  const c = J.contar(feitos, SEMANA, DEPOIS);
  return { nome: j.nome, registrou: soma(j.contatos), valeu: feitos.contatos.length, c, pontos: J.pontosDe(c), ...media, umaVez: vezes[0], pegou: l.pegos.length, podia: leads(j, LEADS_DIA).pegos.length, comExtra: leads(j, LEADS_DIA, true).pegos.length, extras: leads(j, LEADS_DIA, true).extras, energia: l.energias };
}
const TIME = JEITOS.map(semana); const quem = (n) => TIME.find((t) => t.nome.startsWith(n)); const liga = quem('Liga'); const visita = quem('Marca'); const meio = quem('Equilibrado'); const volta = quem('Volta'); const caca = quem('Caça'); const cozinha = quem('Só'); const falso = quem('Registra');
/** Dias úteis até ter todos os enfeites da loja, sem gastar em lead extra */
const ENFEITES = B.LOJA.filter((p) => p.tipo !== 'lead'); const TOTAL_LOJA = soma(ENFEITES.map((p) => p.preco)); const PRECO_LEAD = B.LOJA.find((p) => p.tipo === 'lead').preco;
const diasPraTudo = (n) => { const j = JEITOS.find((x) => x.nome.startsWith(n)); const sorte = sorteio(7); let b = { ...B.bolsoVazio(), estilo: j.estilo }; for (let d = 0; d < 400; d++) { b = diaNoBolso(b, j, d, sorte).b; if (b.moedas >= TOTAL_LOJA) return d + 1; } return 400; };

// ── pontos: só trabalho ──
checa('quem só fica na churrasqueira faz zero ponto', cozinha.pontos === 0, cozinha.pontos);
checa('lugar de resenha não promete ponto na placa', S.SALAS.every((s) => !s.social || !/^\d+ (pontos? )?por /.test(s.rende || '')), S.SALAS.filter((s) => s.social).map((s) => s.rende));
checa('quem liga faz pelo menos 5 vezes os pontos de quem caça moeda', liga.pontos >= caca.pontos * 5, [liga.pontos, caca.pontos]);
checa('dá pra liderar dos dois jeitos: ligando muito ou levando cliente pra ver', Math.abs(liga.pontos - visita.pontos) <= 0.3 * Math.max(liga.pontos, visita.pontos), [liga.pontos, visita.pontos]);
{ const p = Object.fromEntries(J.JOGADAS.map((x) => [x.id, x.pontos])); checa('uma visita marcada e feita vale mais que dois dias de ligação no teto', p.marcou + p.fez > 2 * p.contato * J.MAX_CONTATOS_DIA, p); checa('uma semana inteira de contato no teto não passa de uma venda', 5 * p.contato * J.MAX_CONTATOS_DIA <= p.venda, p); }

// ── moedas: trabalho paga mais que passeio ──
checa('quem liga ganha pelo menos 3 vezes as moedas de quem passeia o dia todo', liga.ganhou >= caca.ganhou * 3, [liga.ganhou, caca.ganhou]);
checa('todo jeito de trabalhar ganha pelo menos o dobro de quem passeia', [liga, visita, meio, volta].every((t) => t.ganhou >= caca.ganhou * 2), TIME.map((t) => [t.nome, t.ganhou]));
checa('cada faixa da ligação paga melhor que a anterior', B.FAIXAS_LIGACAO.every((f, i, l) => i === 0 || f.moedas / (f.n - l[i - 1].n) > l[i - 1].moedas / (l[i - 1].n - (l[i - 2]?.n || 0))), B.FAIXAS_LIGACAO);
checa('passear, conversar e bater bola não pagam nada', diaNoBolso(B.bolsoVazio(), { contatos: [0, 0, 0, 0, 0], rua: [0, 0, 0, 0, 0], marcou: [0, 0, 0, 0, 0], faz: { papo: 9, chat: 9, sala: 9, carinho: 9 } }, 0, sorteio(4)).ganhou === 0, null);

// ── loja: nem de graça, nem impossível ──
const primeiro = Math.min(...ENFEITES.map((p) => p.preco)); { const leve = { ...JEITOS[2], contatos: [5, 5, 5, 5, 5], rua: [1, 0, 0, 0, 0], marcou: [0, 0, 0, 0, 0], faz: {} }; const g = diaNoBolso(B.bolsoVazio(), leve, 0, sorteio(1)).ganhou; checa('o primeiro enfeite sai no primeiro dia, com 5 contatos e um cliente resolvido', g >= primeiro, [g, primeiro]); }
const PERFEITO = { nome: 'perfeito', contatos: [40, 40, 40, 40, 40], rua: [20, 20, 20, 20, 20], marcou: [3, 3, 3, 3, 3], faz: { moeda: 99, sala: 9, papo: 9, chat: 9, gol: 9, carinho: 9, foco: 9 } }; const melhorDia = Math.max(...Array.from({ length: 20 }, (_, d) => diaNoBolso({ ...B.bolsoVazio(), estilo: 'competir' }, PERFEITO, d, sorteio(d)).ganhou));
checa('nem o dia perfeito, repetido, compra a loja inteira em menos de uma semana', TOTAL_LOJA / melhorDia > 5, [TOTAL_LOJA, melhorDia]);
const prazo = { liga: diasPraTudo('Liga'), visita: diasPraTudo('Marca'), meio: diasPraTudo('Equilibrado'), volta: diasPraTudo('Volta'), caca: diasPraTudo('Caça') };
// com as skins a loja cresceu: juntar tudo leva de 3 a 8 semanas de trabalho (a coroa e o smoking são pra quem vende muito)
checa('quem trabalha tem a loja inteira entre 3 e 8 semanas', [prazo.liga, prazo.visita, prazo.meio, prazo.volta].every((d) => d >= 15 && d <= 40), prazo);

// ── energia: ligar libera lead ──
checa('quem não liga pra ninguém pega 1 lead na semana, não 1 por dia', cozinha.podia === 1, cozinha.podia);
checa('quem trabalha nunca fica sem lead por falta de energia', [liga, visita, meio, volta].every((t, i) => t.pegou === 5 * JEITOS.find((j) => j.nome === t.nome).quer), TIME.map((t) => [t.nome, t.pegou]));
checa('quanto mais contato, mais lead dá pra pegar', liga.podia > meio.podia && meio.podia > caca.podia && caca.podia > cozinha.podia, TIME.map((t) => [t.nome, t.podia]));

// ── trava contra registro falso ──
checa('40 registros de uma vez valem menos que o mínimo do lead extra', falso.valeu / 5 < B.LEAD_EXTRA.minContatos && falso.valeu === 5 * B.RITMO.contatos, [falso.registrou, falso.valeu]);
checa('registrar contato falso rende menos da metade de trabalhar', falso.pontos * 2 < Math.min(liga.pontos, visita.pontos, meio.pontos) && falso.ganhou * 2 < liga.ganhou, [falso.pontos, falso.ganhou]);
checa('quem registra na hora não perde nada', B.contatosQueValem(registros(JEITOS[0], 2, diaUtil(2))).length === JEITOS[0].contatos[2], null);

// ── lead extra: moeda que vale lead, com trava ──
const compraLead = (b, c, l) => B.comprarLead(b, c, l).motivo || 'comprou'; const RICO = { ...B.bolsoVazio(), moedas: 1_000_000 };
checa('sem 10 contatos no dia, não tem moeda que compre lead', Array.from({ length: B.LEAD_EXTRA.minContatos }, (_, c) => compraLead(RICO, c)).every((m) => m !== 'comprou'), null);
checa('quem passeia, só faz resenha ou registra falso não compra lead em nenhum dia, nem com a sorte grande', ['Caça', 'Só', 'Registra'].every((n) => { const j = JEITOS.find((x) => x.nome.startsWith(n)); return [0, 1, 2, 3, 4].every((d) => compraLead(RICO, B.contatosQueValem(registros(j, d, diaUtil(d))).length) !== 'comprou'); }), null);
{ const vinte = { nome: 'vinte', contatos: [20, 20, 20, 20, 20], rua: [0, 0, 0, 0, 0], marcou: [0, 0, 0, 0, 0], faz: {} }; let ok = true; let menor = Infinity; for (const e of B.ESTILOS) { let b = { ...B.bolsoVazio(), estilo: e.id }; for (let d = 0; d < 20; d++) { b = diaNoBolso(b, vinte, d, sorteio(d)).b; const r = B.comprarLead(b, 20); if (!r.bolso) { ok = false; break; } b = r.bolso; menor = Math.min(menor, b.moedas); } } checa('20 contatos por dia pagam um lead extra todo dia, sem jogar e sem passear', ok && menor > 0, menor); }
checa('nem com um milhão de moedas passa de 2 leads extras no dia', (() => { let b = RICO; let n = 0; while (n < 50) { const r = B.comprarLead(b, 40); if (!r.bolso) break; b = r.bolso; n++; } return n; })() === B.LEAD_EXTRA.porDia, null);
checa('lead extra ajuda quem trabalha e já gastou a energia', meio.comExtra > meio.podia && caca.comExtra === caca.podia && cozinha.comExtra === cozinha.podia, TIME.map((t) => [t.nome, t.podia, t.comExtra]));

// ── voltar é bom ──
checa('quem some não perde moeda nem enfeite, e a sequência recomeça', volta.sequencia === 5 && volta.itens >= 1 && volta.umaVez.sobrou + volta.umaVez.loja === volta.umaVez.inicial + volta.umaVez.ganhou, volta.umaVez);
checa('a semana da volta rende quase como uma semana normal', volta.ganhou >= meio.ganhou * 0.8, [volta.ganhou, meio.ganhou]);

// ── missões: ninguém trava ──
{ const semAgenda = new Set(['cliente', 'lenha', 'encontro']); const ruins = []; for (const e of B.ESTILOS) for (let d = 0; d < 60; d++) for (const m of B.missoesDoDia(diaUtil(d), e.id)) if (semAgenda.has(m.feito)) ruins.push(m.id); checa('nenhuma missão do dia depende de ter cliente atrasado ou de marcar visita', ruins.length === 0, ruins.slice(0, 3)); }

if (process.argv.includes('--tabela')) {
  console.log(`\n| Jeito de trabalhar | Contatos que valeram | Pontos | Moedas ganhas | Loja | Leads que pegou | Até quantos podia, de 50 | Com lead extra |\n|---|---|---|---|---|---|---|---|`);
  TIME.forEach((t) => console.log(`| ${t.nome} | ${t.valeu}${t.valeu !== t.registrou ? ` de ${t.registrou}` : ''} | ${t.pontos} | ${t.ganhou} | ${t.loja ? `gastou ${t.loja}` : 'não comprou'} | ${t.pegou} | ${t.podia} | ${t.extras ? `${t.comExtra} (comprou ${t.extras})` : t.podia} |`));
  console.log('\nDe onde veio o ponto:'); TIME.forEach((t) => console.log(`  ${t.nome}: ${J.JOGADAS.filter((x) => t.c[x.id]).map((x) => `${t.c[x.id]} ${x.id} = ${t.c[x.id] * x.pontos}`).join(', ') || 'nada'} | energia no fim de cada dia ${t.energia.join(' ')} | sobrou ${t.sobrou}`));
  console.log(`\nTodos os enfeites: ${TOTAL_LOJA} moedas. Lead extra: ${PRECO_LEAD}. Dias úteis até ter tudo:`, prazo, `| melhor dia possível: ${melhorDia}`);
}
fs.rmSync(pasta, { recursive: true, force: true }); console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTudo certo.'); process.exit(falhas ? 1 : 0);

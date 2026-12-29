/**
 * O JOGO — um caso por regra que muda ponto.
 * Roda com: node src/lib/__tests__/jogo.test.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import ts from 'typescript';

const js = ts.transpileModule(fs.readFileSync(path.resolve('src/lib/jogo.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
}).outputText;
const tmp = path.join(os.tmpdir(), `jogo-teste-${Date.now()}.mjs`);
fs.writeFileSync(tmp, js, 'utf8');
const J = await import('file://' + tmp.replace(/\\/g, '/'));
fs.unlinkSync(tmp);

let falhas = 0;
const checa = (nome, obtido, esperado) => {
  const ok = JSON.stringify(obtido) === JSON.stringify(esperado);
  if (!ok) falhas++;
  console.log(`${ok ? 'ok  ' : 'FALHOU'} ${nome}${ok ? '' : `\n        esperado ${JSON.stringify(esperado)}, veio ${JSON.stringify(obtido)}`}`);
};

const em = (d, h = 10, m = 0) => new Date(2027, 0, d, h, m).getTime(); // janeiro de 2027
const T = { inicio: '2027-01-06', fim: '2027-04-05' };
const S = { inicio: '2027-01-11', fim: '2027-01-17' }; // seg → dom
const DEPOIS = em(20);
const feitos = (x) => ({ ...J.feitosVazios(), ...x });

// temporada
const semanas = J.semanasDaTemporada(T);
checa('1ª semana começa na quarta e fecha no domingo', semanas[0], { inicio: '2027-01-06', fim: '2027-01-10' });
checa('2ª semana é seg → dom', semanas[1], S);
checa('última semana é cortada no fim da temporada', semanas[semanas.length - 1], { inicio: '2027-04-05', fim: '2027-04-05' });
checa('semanaDe acha a semana certa', J.semanaDe('2027-01-14', T), S);
checa('fora da temporada não tem semana', J.semanaDe('2027-01-05', T), null);

// missão pela semana do mês
checa('missões de janeiro', ['2027-01-06', '2027-01-13', '2027-01-20', '2027-01-29'].map((d) => J.missaoDe(d).n), [1, 2, 3, 4]);
checa('5ª semana repete a de fechar', J.missaoDe('2027-03-31').n, 4);

// contatos
checa('mesmo cliente no mesmo dia vale 1', J.contar(feitos({ contatos: [{ cliente: 'a', ms: em(12, 9) }, { cliente: 'a', ms: em(12, 15) }] }), S, DEPOIS).contato, 1);
checa('mesmo cliente em dias diferentes vale 2', J.contar(feitos({ contatos: [{ cliente: 'a', ms: em(12) }, { cliente: 'a', ms: em(13) }] }), S, DEPOIS).contato, 2);
checa('teto de 20 por dia', J.contar(feitos({ contatos: Array.from({ length: 50 }, (_, i) => ({ cliente: `c${i}`, ms: em(12) })) }), S, DEPOIS).contato, 20);
checa('fora da semana não conta', J.contar(feitos({ contatos: [{ cliente: 'a', ms: em(10) }, { cliente: 'b', ms: em(18) }] }), S, DEPOIS).contato, 0);

// lead rápido
const lead = (h, seg) => ({ chegouMs: em(12, h), aceitoMs: em(12, h, 1), tempoSeg: seg });
checa('lead em 5 min cravado conta, em 5:01 não', J.contar(feitos({ leadsAceitos: [lead(9, 300), lead(9, 301)] }), S, DEPOIS).leadRapido, 1);
checa('lead das 7h e das 20h não contam', J.contar(feitos({ leadsAceitos: [lead(7, 10), lead(20, 10), lead(8, 10), lead(19, 10)] }), S, DEPOIS).leadRapido, 2);

// dia limpo
const c12 = [{ cliente: 'a', ms: em(12) }];
checa('sem tarefa vencida e com contato = dia limpo', J.contar(feitos({ contatos: c12 }), S, DEPOIS).diaLimpo, 1);
checa('sem nenhum contato não ganha dia limpo', J.contar(feitos({}), S, DEPOIS).diaLimpo, 0);
checa('tarefa vencida e pendente suja o dia', J.contar(feitos({ contatos: c12, tarefas: [{ venceMs: em(11), fechadaMs: null }] }), S, DEPOIS).diaLimpo, 0);
checa('tarefa fechada no mesmo dia não suja', J.contar(feitos({ contatos: c12, tarefas: [{ venceMs: em(12, 9), fechadaMs: em(12, 18) }] }), S, DEPOIS).diaLimpo, 1);
checa('tarefa fechada só no dia seguinte suja', J.contar(feitos({ contatos: c12, tarefas: [{ venceMs: em(12, 9), fechadaMs: em(13, 9) }] }), S, DEPOIS).diaLimpo, 0);
checa('tarefa do futuro não suja', J.contar(feitos({ contatos: c12, tarefas: [{ venceMs: em(19), fechadaMs: null }] }), S, DEPOIS).diaLimpo, 1);
checa('o dia de hoje ainda não fechou', J.contar(feitos({ contatos: c12 }), S, em(12, 18)).diaLimpo, 0);
checa('fim de semana não vale', J.contar(feitos({ contatos: [{ cliente: 'a', ms: em(16) }] }), S, DEPOIS).diaLimpo, 0);

// proposta e venda
checa('proposta: uma por cliente na semana', J.contar(feitos({ propostas: [{ cliente: 'a', ms: em(12) }, { cliente: 'a', ms: em(14) }, { cliente: 'b', ms: em(14) }] }), S, DEPOIS).proposta, 2);
checa('venda conta pela data, com as bordas', J.contar(feitos({ vendas: ['2027-01-10', '2027-01-11', '2027-01-17', '2027-01-18'] }), S, DEPOIS).venda, 2);

// pontos e ranking
checa('tabela de pontos', J.pontosDe({ contato: 100, leadRapido: 20, diaLimpo: 5, marcou: 3, fez: 1 }), 255);
checa('venda vale 100', J.pontosDe({ venda: 1 }), 100);
const r = J.ranking({ a: { ...J.contagemVazia(), marcou: 1 }, b: { ...J.contagemVazia(), contato: 20 }, c: { ...J.contagemVazia(), venda: 1 } }, ['a', 'b', 'c', 'd']);
checa('empate divide posição e quem marcou aparece antes', r.map((x) => [x.uid, x.posicao]), [['c', 1], ['a', 2], ['b', 2], ['d', 4]]);

// níveis
checa('nível começa no 1', [J.nivelDe(0).n, J.nivelDe(-5).n, J.nivelDe(59).n, J.nivelDe(60).n], [1, 1, 1, 2]);
checa('quanto falta e a parte da barra', [J.nivelDe(105).falta, J.nivelDe(105).parte], [45, 0.5]);
checa('último nível não tem próximo', [J.nivelDe(5000).n, J.nivelDe(5000).falta, J.nivelDe(5000).parte], [10, 0, 1]);

console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTudo certo.');
process.exit(falhas ? 1 : 0);

/** A SEDE — a gerente (ordem das prioridades) e a planta (dá pra chegar em toda sala?).
 *  Roda com: node src/lib/__tests__/gerente.test.mjs */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import ts from 'typescript';

const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'sede-'));
for (const f of ['salas', 'gerente', 'caminhos']) {
  const js = ts.transpileModule(fs.readFileSync(path.resolve(`src/lib/sede/${f}.ts`), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
  fs.writeFileSync(path.join(pasta, `${f}.mjs`), js.replace(/from '\.\/(\w+)'/g, "from './$1.mjs'"), 'utf8');
}
const abre = (f) => import('file://' + path.join(pasta, `${f}.mjs`).replace(/\\/g, '/'));
const G = await abre('gerente'); const S = await abre('salas'); const C = await abre('caminhos');

let falhas = 0;
const checa = (nome, obtido, esperado) => { const ok = JSON.stringify(obtido) === JSON.stringify(esperado); if (!ok) falhas++; console.log(`${ok ? 'ok  ' : 'FALHOU'} ${nome}${ok ? '' : `\n        esperado ${JSON.stringify(esperado)}, veio ${JSON.stringify(obtido)}`}`); };
const ids = (d, n) => G.proximosPassos(d, n).map((p) => p.id);

checa('lead novo vem antes de tudo', ids({ leadEsperando: true, atrasadas: 9, marquei: 0 }), ['lead', 'atraso', 'marcar']);
checa('compromisso de hoje vem antes de proposta', ids({ atrasadas: 0, hoje: [{ nome: 'Ana', hora: '15h' }], propostas: 2, marquei: 2 }), ['hoje', 'aberta', 'mais']);
checa('semana vazia manda ligar', ids({ atrasadas: 0, marquei: 0 }, 1), ['marcar']);
checa('treino só aparece quando se sabe que falta', [ids({ atrasadas: 0, marquei: 1 }), ids({ atrasadas: 0, marquei: 1, treinei: false })], [['mais', 'captar'], ['treino', 'mais', 'captar']]);
checa('com cliente do lado, ele é a prioridade', ids({ atrasadas: 3, marquei: 1, comigo: { nome: 'Marina', vai: 'war' } }), ['proposta', 'atraso', 'captar']);
checa('nunca passa do máximo', ids({ leadEsperando: true, atrasadas: 1, hoje: [{ nome: 'A', hora: '9h' }], propostas: 1, marquei: 0, treinei: false }).length, 3);
checa('singular e plural', [1, 4].map((n) => G.proximosPassos({ atrasadas: n, marquei: 0 }, 1)[0].texto), ['Resolve 1 cliente atrasado', 'Resolve 4 clientes atrasados']);
checa('toda sala indicada existe', G.proximosPassos({ leadEsperando: true, atrasadas: 1, hoje: [{ nome: 'A', hora: '9h' }], propostas: 1, marquei: 0, treinei: false, comigo: { nome: 'B', vai: 'vitrine' } }, 99).every((p) => S.SALAS.some((s) => s.id === p.sala)), true);
checa('saudação usa só o primeiro nome', G.saudacao('Ana Maria Souza', 9, { atrasadas: 0, marquei: 1 }).startsWith('Bom dia, Ana!'), true);

checa('nenhuma sala encosta na outra', S.SALAS.flatMap((a, i) => S.SALAS.slice(i + 1).filter((b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.z - b.z) < (a.d + b.d) / 2).map((b) => `${a.id}x${b.id}`)), []);
checa('toda aba do CRM tem uma sala só', S.SALAS.filter((s) => s.rota).length, new Set(S.SALAS.filter((s) => s.rota).map((s) => s.rota)).size);
checa('aparência quebrada do banco não passa', [S.visualValido({ pele: 'x' }), S.visualValido(null), S.visualValido({ pele: '#ffffff', cabelo: '#000000', camisa: '#123456', corte: 99, extra: 'zzz' })], [null, null, { pele: '#ffffff', cabelo: '#000000', camisa: '#123456', corte: 5, extra: 'nenhum' }]);

// caminhos: um muro com porta
const g = new C.Grade([{ x0: -10, x1: 1, z0: -0.5, z1: 0.5 }, { x0: 3, x1: 10, z0: -0.5, z1: 0.5 }], { x0: -10, x1: 10, z0: -10, z1: 10 });
const r = g.rota(-5, -5, -5, 5);
checa('dá a volta pela porta e chega', [r[r.length - 1], r.some(([x, z]) => Math.abs(z) < 1.2 && x > 1 && x < 3)], [[-5, 5], true]);
let limpo = true; let de = [-5, -5]; for (const p of r) { if (!g.livre(de, p)) limpo = false; de = p; }
checa('nenhum trecho atravessa parede', limpo, true);
checa('cercado = sem rota', new C.Grade([{ x0: -3, x1: 3, z0: -3, z1: -2 }, { x0: -3, x1: 3, z0: 2, z1: 3 }, { x0: -3, x1: -2, z0: -3, z1: 3 }, { x0: 2, x1: 3, z0: -3, z1: 3 }], { x0: -10, x1: 10, z0: -10, z1: 10 }).rota(0, 0, 8, 8), []);

fs.rmSync(pasta, { recursive: true, force: true });
console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTudo certo.');
process.exit(falhas ? 1 : 0);

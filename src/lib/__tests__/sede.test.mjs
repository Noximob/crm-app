/** A SEDE LIGADA NO CRM — quem vai pra rua, energia, ponto adiantado, turma, permissão e conversa.
 *  Roda com: node src/lib/__tests__/sede.test.mjs */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import ts from 'typescript';

const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'sede-crm-'));
for (const f of ['jogo', 'sede/pendencias', 'sede/bolso', 'sede/salas', 'sede/rua', 'sede/regiao']) {
  const js = ts.transpileModule(fs.readFileSync(path.resolve(`src/lib/${f}.ts`), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
  fs.writeFileSync(path.join(pasta, `${path.basename(f)}.mjs`), js.replace(/from '\.\.?\/(\w+)'/g, "from './$1.mjs'"), 'utf8');
}
const abre = (f) => import('file://' + path.join(pasta, `${f}.mjs`).replace(/\\/g, '/'));
const P = await abre('pendencias'); const S = await abre('salas'); const J = await abre('jogo');

let falhas = 0;
const checa = (nome, obtido, esperado) => { const ok = JSON.stringify(obtido) === JSON.stringify(esperado); if (!ok) falhas++; console.log(`${ok ? 'ok  ' : 'FALHOU'} ${nome}${ok ? '' : `\n        esperado ${JSON.stringify(esperado)}, veio ${JSON.stringify(obtido)}`}`); };
const agora = new Date(2027, 0, 13, 15, 0).getTime(); const H = 3_600_000; const hoje = '2027-01-13';
const igual = (e) => e || 'Entrada'; const ts_ = (ms) => ({ toMillis: () => ms }); const tarefa = (type, ms) => ({ id: `t${ms}`, type, dueDate: ts_(ms) });

console.log('\n— MEUS CLIENTES NA RUA —');
const leads = [
  { id: 'novo', nome: 'Lia  Souza', etapa: 'Entrada', createdAt: ts_(agora - 20 * 60_000), tarefasPendentes: [] },
  { id: 'novoVelho', nome: 'B', etapa: 'Entrada', createdAt: ts_(agora - 90 * H) },
  { id: 'novoTentado', nome: 'C', etapa: 'Entrada', createdAt: ts_(agora - H), circuito: { tentativas: 1 } },
  { id: 'atrasado', nome: 'D', etapa: 'Em Contato', tarefasPendentes: [tarefa('Ligação', agora + 9 * H), tarefa('WhatsApp', agora - 30 * H)] },
  { id: 'visitaAgora', nome: 'E', etapa: 'Visita Agendada', tarefasPendentes: [tarefa('Visita', agora - H)] },
  { id: 'visitaPassou', nome: 'F', etapa: 'Visita Agendada', tarefasPendentes: [tarefa('Visita', agora - 3 * H)] },
  { id: 'visitaHoje', nome: 'Gilda Reis', etapa: 'Meet Agendado', tarefasPendentes: [tarefa('Meet', agora + 2.5 * H)] },
  { id: 'proposta', nome: 'H', etapa: 'Negociação', tarefasPendentes: [] },
  { id: 'propostaMarcada', nome: 'I', etapa: 'Negociação', tarefasPendentes: [tarefa('Follow-up', agora + 50 * H)] },
  { id: 'guardado', nome: 'J', etapa: 'Em Contato', guardado: true, tarefasPendentes: [tarefa('Ligação', agora - 99 * H)] },
  { id: 'fechado', nome: 'K', etapa: 'Fechamento', tarefasPendentes: [tarefa('Ligação', agora - 9 * H)] },
  { id: 'descartado', nome: 'L', etapa: 'Descartado' },
];
const ps = P.pendenciasDosLeads(leads, igual, agora); const de = (id) => ps.find((p) => p.id === id);
checa('guardado, fechado e descartado não vão pra fila; o lead sem próximo passo vai (os esquecidos do CRM)', ps.map((p) => p.id), ['novo', 'novoVelho', 'novoTentado', 'atrasado', 'visitaAgora', 'visitaPassou', 'visitaHoje', 'proposta', 'propostaMarcada']);
checa('lead aberto sem nada marcado é o "sumido", com o aviso de que falta o próximo passo', [de('novoVelho').perfil, de('novoTentado').perfil, de('novoTentado').nota], ['sumido', 'sumido', 'Sem próximo passo']);
checa('lead novo que ninguém tentou vira "novo", com o tempo de espera', [de('novo').perfil, de('novo').nota, de('novo').nome], ['novo', 'Chegou há 20 min', 'Lia Souza']);
checa('vale a tarefa mais antiga, não a primeira da lista', de('atrasado').venceMs, agora - 30 * H);
checa('visita acontecendo não é atraso; depois de duas horas é', [de('visitaAgora').perfil, de('visitaPassou').perfil], ['visita', undefined]);
checa('proposta sem próximo passo aparece; com data marcada, espera a data', [de('proposta').emNegociacao, de('propostaMarcada').emNegociacao], [true, undefined]);
checa('cada cliente abre a própria página', de('atrasado').rota, '/dashboard/crm/atrasado/');
checa('nome comprido é encurtado', P.pendenciasDosLeads([{ id: 'x', nome: 'Maria Aparecida dos Santos Oliveira', etapa: 'Negociação' }], igual, agora)[0].nome.length <= 22, true);
checa('data em qualquer formato vira número', [P.emMs(ts_(5)), P.emMs({ seconds: 5 }), P.emMs(new Date(5)), P.emMs('1970-01-01T00:00:00.005Z'), P.emMs(null), P.emMs('nada')], [5, 5000, 5, 5, 0, 0]);
const dn = P.donosPraCaptar({ notas: { a: 'ligar pro dono', b: ' ', c: 'quer 380', d: 'viajou' }, excluidos: { d: true } }, agora);
checa('proprietário: só anotação com texto e imóvel que não foi excluído, no máximo dois', [dn.map((d) => d.id).sort(), dn[0].perfil, P.donosPraCaptar(null, agora)], [['dono-a', 'dono-c'], 'dono', []]);

console.log('\n— O QUE A JANETE OLHA —');
const d = P.diaDaJanete(leads, igual, agora, 2, true);
checa('conta cliente atrasado, com folga pra visita', d.atrasadas, 2);
checa('compromisso de hoje com hora e primeiro nome', d.hoje, [{ nome: 'Gilda', hora: '17h30' }]);
checa('proposta em aberto é a que está sem data', [d.propostas, d.marquei, d.leadEsperando], [1, 2, true]);
checa('esquecido é o aberto sem nada marcado, fora a proposta parada', d.esquecidos, 3);

console.log('\n— ENERGIA E PONTO ADIANTADO —');
const marca = (t, n) => (t === 'Meet' || t === 'Visita') && /marcad/i.test(n) && !/remarcad/i.test(n); const ev = (i) => P.eventosDaInteracao({ timestamp: ts_(agora), ...i }, 'Ana Lima', marca, (id) => (id === 't1' ? 'Visita' : undefined)).map((e) => e.tipo);
checa('contato meu conta; de outro não; importado da lista fria não conta de novo', [ev({ type: 'WhatsApp', por: 'Ana Lima' }), ev({ type: 'Ligação', por: 'Bruno' }), ev({ type: 'Ligação', notes: '☎️ Veio da Ligação Ativa' }), ev({ type: 'Contato' })], [['contato'], [], [], ['contato']]);
checa('marcou, remarcou, fez e tarefa de visita', [ev({ type: 'Visita', notes: 'Visita marcada' }), ev({ type: 'Visita', notes: 'Visita remarcada' }), ev({ type: 'Meet', notes: '✅ Meet realizado' }), ev({ type: 'Tarefa Agendada', taskId: 't1' }), ev({ type: 'Tarefa Agendada', taskId: 'zz' })], [['marcou'], [], ['fez'], ['marcou'], []]);
const f = J.feitosVazios(); f.contatos = [{ cliente: 'a', ms: agora - 5 * H }, { cliente: 'a', ms: agora - H }, { cliente: 'b', ms: agora - H }, { cliente: 'c', ms: agora - 40 * H }]; f.marcouMs = [agora - H]; f.leadsAceitos = [{ chegouMs: agora - 6 * H, aceitoMs: agora - 6 * H, tempoSeg: 30 }];
checa('fôlego: cliente diferente, só de hoje; lead pego gasta; lead sem contato prende; lead extra devolve', [P.folegoDeHoje(f, 0, 0, agora), P.folegoDeHoje(f, 1, 0, agora).energia, P.folegoDeHoje(f, 1, 1, agora).energia], [{ contatos: 2, energia: 2 }, 0, 2]);
const despejo = J.feitosVazios(); despejo.contatos = Array.from({ length: 30 }, (_, i) => ({ cliente: `d${i}`, ms: agora - 60_000 + i * 1000 })); checa('registrar trinta de uma vez vale oito', P.folegoDeHoje(despejo, 0, 0, agora).contatos, 8);
checa('adianta só o que veio depois do último cálculo', (({ contato, marcou, leadRapido }) => [contato, marcou, leadRapido])(P.depoisDoCalculo(f, agora - 2 * H, agora)), [1, 1, 0]);
checa('sem cálculo ainda, adianta o dia inteiro', (({ contato, marcou, leadRapido }) => [contato, marcou, leadRapido])(P.depoisDoCalculo(f, 0, agora)), [2, 1, 1]);
const muito = J.feitosVazios(); muito.contatos = Array.from({ length: 40 }, (_, i) => ({ cliente: `k${i}`, ms: agora - (i < 15 ? 3 : 1) * H })); checa('o teto de 20 contatos por dia vale somando os dois', P.depoisDoCalculo(muito, agora - 2 * H, agora).contato, 5);

console.log('\n— A TURMA —');
const pessoas = { eu: { nome: 'Rita Moura' }, on: { nome: 'Caio Reis', sedeEstilo: 'ajudar' }, off: { nome: 'Caio Brito', sedeRecado: 'No dentista', sedeRecadoDia: hoje }, ontem: { nome: 'Duda Paz', sedeRecado: 'Na praia', sedeRecadoDia: '2027-01-12' }, some: { nome: 'Edu', sedeInvisivel: true }, casa: { nome: 'Imobiliária', tipoConta: 'imobiliaria' } };
const sinais = [{ id: 'on', nome: 'x', sala: 'churrasco', em: agora - 30_000, recado: 'Fazendo   café', nivel: 4 }, { id: 'some', nome: 'Edu', sala: 'crm', em: agora }, { id: 'eu', nome: 'Rita', sala: 'crm', em: agora }, { id: 'fantasma', nome: 'Saiu da casa', sala: 'crm', em: agora }];
const turma = P.aTurma({ sinais, pessoas, eu: 'eu', agoraNoServidor: agora, hoje, pontosTemporada: { off: 300 }, ultimaVenda: { off: '2027-01-11', ontem: '2027-01-02' } });
checa('online primeiro, depois quem está de fora; eu, invisível, conta da casa e ex-colega não aparecem', turma.map((c) => [c.id, !!c.fora]), [['on', false], ['off', true], ['ontem', true]]);
checa('dois Caios na casa ganham a letra do sobrenome', turma.map((c) => c.nome), ['Caio R.', 'Caio B.', 'Duda']);
checa('de fora fica na praia, com o recado de hoje; o de ontem não vale mais', turma.slice(1).map((c) => [c.sala, c.recado]), [['quiosque', 'No dentista'], ['quiosque', undefined]]);
checa('vendeu há até três dias: folga merecida', turma.slice(1).map((c) => !!c.folga), [true, false]);
checa('o jeito vai junto quando a pessoa escolheu; lixo não passa', [turma[0].estilo, turma[1].estilo, P.estiloValido('mandar')], ['ajudar', undefined, undefined]);
checa('nada na lista diz hora nem "visto por último"', turma.some((c) => Object.keys(c).some((k) => /em$|hora|visto|dia/i.test(k) && k !== 'homem')), false);
const on = (x) => P.quemTaOnline([{ id: 'a', nome: 'A', sala: 'crm', em: agora, ...x }], 'eu', agora);
checa('cinco minutos sem sinal, sumiu', [on({ em: agora - 299_000 }).length, on({ em: agora - 301_000 }).length], [1, 0]);
checa('sala que não existe vira recepção; lugar fora do mapa é ignorado', [on({ sala: 'porao' })[0].sala, on({ x: 900, z: 3 })[0].x, on({ x: 1, z: 2 })[0].x], ['recepcao', undefined, 1]);

console.log('\n— QUEM PODE O QUÊ —');
const fechadas = S.SALAS.filter((s) => s.so).map((s) => s.id); const abre_ = (u) => fechadas.filter((id) => P.salasQuePode(u).includes(id));
checa('corretor não vê gestão, máquinas, locação nem lançamento', abre_({ tipoConta: 'corretor-vinculado' }), []);
checa('admin não ganha locação de brinde', abre_({ permissoes: { admin: true } }), ['gerencia']);
checa('desenvolvedor também vê o lançamento', abre_({ permissoes: { developer: true } }), ['stand', 'maquinas']);
checa('dono da casa vê tudo', abre_({ tipoConta: 'imobiliaria' }).length, fechadas.length);
checa('desligada ou sem configuração, só quem tem a tag Sede abre (admin sem a tag não)', [P.podeAbrirSede(undefined, {}), P.podeAbrirSede(false, { permissoes: { admin: true } }), P.podeAbrirSede(false, { permissoes: { sede: true } }), P.podeAbrirSede(true, {}), P.podeAbrirSede('sim', {})], [false, false, true, true, false]);

console.log('\n— CONVERSA E REGIÃO —');
checa('texto vira uma linha, sem caractere invisível, no tamanho certo', [P.limparTexto('  oi\n\ttudo\u200b bem? '), P.limparTexto('a'.repeat(500)).length, P.limparTexto(null)], ['oi tudo bem?', 240, '']);
checa('emoji cortado no meio não vai pro banco', P.limparTexto('a'.repeat(239) + '😀'), 'a'.repeat(239));
checa('canal aberto: geral e sala que existe', ['geral', 'sala:churrasco', 'sala:porao', 'dm:a_b', ''].map(P.canalAberto), [true, true, false, false, false]);
checa('particular: acha o outro lado, e não deixa entrar na dos outros', [P.outroDoDm('dm:a_eu', 'eu'), P.outroDoDm('dm:eu_z', 'eu'), P.outroDoDm('dm:a_b', 'eu'), P.outroDoDm('geral', 'eu'), P.outroDoDm('dm:eu_eu', 'eu')], ['a', 'z', null, null, null]);
checa('região pela metade não derruba o mapa', [P.regiaoValida(null), P.regiaoValida({ placas: ['x'] }), P.regiaoValida({ cidade: 'Vila', predios: [{ nome: 'Um', total: 3, vendidas: 9, lat: '1' }, { total: 2 }] })], [undefined, undefined, { cidade: 'Vila', placas: [], predios: [{ nome: 'Um', total: 3, vendidas: 3 }] }]);
checa('venda assinada conta pelo nome do prédio, sem ligar pra acento', P.vendidasPorPredio([{ nome: 'Farol do Sul' }, { nome: 'Outro' }], [{ status: 'assinada', empreendimento: 'FAROL DO SÚL ' }, { status: 'pendente_confirmacao', empreendimento: 'Farol do Sul' }, { status: 'assinada' }]), { 'Farol do Sul': 1, Outro: 0 });

fs.rmSync(pasta, { recursive: true, force: true });
console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTudo certo.');
process.exit(falhas ? 1 : 0);

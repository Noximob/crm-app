/**
 * Quem pode o quê no banco. Lê o firestore.rules de verdade.
 *   node src/lib/__tests__/regras.test.mjs                 confere
 *   node src/lib/__tests__/regras.test.mjs antigas.rules   mostra antes e depois
 */
import { readFileSync } from 'node:fs';
import { AGORA, lerRegras } from './regrasLeitor.mjs';

const texto = readFileSync(process.env.REGRAS || new URL('../../../firestore.rules', import.meta.url), 'utf8');
const novas = lerRegras(texto);
const antigas = process.argv[2] ? lerRegras(readFileSync(process.argv[2], 'utf8')) : null;

const pessoa = (tipoConta, imobiliariaId, aprovado, permissoes) => ({ nome: 'X', tipoConta, imobiliariaId, aprovado, ...(permissoes ? { permissoes } : {}) });
const banco = {
  'usuarios/corretor': pessoa('corretor-vinculado', 'casa', true), 'usuarios/colega': pessoa('corretor-vinculado', 'casa', true), 'usuarios/pendente': pessoa('corretor-vinculado', 'casa', false), 'usuarios/admin': pessoa('corretor-vinculado', 'casa', true, { admin: true }),
  'usuarios/dono': pessoa('imobiliaria', 'casa', true), 'usuarios/dev': pessoa('corretor-vinculado', 'casa', true, { developer: true }), 'usuarios/donoB': pessoa('imobiliaria', 'outra', true), 'usuarios/novoB': pessoa('corretor-vinculado', 'outra', false),
};
const lead = { imobiliariaId: 'casa', userId: 'corretor', nome: 'X' }; const u = (id, muda = {}) => ({ ...banco[`usuarios/${id}`], ...muda });
const ler = (uid, caminho, antes = lead) => ({ uid, op: 'get', caminho, antes }); const listar = (uid, col, filtro) => ({ uid, op: 'list', caminho: `${col}/x`, antes: filtro }); const criar = (uid, caminho, depois) => ({ uid, op: 'create', caminho, depois }); const mudar = (uid, id, muda) => ({ uid, op: 'update', caminho: `usuarios/${id}`, antes: u(id), depois: u(id, muda) }); const apagar = (uid, id) => ({ uid, op: 'delete', caminho: `usuarios/${id}`, antes: u(id) });

const N = null; const daCasa = { imobiliariaId: 'casa' };
const CASOS = [
  ['Sem login', [
    ['lê a lista de clientes', listar(N, 'leads', daCasa), false], ['lê um cliente', ler(N, 'leads/1'), false], ['lê a lista de pessoas', listar(N, 'usuarios', daCasa), false], ['lê um cadastro', ler(N, 'usuarios/dono', u('dono')), false],
    ['lê metas e vendas por corretor', listar(N, 'metas/casa/contribuicoes', {}), false], ['lê a agenda da casa', listar(N, 'agendaImobiliaria', daCasa), false], ['lê a configuração da TV', ler(N, 'dashboardsTvConfig/casa', {}), false], ['grava um cliente', criar(N, 'leads/9', lead), false],
    ['vê imobiliárias aprovadas no cadastro', listar(N, 'imobiliarias', { aprovado: true }), true], ['vê imobiliárias sem filtro', listar(N, 'imobiliarias', {}), false] ]],
  ['Conta nova, sem aprovação', [
    ['cria o próprio cadastro pendente', criar('novo', 'usuarios/novo', pessoa('corretor-vinculado', 'casa', false)), true], ['cria o próprio cadastro já aprovado', criar('novo', 'usuarios/novo', pessoa('corretor-vinculado', 'casa', true)), false], ['cria o próprio cadastro com permissão', criar('novo', 'usuarios/novo', pessoa('imobiliaria', 'casa', false, { admin: true })), false], ['cria cadastro no nome de outro', criar('novo', 'usuarios/outro', pessoa('corretor-vinculado', 'casa', false)), false],
    ['registra imobiliária pendente', criar('novo', 'imobiliarias/9', { nome: 'X', aprovado: false }), true], ['registra imobiliária já aprovada', criar('novo', 'imobiliarias/9', { nome: 'X', aprovado: true }), false],
    ['lê o próprio cadastro', ler('pendente', 'usuarios/pendente', u('pendente')), true], ['confere se já tem cadastro', ler('novo', 'usuarios/novo', null), true], ['grava o último acesso', mudar('pendente', 'pendente', { lastActiveAt: 1 }), true], ['aprova a si mesma', mudar('pendente', 'pendente', { aprovado: true }), false],
    ['lê clientes', listar('pendente', 'leads', daCasa), false], ['lê a equipe', listar('pendente', 'usuarios', daCasa), false], ['grava cliente', criar('pendente', 'leads/9', lead), false], ['lê vendas', listar('pendente', 'vendas', daCasa), false] ]],
  ['Corretor aprovado', [
    ['lista os próprios clientes', listar('corretor', 'leads', { userId: 'corretor' }), true], ['abre um cliente', ler('corretor', 'leads/1'), true], ['cria cliente', criar('corretor', 'leads/9', lead), true], ['grava tarefa do cliente', criar('corretor', 'leads/1/tarefas/2', { type: 'Meet' }), true], ['lê a equipe', listar('corretor', 'usuarios', daCasa), true], ['vê metas e agenda', listar('corretor', 'metas/casa/contribuicoes', {}), true], ['registra venda', criar('corretor', 'vendas/1', daCasa), true], ['liga notificação', mudar('corretor', 'corretor', { fcmTokens: ['t'] }), true],
    ['vira admin sozinho', mudar('corretor', 'corretor', { permissoes: { admin: true } }), false], ['vira dono sozinho', mudar('corretor', 'corretor', { tipoConta: 'imobiliaria' }), false], ['troca de imobiliária sozinho', mudar('corretor', 'corretor', { imobiliariaId: 'outra' }), false], ['aprova outra pessoa', mudar('corretor', 'pendente', { aprovado: true }), false], ['apaga um colega', apagar('corretor', 'colega'), false], ['muda uma imobiliária', { uid: 'corretor', op: 'update', caminho: 'imobiliarias/casa', antes: { aprovado: true }, depois: { aprovado: false } }, false] ]],
  ['Admin', [ ['lista os clientes da casa', listar('admin', 'leads', daCasa), true], ['lista os clientes de um corretor', listar('admin', 'leads', { userId: 'colega' }), true], ['passa um cliente pra outro', { uid: 'admin', op: 'update', caminho: 'leads/1', antes: lead, depois: { ...lead, userId: 'colega' } }, true], ['apaga um cliente', { uid: 'admin', op: 'delete', caminho: 'leads/1', antes: lead }, true], ['grava configuração do financeiro', criar('admin', 'configFinanceiro/casa', {}), true], ['vira Desenvolvedor sozinho', mudar('admin', 'admin', { permissoes: { admin: true, developer: true } }), false] ]],
  ['Dono da imobiliária', [ ['aprova corretor da casa', mudar('dono', 'pendente', { aprovado: true }), true], ['dá permissão de admin na casa', mudar('dono', 'corretor', { permissoes: { admin: true } }), true], ['liga Desenvolvedor em alguém', mudar('dono', 'corretor', { permissoes: { developer: true } }), false], ['exclui corretor da casa', apagar('dono', 'colega'), true], ['exclui a conta de dono', apagar('dono', 'dono'), false], ['mexe em gente de outra imobiliária', mudar('donoB', 'pendente', { aprovado: true }), false], ['aprova outra imobiliária', { uid: 'dono', op: 'update', caminho: 'imobiliarias/outra', antes: { aprovado: false }, depois: { aprovado: true } }, false] ]],
  ['Desenvolvedor', [ ['aprova gente de qualquer imobiliária', mudar('dev', 'novoB', { aprovado: true }), true], ['liga Desenvolvedor em alguém', mudar('dev', 'dono', { permissoes: { developer: true } }), true], ['aprova uma imobiliária', { uid: 'dev', op: 'update', caminho: 'imobiliarias/outra', antes: { aprovado: false }, depois: { aprovado: true } }, true] ]],
];
// Os blocos da Sede entram depois: só confere quando eles estiverem no arquivo
if (texto.includes('/sedePresenca/')) {
  const em = AGORA; const dia = 864e5; const aqui = { imobiliariaId: 'casa', nome: 'X', sala: 'churrasco', em }; const msg = { imobiliariaId: 'casa', canal: 'geral', de: 'corretor', nome: 'X', texto: 'Bora!', em, expira: new Date(+em + 7 * dia) }; const dm = { ...msg, canal: 'dm:colega_corretor', para: 'colega' }; const bolso = { imobiliariaId: 'casa', moedas: 400, em }; const conf = { imobiliariaId: 'casa', ligada: true };
  const troca = (uid, caminho, antes, depois) => ({ uid, op: 'update', caminho, antes, depois });
  CASOS.push(['A Sede', [
    ['diz onde está', criar('corretor', 'sedePresenca/corretor', aqui), true], ['diz onde OUTRO está', criar('corretor', 'sedePresenca/colega', aqui), false], ['pendente entra na cidade', criar('pendente', 'sedePresenca/pendente', aqui), false], ['anda', troca('corretor', 'sedePresenca/corretor', aqui, { ...aqui, sala: 'crm' }), true], ['vê quem tá online na casa', listar('corretor', 'sedePresenca', daCasa), true], ['outra imobiliária vê quem tá online', listar('donoB', 'sedePresenca', daCasa), false], ['sem login vê quem tá online', listar(N, 'sedePresenca', daCasa), false],
    ['fala no geral', criar('corretor', 'sedeChat/casa/sedeMsgs/1', msg), true], ['fala no nome de outro', criar('colega', 'sedeChat/casa/sedeMsgs/1', msg), false], ['manda texto gigante', criar('corretor', 'sedeChat/casa/sedeMsgs/1', { ...msg, texto: 'x'.repeat(241) }), false], ['manda mensagem particular', criar('corretor', 'sedeChat/dm_colega/sedeMsgs/1', dm), true], ['lê a própria caixa', listar('colega', 'sedeChat/dm_colega/sedeMsgs', {}), true], ['lê a caixa de outro', listar('dono', 'sedeChat/dm_colega/sedeMsgs', {}), false], ['outra imobiliária lê a conversa', listar('donoB', 'sedeChat/casa/sedeMsgs', {}), false],
    ['guarda as próprias moedas', criar('corretor', 'sedeBolso/corretor', bolso), true], ['se dá mil moedas de uma vez', troca('corretor', 'sedeBolso/corretor', bolso, { ...bolso, moedas: 1400 }), false], ['lê o bolso de outro', ler('dono', 'sedeBolso/corretor', bolso), false],
    ['admin liga a Sede', criar('admin', 'sedeConfig/casa', conf), true], ['corretor liga a Sede', criar('corretor', 'sedeConfig/casa', conf), false], ['escolhe a própria aparência', mudar('corretor', 'corretor', { sedeVisual: {} }), true], ['admin escolhe o jeito de alguém', mudar('admin', 'colega', { sedeEstilo: 'ajudar' }), true], ['admin muda o nome de alguém', mudar('admin', 'colega', { nome: 'Y' }), false] ]]);
}
let erros = 0; const sn = (v) => (v ? 'pode' : 'não pode');
for (const [quem, casos] of CASOS) for (const [oque, pedido, espera] of casos) { const deu = novas({ banco, ...pedido }); if (deu !== espera) { erros++; console.error(`ERRO  ${quem}: ${oque} → ${sn(deu)}, esperava ${sn(espera)}`); } if (antigas) console.log(`| ${quem} | ${oque} | ${sn(antigas({ banco, ...pedido }))} | ${sn(deu)} |`); }
const total = CASOS.reduce((n, [, c]) => n + c.length, 0); console.log(erros ? `\n${erros} de ${total} errado(s).` : `\nTudo certo: ${total} casos.`); if (erros) process.exit(1);

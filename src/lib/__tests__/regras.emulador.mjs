/**
 * A palavra final: as regras no emulador oficial do Firestore.
 * Precisa de Java (na versão que o firebase-tools pedir) e internet na primeira vez. Não encosta no banco de verdade
 * (projeto "demo-" só existe no emulador).
 *
 *   npm i --no-save @firebase/rules-unit-testing@4
 *   npx -y firebase-tools emulators:exec --only firestore --project demo-alumma "node src/lib/__tests__/regras.emulador.mjs"
 */
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';

const casa = 'casa'; const pessoa = (tipoConta, aprovado, permissoes, imobiliariaId = casa) => ({ nome: 'X', tipoConta, aprovado, imobiliariaId, ...(permissoes ? { permissoes } : {}) });
const amb = await initializeTestEnvironment({ projectId: 'demo-alumma', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
await amb.clearFirestore();
await amb.withSecurityRulesDisabled(async (c) => {
  const b = c.firestore(); const p = { corretor: pessoa('corretor-vinculado', true), colega: pessoa('corretor-vinculado', true), pendente: pessoa('corretor-vinculado', false), admin: pessoa('corretor-vinculado', true, { admin: true }), dono: pessoa('imobiliaria', true), dev: pessoa('corretor-vinculado', true, { developer: true }) };
  for (const [id, d] of Object.entries(p)) await setDoc(doc(b, 'usuarios', id), d);
  await setDoc(doc(b, 'imobiliarias', casa), { nome: 'Casa', aprovado: true }); await setDoc(doc(b, 'imobiliarias', 'nova'), { nome: 'Nova', aprovado: false });
  const l = writeBatch(b); for (let i = 0; i < 450; i++) l.set(doc(b, 'leads', `l${i}`), { imobiliariaId: casa, userId: 'corretor', nome: 'X' }); await l.commit();
});
const de = (uid) => (uid ? amb.authenticatedContext(uid) : amb.unauthenticatedContext()).firestore(); const leads = (b, ...f) => getDocs(query(collection(b, 'leads'), ...f));
const provas = [
  ['sem login não lê clientes', assertFails, () => leads(de(null), where('imobiliariaId', '==', casa))],
  ['sem login não lê pessoas', assertFails, () => getDocs(collection(de(null), 'usuarios'))],
  ['sem login não lê metas', assertFails, () => getDocs(collection(de(null), 'metas', casa, 'contribuicoes'))],
  ['sem login vê as imobiliárias aprovadas', assertSucceeds, () => getDocs(query(collection(de(null), 'imobiliarias'), where('aprovado', '==', true)))],
  ['sem login não vê as pendentes', assertFails, () => getDocs(collection(de(null), 'imobiliarias'))],
  ['conta nova se cadastra sem aprovação', assertSucceeds, () => setDoc(doc(de('novo'), 'usuarios', 'novo'), pessoa('corretor-vinculado', false))],
  ['conta nova não nasce aprovada', assertFails, () => setDoc(doc(de('esperto'), 'usuarios', 'esperto'), pessoa('corretor-vinculado', true))],
  ['conta nova confere se já existe', assertSucceeds, () => getDoc(doc(de('outra'), 'usuarios', 'outra'))],
  ['pendente lê o próprio cadastro', assertSucceeds, () => getDoc(doc(de('pendente'), 'usuarios', 'pendente'))],
  ['pendente não lê clientes', assertFails, () => leads(de('pendente'), where('imobiliariaId', '==', casa))],
  ['pendente não se aprova', assertFails, () => updateDoc(doc(de('pendente'), 'usuarios', 'pendente'), { aprovado: true })],
  ['corretor lê os clientes dele', assertSucceeds, () => leads(de('corretor'), where('userId', '==', 'corretor'))],
  ['corretor lê a equipe', assertSucceeds, () => getDocs(query(collection(de('corretor'), 'usuarios'), where('imobiliariaId', '==', casa)))],
  ['corretor liga a notificação', assertSucceeds, () => setDoc(doc(de('corretor'), 'usuarios', 'corretor'), { fcmTokens: ['t'] }, { merge: true })],
  ['corretor não vira admin', assertFails, () => updateDoc(doc(de('corretor'), 'usuarios', 'corretor'), { permissoes: { admin: true } })],
  ['corretor não apaga colega', assertFails, () => deleteDoc(doc(de('corretor'), 'usuarios', 'colega'))],
  // Os lotes grandes do admin (transferir, ajustar etapa, excluir corretor) passam de 20 gravações:
  // se este falhar, as regras NÃO podem ser publicadas assim.
  ['admin grava 450 clientes num lote', assertSucceeds, () => { const b = de('admin'); const l = writeBatch(b); for (let i = 0; i < 450; i++) l.update(doc(b, 'leads', `l${i}`), { userId: 'colega' }); return l.commit(); }],
  ['dono aprova corretor da casa', assertSucceeds, () => updateDoc(doc(de('dono'), 'usuarios', 'pendente'), { aprovado: true })],
  ['dono não liga Desenvolvedor', assertFails, () => updateDoc(doc(de('dono'), 'usuarios', 'corretor'), { permissoes: { developer: true } })],
  ['dono exclui corretor da casa', assertSucceeds, () => deleteDoc(doc(de('dono'), 'usuarios', 'colega'))],
  ['Desenvolvedor aprova imobiliária', assertSucceeds, () => updateDoc(doc(de('dev'), 'imobiliarias', 'nova'), { aprovado: true })],
];
let erros = 0; for (const [nome, espera, faz] of provas) { try { await espera(faz()); console.log('ok   ', nome); } catch (e) { erros++; console.error('ERRO ', nome, '→', e.message); } }
await amb.cleanup(); console.log(erros ? `\n${erros} de ${provas.length} errado(s).` : `\nTudo certo: ${provas.length} provas.`); process.exit(erros ? 1 : 0);

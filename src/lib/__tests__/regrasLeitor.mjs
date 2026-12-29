/**
 * Leitor de firestore.rules pra teste: lê o arquivo DE VERDADE e responde "pode ou
 * não pode". Cobre só o que as nossas regras usam. Na dúvida nega: qualquer erro
 * dentro de um `allow` derruba aquele allow (pior caso). Não substitui o emulador
 * oficial (regras.emulador.mjs), que é quem dá a palavra final.
 */
const ER = /\s+|\/\/[^\n]*|('(?:[^'\\]|\\.)*'|\d+|[A-Za-z_]\w*|\|\||&&|==|!=|<=|>=|=\*\*|[{}()[\],.;:!<>=/$?+-])/gy;
function fichas(txt) { const f = []; ER.lastIndex = 0; while (ER.lastIndex < txt.length) { const i = ER.lastIndex; const m = ER.exec(txt); if (!m) throw new Error(`regra: não entendi "${txt.slice(i, i + 40)}"`); if (m[1]) f.push(m[1]); } return f; }

/** A hora do "servidor" nos testes */
export const AGORA = new Date('2027-01-04T12:00:00Z');

export function lerRegras(txt) {
  const f = fichas(txt); let i = 0; const ve = (n = 0) => f[i + n]; const pega = (x) => { if (x && f[i] !== x) throw new Error(`regra: esperava ${x}, veio ${f[i]}`); return f[i++]; };
  const lista = (fim) => { const l = []; while (ve() !== fim) { l.push(ou()); if (ve() === ',') pega(); } pega(fim); return l; };
  const ou = () => { let a = e(); while (ve() === '||') { pega(); const b = e(); const x = a; a = (c) => x(c) || b(c); } return a; };
  const e = () => { let a = cmp(); while (ve() === '&&') { pega(); const b = cmp(); const x = a; a = (c) => x(c) && b(c); } return a; };
  const soma = () => { let a = un(); while (ve() === '+' || ve() === '-') { const o = pega(); const b = un(); const x = a; a = (c) => { const p = x(c); const q = b(c); if ((typeof p === 'string') !== (typeof q === 'string')) throw new Error('soma de texto com número'); return typeof p === 'string' ? p + q : o === '+' ? Number(p) + Number(q) : p - q; }; } return a; };
  const igual = (x, y) => (x instanceof Date && y instanceof Date ? x.getTime() === y.getTime() : x === y);
  const EH = { string: (v) => typeof v === 'string', number: (v) => typeof v === 'number', int: (v) => Number.isInteger(v), bool: (v) => typeof v === 'boolean', timestamp: (v) => v instanceof Date, list: (v) => Array.isArray(v), map: (v) => !!v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date) };
  const cmp = () => { const a = soma(); const o = ve(); if (o === 'is') { pega(); const t = pega(); if (!EH[t]) throw new Error(`tipo ${t}?`); return (c) => EH[t](a(c)); } if (!['==', '!=', 'in', '<', '>', '<=', '>='].includes(o)) return a; pega(); const b = soma(); return (c) => { const x = a(c); const y = b(c); if (o === '==') return igual(x, y); if (o === '!=') return !igual(x, y); if (o === 'in') return Array.isArray(y) ? y.includes(x) : Object.hasOwn(y, x); return o === '<' ? x < y : o === '>' ? x > y : o === '<=' ? x <= y : x >= y; }; };
  const un = () => { if (ve() === '!') { pega(); const a = un(); return (c) => { const v = a(c); if (typeof v !== 'boolean') throw new Error('! em valor que não é sim ou não'); return !v; }; } return pos(); };
  const caminho = () => { const p = []; while (ve() === '/') { pega(); if (ve() === '$') { pega(); pega('('); const x = ou(); pega(')'); p.push(x); } else { const t = pega(); p.push(() => t); } } return (c) => p.map((x) => x(c)); };
  const pos = () => {
    let a; const t = ve();
    if (t === '/') a = caminho(); else if (t === '(') { pega(); a = ou(); pega(')'); } else if (t === '[') { pega(); const l = lista(']'); a = (c) => l.map((x) => x(c)); } else if (t === '{') { pega(); pega('}'); a = () => ({}); } else if (t === 'duration') { pega(); a = () => ({}); } else if (t[0] === "'") { pega(); a = () => t.slice(1, -1); } else if (/^\d/.test(t)) { pega(); a = () => Number(t); } else if (t === 'true' || t === 'false') { pega(); a = () => t === 'true'; } else if (t === 'null') { pega(); a = () => null; } else {
      pega(); if (ve() === '(') { pega(); const l = lista(')'); a = (c) => { const v = l.map((x) => x(c)); if (t === 'get') return c.pega(v[0]); const fn = c.fn[t]; if (!fn) throw new Error(`função ${t}?`); return fn.corpo({ ...c, vars: { ...fn.vars(), ...Object.fromEntries(fn.args.map((n, k) => [n, v[k]])) } }); }; } else a = (c) => { if (t in c.vars) return c.vars[t]; if (t === 'request') return c.request; if (t === 'resource') return c.resource; throw new Error(`${t}?`); };
    }
    while (ve() === '.') { pega(); const n = pega(); const x = a; if (ve() === '(') { pega(); const l = lista(')'); a = (c) => metodo(x(c), n, l.map((y) => y(c))); } else a = (c) => { const o = x(c); if (o === null || o === undefined || !Object.hasOwn(o, n)) throw new Error(`campo ${n} não existe`); return o[n]; }; }
    return a;
  };
  const metodo = (o, n, v) => {
    if (n === 'get') { let q = o; for (const k of Array.isArray(v[0]) ? v[0] : [v[0]]) { if (q === null || typeof q !== 'object' || !Object.hasOwn(q, k)) return v[1]; q = q[k]; } return q; }
    if (n === 'diff') { const [de, pra] = [v[0], o]; return { affectedKeys: [...new Set([...Object.keys(de), ...Object.keys(pra)])].filter((k) => JSON.stringify(de[k]) !== JSON.stringify(pra[k])) }; }
    if (n === 'value') return v[0] * { s: 1e3, m: 6e4, h: 36e5, d: 864e5, w: 6048e5 }[v[1]]; if (n === 'matches') return new RegExp(`^(?:${v[0]})$`).test(o);
    if (n === 'affectedKeys') return o.affectedKeys; if (n === 'hasAny') return o.some((x) => v[0].includes(x)); if (n === 'keys') return Object.keys(o); if (n === 'hasOnly') return o.every((x) => v[0].includes(x)); if (n === 'size') return o.length ?? Object.keys(o).length;
    throw new Error(`método ${n}?`);
  };
  const allows = [];
  const bloco = (trilha, fnPai) => {
    const fn = { ...fnPai }; pega('{'); const meus = [];
    while (ve() !== '}') {
      if (ve() === 'function') { pega(); const nome = pega(); pega('('); const args = []; while (ve() !== ')') { args.push(pega()); if (ve() === ',') pega(); } pega(')'); pega('{'); pega('return'); const corpo = ou(); if (ve() === ';') pega(); pega('}'); fn[nome] = { args, corpo, vars: () => fn.__vars || {} }; } else if (ve() === 'allow') { pega(); const ops = []; while (ve() !== ':' && ve() !== ';') { const o = pega(); if (o !== ',') ops.push(o); } let cond = () => true; if (ve() === ':') { pega(); pega('if'); cond = ou(); } if (ve() === ';') pega(); meus.push({ ops, cond }); } else if (ve() === 'match') { pega(); const novo = [...trilha]; while (ve() === '/') { pega(); if (ve() === '{') { pega(); const n = pega(); const resto = ve() === '=**'; if (resto) pega(); pega('}'); novo.push({ n, resto }); } else novo.push({ fixo: pega() }); } bloco(novo, fn); } else throw new Error(`regra: ${ve()}?`);
    }
    pega('}'); meus.forEach((m) => allows.push({ trilha, fn, ...m }));
  };
  while (i < f.length) { if (ve() === 'rules_version') { pega(); pega('='); pega(); if (ve() === ';') pega(); } else if (ve() === 'service') { pega(); while (ve() !== '{') pega(); bloco([], {}); } else throw new Error(`regra: ${ve()}?`); }

  const casa = (trilha, p) => { const v = {}; let k = 0; for (const t of trilha) { if (t.resto) { v[t.n] = p.slice(k).join('/'); return v; } if (k >= p.length) return null; if (t.fixo ? t.fixo !== p[k] : false) return null; if (t.n) v[t.n] = p[k]; k++; } return k === p.length ? v : null; };
  const GRUPO = { read: ['get', 'list'], write: ['create', 'update', 'delete'] };
  /** pedido: { uid, op: get|list|create|update|delete, caminho, antes, depois, banco }. Em `list`, `antes` é só o que o filtro da busca garante. */
  return function pode({ uid = null, op, caminho: cam, antes = null, depois = null, banco = {}, agora = AGORA }) {
    const p = ['databases', '(default)', 'documents', ...cam.split('/')]; const doc = (d) => (d ? { data: d } : null);
    return allows.some((a) => {
      if (!a.ops.some((o) => o === op || GRUPO[o]?.includes(op))) return false; const vars = casa(a.trilha, p); if (!vars) return false;
      const fn = Object.fromEntries(Object.entries(a.fn).map(([k, x]) => [k, { ...x, vars: () => vars }]));
      try { return a.cond({ vars, fn, request: { auth: uid ? { uid } : null, method: op, time: agora, resource: doc(depois) }, resource: doc(antes), pega: (q) => doc(banco[q.slice(3).join('/')]) }) === true; } catch { return false; }
    });
  };
}

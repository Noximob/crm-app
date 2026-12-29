/**
 * A SEDE — o mundo (Three.js). Não sabe nada de CRM nem de React: recebe
 * ordens (mostrar colega, soltar lead, subir andar) e avisa o que o jogador fez.
 * Quem liga isto ao CRM é components/sede/SedeJogo.tsx.
 *
 *   salas.ts     a planta: onde fica cada sala e qual aba ela abre
 *   obra.ts      canteiro: junta peças paradas em InstancedMesh
 *   moveis.ts    o que tem dentro de cada sala
 *   cenario.ts   praia, céu, prédio, campinho, cidade
 *   boneco.ts    os bonecos
 *   gente3d.ts   os clientes na rua e a costela da semana
 *   caminhos.ts  colisão e rota (testável sem 3D)
 *
 * Desempenho: o mundo mede o próprio ritmo e tira brilho/sombra sozinho se o
 * aparelho não aguentar. No celular já nasce no modo leve.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { RenderPixelatedPass } from 'three/examples/jsm/postprocessing/RenderPixelatedPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Boneco, limparGeometrias, materialDeGente, pelar, type Acao, type Estado } from './boneco';
import { Grade, RAIO, type Ponto } from './caminhos';
import { MORROS, montarCenario, montarIlhas, novoAndar, type Cenario } from './cenario';
import { placasDaCidade, desenharRelogio, escreverPorta, letreiro, mobiliar, montarCasca, type Vivos } from './moveis';
import { Obra, type Assento } from './obra';
import { Cliente3D, FogoDeChao, limparSinais } from './gente3d';
import { FICHAS, fichaDe, type Solto } from './rua';
import { lugarDosPredios, placaDoPredio, type Regiao } from './regiao';
import type { Estilo } from './bolso';
import { JEITO } from './jeitos';
import { BALCAO, CAMPINHO, FILA, FUMODROMO, ISOPOR, JANETE, MUNDO, PREDIO, FOGO, REDES, SALAS, VISUAL_JANETE, salaDe, visualDe, type AlvoId, type PontoId, type Pose, type SalaId, type Visual } from './salas';
import { limparTexturas } from './texturas';
import { montarTerreno, passoTerreno, type Terreno } from './terreno';

export interface Colega {
  id: string; nome: string; sala: SalaId; visual?: Visual | null; nivel?: number;
  /** ao vivo: onde a pessoa está indo agora. Sem isso (ou com `ocupado`), ela senta num lugar da sala. */
  x?: number; z?: number; ocupado?: boolean;
  /** o que a pessoa escreveu que tá fazendo */
  recado?: string;
  /** não tá online: descansa na rede da praia. `folga`: vendeu há pouco e tirou o dia, merece destaque. */
  fora?: boolean; folga?: boolean;
  /** o que move a pessoa (vem do banco) */
  estilo?: Estilo;
}
export type Hora = 'dia' | 'tarde' | 'noite';
export type Gesto = 'acena' | 'pula' | 'danca' | 'joinha' | 'palmas' | 'ri';
/** O som de cada interação (quem toca é a tela: o mundo não tem som) */
export type SomDoMundo = 'palma' | 'brinde' | 'abre' | 'cao';
export interface OpcoesMundo {
  nome: string;
  visual: Visual;
  /** salas que esta pessoa pode usar (as outras aparecem, mas de porta fechada) */
  pode?: SalaId[];
  leve?: boolean;
  semMovimento?: boolean;
  /** não mexe na qualidade sozinho (testes) */
  qualidadeFixa?: boolean;
  /** qualidade em que o aparelho ficou da última vez: 0 (tudo ligado) a 3 (o mais leve) */
  nivel?: number; aoNivel?: (n: number) => void;
  aoChegarPerto: (p: AlvoId | null) => void;
  aoUsar: (p: AlvoId) => void;
  /** dá pra pegar lead agora? (energia) */
  podeLead?: () => boolean;
  aoNegarLead?: () => void;
  aoPegarLead: (x: number, z: number) => void;
  aoAgradar?: () => void;
  /** a Nega lambeu o boneco da pessoa: ainda tem sorte hoje? e paga a sorte */
  podeSorteNega?: () => boolean; aoSorteNega?: () => void;
  /** entrou numa sala (ou saiu pra rua) */
  aoSala?: (s: SalaId | null) => void;
  /** começou a andar pra (x, z), ou parou lá: é o que os outros precisam saber */
  aoAndar?: (x: number, z: number) => void;
  /** sentou (ou deitou na rede) num lugar; null = levantou. `perto`: os colegas sentados do lado */
  aoSentar?: (a: Assento | null, perto?: string[]) => void;
  aoSom?: (s: SomDoMundo) => void;
}
interface Npc extends Colega { b: Boneco; caminho: Ponto[]; lugar: { x: number; z: number; giro: number; pose: Pose } | null; espera: number }
interface Particula { p: THREE.Vector3; v: THREE.Vector3; vida: number; total: number; cor: THREE.Color; tam: number; gira: number; peso: number }
interface NaRua { s: Solto; b: Cliente3D; pos: THREE.Vector3; caminho: Ponto[]; espera: number; el: HTMLDivElement; preso: boolean; /** foi atendido e vai embora andando (some no fim do caminho) */ saindo?: number }
interface Alvo { id: PontoId; x: number; z: number; cor: string; giro: number; pose: Pose; raio: number }

const V3 = THREE.Vector3;
/** Andar e patinete, em metros por segundo. O passo do boneco acompanha a velocidade (boneco.ts), então o pé não escorrega. */
const ANDA = 5.2; const CORRE = 12;
const N_PART = 520;
/** Quanto dura cada gesto de reação e o que aparece no balãozinho */
const GESTO_DURA: Record<'joinha' | 'palmas' | 'ri', number> = { joinha: 1.5, palmas: 1.9, ri: 1.6 };
const EMOJI: Record<'joinha' | 'palmas' | 'ri', string> = { joinha: '👍', palmas: '👏', ri: '😂' };
const RUA: Ponto[] = [[-28, -7.4], [-21.5, 0], [-15, 11.4], [-8.7, 2], [0, 10.4], [8.7, 1], [15, 11.4], [21, 0], [28, 11], [-23, 16], [-9.7, 18], [4.8, 19], [18.7, 18], [-14, 24], [8, 27], [24, 26], [39, 4], [40, 16], [-3, -6.4], [31, -7], [-58, 37], [-64, 41], [-50, 40], [-60, 60.6], [-30, 60.6], [-48, 52]];

type Luz = { alto: string; baixo: string; nevoa: string; hemi: string; chao: string; hemiF: number; sol: string; solF: number; angulo: [number, number, number]; grama: string; areia: string; mar: string; pedra: string; borda: string; exp: number; bloom: number; sala: number; aceso: number; ambiente: number };
const LUZ: Record<Hora, Luz> = {
  dia: { alto: '#3a8ee0', baixo: '#cfe5f4', nevoa: '#d4e6f2', hemi: '#dcebff', chao: '#a89c8a', hemiF: 0.95, sol: '#fff0d6', solF: 3.0, angulo: [-15, 25, 17], grama: '#8dbd5f', areia: '#f0ddb4', mar: '#27a2c6', pedra: '#e6e5e2', borda: '#f5f5f2', exp: 1.02, bloom: 0.1, sala: 0, aceso: 0.45, ambiente: 0.34 },
  tarde: { alto: '#7a90cc', baixo: '#ffd2a6', nevoa: '#f3d3b4', hemi: '#f3ecf2', chao: '#a8917c', hemiF: 1.0, sol: '#ffcf9a', solF: 3.15, angulo: [-22, 17, 17], grama: '#b4c786', areia: '#f1dfc0', mar: '#629eae', pedra: '#ecdcc9', borda: '#fff1e0', exp: 1.02, bloom: 0.18, sala: 7, aceso: 0.75, ambiente: 0.36 },
  noite: { alto: '#111a33', baixo: '#43546f', nevoa: '#313e55', hemi: '#b2bdd2', chao: '#5b5c5e', hemiF: 1.3, sol: '#c3d0ff', solF: 1.5, angulo: [14, 25, 12], grama: '#6d8f72', areia: '#b3aaa4', mar: '#35638f', pedra: '#a9adb1', borda: '#cfd2d4', exp: 1.1, bloom: 0.26, sala: 30, aceso: 1.0, ambiente: 0.24 },
};

/** Revelação da foto: menos açúcar, luz quente, sombra fria e um escurinho nos cantos */
const REVELA = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, 1.1); c = mix(c * vec3(0.95, 0.985, 1.05), c * vec3(1.03, 1.0, 0.955), smoothstep(0.12, 0.75, l)); c = (c - 0.5) * 1.07 + 0.505;
      vec2 d = vUv - 0.5; c *= 1.0 - smoothstep(0.16, 0.62, dot(d, d)) * 0.2; gl_FragColor = vec4(c, 1.0); }`,
};

export class Mundo {
  private cena = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(37, 1, 0.4, 260);
  private orto = new THREE.OrthographicCamera(-1, 1, 1, -1, -60, 160);
  private render: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null; private bloom: UnrealBloomPass | null = null; private ao: GTAOPass | null = null;
  private compPlano: EffectComposer | null = null; private retro = false; private compPixel: EffectComposer | null = null; private pixel: RenderPixelatedPass | null = null;
  private ob: Obra; private cen: Cenario; private vivos: Vivos; private grade: Grade;
  private paredes = new Map<SalaId, THREE.Group>(); private alturaParede = new Map<SalaId, number>();
  private camadaTexto: HTMLDivElement; private placas2D: { el: HTMLDivElement; p: THREE.Vector3 }[] = [];
  private raf = 0; private relogio = new THREE.Clock(); private tempo = 0; private morto = false;

  private eu: Boneco; private pos = new V3(0, 0.05, 4.9); private rumo = 0;
  private teclas = new Set<string>(); private alav = new THREE.Vector2(); private correndo = false;
  private caminho: Ponto[] = []; private usarAoChegar: AlvoId | null = null; private pertoDe: AlvoId | null = null;
  private travado = false; private emPainel: AlvoId | null = null; private entrada = true; private gesto = 0; private fica: PontoId | null = null;
  private alvos: Alvo[]; private aneis = new Map<PontoId, THREE.Mesh>(); private objetivo: AlvoId | null = null; private seta!: THREE.Mesh; private marca!: THREE.Mesh;
  private rastro: THREE.Vector3[] = []; private cliente: { b: Boneco; pos: THREE.Vector3 } | null = null;
  private npcs = new Map<string, Npc>(); private janete: Boneco;
  private terreno!: Terreno;
  /** lugares de sentar (obra.ts) e onde a pessoa está sentada agora */
  private assentos: Assento[] = []; private noAssento: number | null = null; private indoSentar: number | null = null;
  /** velocidade de agora: arranca e freia macio */
  private velAgora = 0; private dirAnda = { x: 0, z: 1 };
  /** onde a pessoa pegou a cerveja (ou o cigarro): andou pra longe, larga */
  private itemDe: { x: number; z: number } | null = null; private tragava = false;
  /** os avisos em cima das salas (atrasados no CRM, visita de hoje na agenda) */
  private selosEl = new Map<SalaId, { el: HTMLDivElement; p: THREE.Vector3 }>();
  /** o "E" que aparece em cima do que dá pra usar */
  private dicaEl!: HTMLButtonElement; private anelPerto!: THREE.Mesh;
  /** Sombra. No nível 0 tudo projeta sombra a cada quadro. Nos outros, a sombra da cidade parada só é refeita
   *  quando a pessoa anda uns metros, quando algo grande se mexe (parede, portão, andar novo) ou a cada pouco;
   *  e cada boneco ganha uma sombrinha embaixo (uma malha só pra todos). Sai quase de graça, até em notebook fraco. */
  private sombraCentro = new V3(1e9, 0, 0); private sombraT = 0; private sombraSuja = true; private sombrinhas!: THREE.InstancedMesh; private m4 = new THREE.Matrix4();
  private negaEl: HTMLDivElement | null = null; private proxSorte = 25; private veu: HTMLDivElement | null = null; private cortarCamera = false;
  private cao = { raiz: new THREE.Group(), pernas: [] as THREE.Object3D[], rabo: new THREE.Group(), cabeca: new THREE.Group(), pos: new V3(6, 0.05, 11), caminho: [] as Ponto[], espera: 2, feliz: 0, rumo: 0, corre: false, deita: 0, proxCorrida: 35, lambe: 0, indoLamber: false, tombo: 0, miolo: new THREE.Group(), lingua: null as THREE.Object3D | null, zz: 0,
    /** recebendo carinho (sentada de frente), de barriga pra cima, mastigando o petisco; `senta` e `costas` são a mistura da pose */
    colo: 0, barriga: 0, come: 0, senta: 0, costas: 0, alvo: new V3(),
    /** buscando a bolinha: indo, voltando com ela na boca, esperando a próxima */
    busca: '' as '' | 'indo' | 'volta' | 'espera', buscaT: 0 };
  /** a bolinha de tênis da Nega */
  private bolinha: { m: THREE.Mesh; v: THREE.Vector3; estado: 'guardada' | 'ar' | 'chao' | 'boca' } | null = null;
  /** a pessoa está fazendo alguma coisa com a Nega: fica de frente pra ela */
  private comNega = 0;
  private salaAgora: SalaId | null = null; private negou = 0; private meuRecado = '';
  private rua = new Map<string, NaRua>(); private fogo: FogoDeChao; private fogoEl: HTMLDivElement;
  private aperto: { id: string; t: number; fim: () => void } | null = null; private seguePet = false; private grupoIlhas = new THREE.Group(); private poste: THREE.Group | null = null; private placasIlha: { el: HTMLDivElement; p: THREE.Vector3 }[] = []; private publicado = { x: 0, z: 0, t: 0, anda: false };

  private hemi = new THREE.HemisphereLight(); private sol = new THREE.DirectionalLight(); private luzes: { l: THREE.PointLight; alvo: SalaId | null; f: number }[] = [];
  private andares: THREE.Group[] = []; private lead: { g: THREE.Group; feixe: THREE.Mesh; y: number; x: number; z: number } | null = null; private lugarLead = 0;
  private particulas: Particula[] = []; private malhaPart!: THREE.InstancedMesh; private avisos: { el: HTMLDivElement; p: THREE.Vector3; t: number }[] = [];

  private quadro = 0; private voo = false; private depo = false; private passeando = false; private aoParar: (() => void) | null = null;
  private zoom = 1; private cinema: { ate: number; olhar: THREE.Vector3; de: THREE.Vector3 } | null = null;
  private camPos = new V3(3, 3.4, 12); private camOlhar = new V3(-2, 1.2, 4); private plano = false; private luz: Luz = LUZ.dia; private horaAtual: Hora = 'dia'; private festa = 0;
  private larg = 1; private alt = 1; private ritmo = { n: 0, soma: 0, nivel: 0 }; private forcaLeve = false;
  private obs: ResizeObserver; private desligar: (() => void)[] = [];
  private tmp = new V3(); private corLed = new THREE.Color();

  constructor(private el: HTMLElement, private op: OpcoesMundo) {
    const leve = !!op.leve;
    this.render = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); this.ritmo.nivel = leve ? 0 : op.nivel ?? this.palpite(); this.render.shadowMap.autoUpdate = false;
    this.render.toneMapping = THREE.NeutralToneMapping;
    this.render.shadowMap.enabled = !leve; this.render.shadowMap.type = THREE.PCFSoftShadowMap;
    const tela = this.render.domElement; tela.className = 'sd-tela'; tela.setAttribute('role', 'img'); tela.setAttribute('aria-label', 'Sede virtual. Use o botão Mapa para ir direto a uma sala.');
    el.appendChild(tela);
    this.camadaTexto = document.createElement('div'); this.camadaTexto.className = 'sd-textos'; this.camadaTexto.setAttribute('aria-hidden', 'true'); el.appendChild(this.camadaTexto);

    if (!leve) { const pm = new THREE.PMREMGenerator(this.render); this.cena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); }
    this.ob = new Obra(this.cena, leve);
    this.montarLuz();
    this.cen = montarCenario(this.ob, this.cena);
    this.terreno = montarTerreno(this.ob, this.cena);
    SALAS.forEach((s) => { this.paredes.set(s.id, montarCasca(this.ob, this.cena, s)); this.alturaParede.set(s.id, 1); });
    this.vivos = mobiliar(this.ob, this.cena, SALAS, this.paredes);
    desenharRelogio(this.vivos.relogio);
    this.ob.bloquear(FOGO.x, FOGO.z - 0.3, 3.6, 3.4);
    this.ob.concluir(); // a cidade parada vira poucas malhas
    this.grade = new Grade(this.ob.blocos, MUNDO); this.assentos = this.ob.assentos;

    const pode = new Set(op.pode || SALAS.map((s) => s.id));
    this.alvos = [{ id: 'janete' as PontoId, x: JANETE.ponto[0], z: JANETE.ponto[1], cor: JANETE.cor, giro: Math.PI, pose: 'pe' as Pose, raio: 1.6 }, { id: 'balcao' as PontoId, x: BALCAO.x, z: BALCAO.z, cor: '#ff4d7d', giro: Math.PI / 2, pose: 'pe' as Pose, raio: 1.7 }, ...SALAS.filter((s) => pode.has(s.id)).map((s) => ({ id: s.id as PontoId, x: s.ponto[0], z: s.ponto[1], cor: s.cor, giro: s.giro, pose: s.pose || 'pe', raio: 1.55 }))];
    this.placas2D = SALAS.map((s) => { const el = document.createElement('div'); el.className = 'sd-placa'; el.textContent = s.nome; el.style.borderColor = s.cor; el.style.display = 'none'; this.camadaTexto.appendChild(el); return { el, p: new V3(s.id === 'captacao' ? s.x + 2.1 : s.x, s.aberta ? 3.9 : 3.2, s.id === 'captacao' ? s.z + 1.5 : s.z - s.d / 2) }; });
    this.cena.add(this.grupoIlhas); this.montarSinais(); this.montarCao(); this.montarSombrinhas(); this.montarTrilha();
    this.fogo = new FogoDeChao(this.ob); this.fogo.raiz.position.set(FOGO.x, 0, FOGO.z); this.cena.add(this.fogo.raiz); this.fogoEl = document.createElement('div'); this.fogoEl.className = 'sd-chefe'; this.fogoEl.innerHTML = '<b></b><span><i></i></span>'; this.camadaTexto.appendChild(this.fogoEl);

    this.janete = new Boneco(this.ob, VISUAL_JANETE, 1.04); this.janete.raiz.position.set(JANETE.x, 0.06, JANETE.z); this.cena.add(this.janete.raiz); this.rotular(this.janete, `${JANETE.nome}, gerente`, 'sd-janete');
    this.eu = this.criar(op.visual, op.nome, 'sd-eu'); this.eu.raiz.position.copy(this.pos);
    if (!leve) { this.montarFiltros(); if (this.ao) this.ao.enabled = this.ritmo.nivel === 0; }
    this.sombraDeGente(); this.ouvir();
    this.obs = new ResizeObserver(() => this.medir()); this.obs.observe(el); this.medir();
    this.hora('dia');
    this.camEntrada(this.camPos, this.camOlhar);
    this.laco();
  }

  // ── Montagem ───────────────────────────────────────────────────────────────
  private montarLuz() {
    this.cena.add(this.hemi, this.sol, this.sol.target); this.cena.fog = new THREE.Fog('#ffffff', 48, 150);
    this.sol.castShadow = !this.op.leve; const s = this.sol.shadow; s.mapSize.set(2048, 2048); s.camera.left = s.camera.bottom = -25; s.camera.right = s.camera.top = 25; s.camera.near = 2; s.camera.far = 85; s.bias = -0.0005; s.normalBias = 0.045; s.radius = 3;
    const n = this.op.leve ? 2 : 4; for (let i = 0; i < n; i++) { const l = new THREE.PointLight('#ffffff', 0, 19, 1.25); l.position.set(0, 5.2, 0); this.cena.add(l); this.luzes.push({ l, alvo: null, f: 0 }); }
  }
  private montarSinais() {
    this.alvos.forEach((a) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.74, 0.96, 44), new THREE.MeshBasicMaterial({ color: a.cor, transparent: true, opacity: 0.8, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(a.x, 0.115, a.z); m.renderOrder = 1; this.cena.add(m); this.aneis.set(a.id, m); });
    this.marca = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.36, 28), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); this.marca.rotation.x = -Math.PI / 2; this.marca.position.y = 0.13; this.marca.renderOrder = 1;
    const f = new THREE.Shape(); f.moveTo(0, 0.62); f.lineTo(0.46, 0); f.lineTo(0.17, 0); f.lineTo(0.17, -0.42); f.lineTo(-0.17, -0.42); f.lineTo(-0.17, 0); f.lineTo(-0.46, 0); f.closePath();
    const g = new THREE.ExtrudeGeometry(f, { depth: 0.1, bevelEnabled: false }); g.rotateX(Math.PI / 2); this.seta = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffd04a', toneMapped: false })); this.seta.visible = false;
    this.malhaPart = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), N_PART); this.malhaPart.frustumCulled = false; this.malhaPart.count = 0; this.malhaPart.setColorAt(0, new THREE.Color());
    this.cena.add(this.marca, this.seta, this.malhaPart);
    // brilho embaixo da cadeira (ou da Nega) quando dá pra usar, e o "E" flutuando em cima
    this.anelPerto = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 36), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); this.anelPerto.rotation.x = -Math.PI / 2; this.anelPerto.renderOrder = 1; this.cena.add(this.anelPerto);
    const d = document.createElement('button'); d.type = 'button'; d.tabIndex = -1; d.className = 'sd-dica3d'; d.innerHTML = '<kbd>E</kbd><span></span>'; d.style.display = 'none';
    d.addEventListener('click', (ev) => { ev.stopPropagation(); if (this.pertoDe && !this.travado) this.op.aoUsar(this.pertoDe); }); this.camadaTexto.appendChild(d); this.dicaEl = d;
  }
  /** A Nega, a cachorra da Nox: preta, de olho caramelo, gordinha e de rabo grosso. Sorri, abana o rabo pra todo mundo,
   *  de vez em quando dá uma corridinha e depois deita pra descansar um tempão. Gosta de carinho. */
  private montarCao() {
    const c = this.cao; const k = c.miolo; k.position.y = 0.43; c.raiz.add(k);
    const m = (g: THREE.BufferGeometry, cor: string, x: number, y: number, z: number, pai: THREE.Object3D = k, brilho = 0) => { const q = new THREE.Mesh(g, this.ob.mat(cor, brilho, brilho > 0, true)); q.position.set(x, y, z); q.castShadow = !this.op.leve; pai.add(q); return q; };
    const pelo = '#211d20'; const focinho = '#2f2a2d';
    // corpo roliço (mais largo que alto) e a barriga
    const corpo = m(new THREE.CapsuleGeometry(0.21, 0.4, 6, 14), pelo, 0, 0, 0); corpo.rotation.x = Math.PI / 2; corpo.scale.set(1.18, 1, 1.05);
    m(new THREE.CapsuleGeometry(0.17, 0.3, 4, 10), '#2a2528', 0, -0.07, 0.02).rotation.x = Math.PI / 2;
    // cabeça: focinho largo, nariz brilhando, olho caramelo e a boca aberta com a língua de fora
    c.cabeca.position.set(0, 0.21, 0.38); k.add(c.cabeca); m(new THREE.SphereGeometry(0.21, 18, 14), pelo, 0, 0.06, 0, c.cabeca).scale.set(1.05, 0.95, 1);
    m(new THREE.CapsuleGeometry(0.095, 0.1, 4, 10), focinho, 0, -0.005, 0.19, c.cabeca).rotation.x = Math.PI / 2; m(new THREE.SphereGeometry(0.048, 10, 8), '#0c0a0b', 0, 0.035, 0.335, c.cabeca, 0.15);
    // língua e pernas ficam num grupo cada (são ossos): mexer nelas é mexer no grupo
    c.lingua = new THREE.Group(); c.lingua.position.set(0, -0.085, 0.27); c.lingua.rotation.x = 0.35; c.cabeca.add(c.lingua); m(new THREE.CapsuleGeometry(0.04, 0.07, 3, 8), '#e9707f', 0, 0, 0, c.lingua); m(new THREE.BoxGeometry(0.13, 0.02, 0.05), '#140f12', 0, -0.06, 0.25, c.cabeca);
    for (const s of [-1, 1]) {
      m(new THREE.SphereGeometry(0.036, 10, 8), '#c98a3a', s * 0.09, 0.11, 0.17, c.cabeca); m(new THREE.SphereGeometry(0.018, 8, 6), '#120d0b', s * 0.092, 0.112, 0.2, c.cabeca); m(new THREE.SphereGeometry(0.008, 6, 4), '#ffffff', s * 0.085, 0.124, 0.21, c.cabeca);
      const o = m(new THREE.CapsuleGeometry(0.06, 0.13, 3, 8), '#1a1719', s * 0.19, 0.06, -0.03, c.cabeca); o.rotation.z = s * 0.35; o.rotation.x = 0.25;
      for (const z of [-0.2, 0.2]) { const p = new THREE.Group(); p.position.set(s * 0.12, -0.27, z); k.add(p); m(new THREE.CapsuleGeometry(0.065, 0.15, 3, 8), pelo, 0, 0, 0, p); c.pernas.push(p); }
    }
    // o rabo: grosso na base (a metade já tá ficando gordinha) e afinando na ponta
    c.rabo.position.set(0, 0.07, -0.36); const r1 = m(new THREE.CapsuleGeometry(0.065, 0.14, 4, 10), pelo, 0, 0.08, -0.04, c.rabo); r1.rotation.x = -0.55; const r2 = m(new THREE.CapsuleGeometry(0.035, 0.14, 3, 8), pelo, 0, 0.2, -0.12, c.rabo); r2.rotation.x = -0.35; k.add(c.rabo);
    // coleira da casa com a plaquinha dourada
    m(new THREE.TorusGeometry(0.17, 0.03, 6, 18), '#ff3f5f', 0, 0.15, 0.27).rotation.x = 0.9; m(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 12), '#f2c14e', 0, 0.03, 0.38, k, 0.3).rotation.x = Math.PI / 2;
    // a Nega inteira num desenho só (o focinho brilhando e a plaquinha ficam soltos)
    pelar(c.raiz, [k, c.cabeca, c.rabo, ...c.pernas, c.lingua], materialDeGente(this.ob), (q) => { const mt = q.material as THREE.MeshStandardMaterial; return mt.emissiveIntensity > 0 ? null : mt.color.clone(); }, !this.op.leve, new THREE.Sphere(new THREE.Vector3(0, 0.45, 0), 0.95));
    c.raiz.scale.setScalar(1.3); this.cena.add(c.raiz);
    const nome = document.createElement('div'); nome.className = 'sd-nome sd-nega'; nome.textContent = 'Nega'; this.camadaTexto.appendChild(nome); this.negaEl = nome;
  }
  private montarFiltros() {
    const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.render, t); this.composer.addPass(new RenderPass(this.cena, this.camera));
    this.ao = new GTAOPass(this.cena, this.camera, 4, 4); this.ao.updateGtaoMaterial({ radius: 0.55, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: 12, distanceFallOff: 1, screenSpaceRadius: false }); this.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, radiusExponent: 1, rings: 2, samples: 12 }); this.ao.blendIntensity = 0.95; { const ao = this.ao as unknown as { overrideVisibility: () => void }; const antes = ao.overrideVisibility.bind(ao); ao.overrideVisibility = () => { antes(); this.cena.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if ((o as THREE.Sprite).isSprite || (m && !Array.isArray(m) && m.transparent)) o.visible = false; }); }; } this.composer.addPass(this.ao);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.4, 0.55, 0.9); this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass()); this.composer.addPass(new ShaderPass(REVELA));
  }

  // ── Bonecos ────────────────────────────────────────────────────────────────
  private rotular(b: Boneco, nome: string, classe = '', nivel?: number, estilo?: Estilo) { b.etiqueta = document.createElement('div'); b.etiqueta.className = `sd-nome ${classe}`; if (nivel) { const n = document.createElement('b'); n.textContent = String(nivel); if (estilo) { n.style.background = JEITO[estilo].cor; n.style.color = '#fff'; } b.etiqueta.append(n); } b.etiqueta.append(nome); b.balao = document.createElement('div'); b.balao.className = 'sd-balao'; this.camadaTexto.append(b.etiqueta, b.balao); }
  private criar(v: Visual, nome: string, classe = '', nivel?: number, estilo?: Estilo): Boneco { const b = new Boneco(this.ob, v); this.rotular(b, nome, classe, nivel, estilo); this.semSombraSeParada(b.raiz); this.cena.add(b.raiz); return b; }
  /** Quem se mexe só projeta sombra quando a sombra é ao vivo; senão ficava a sombra congelada no chão */
  private semSombraSeParada(o: THREE.Object3D) { const v = this.sombraViva(); o.traverse((q) => { if ((q as THREE.Mesh).isMesh) q.castShadow = v; }); }

  // ── Entrada ────────────────────────────────────────────────────────────────
  private ouvir() {
    const on = <K extends keyof WindowEventMap>(ev: K, f: (e: WindowEventMap[K]) => void) => { window.addEventListener(ev, f); this.desligar.push(() => window.removeEventListener(ev, f)); };
    const digitando = (e: Event) => /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName || '') || (e.target as HTMLElement)?.isContentEditable;
    on('keydown', (e) => {
      if (digitando(e) || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
      if (k === 'shift') this.correndo = true;
      if (this.travado) return;
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) { this.teclas.add(k); this.caminho = []; this.usarAoChegar = null; this.indoSentar = null; this.gesto = 0; e.preventDefault(); }
      if (k === '1') this.gesticular('acena'); if (k === '2') this.gesticular('pula'); if (k === '3') this.gesticular('danca'); // 4, 5 e 6 (joinha, palmas, rir) a tela trata: na demonstração, quem está perto responde
      const solto = !document.activeElement || document.activeElement === document.body;
      if ((k === 'e' || (k === 'enter' && solto)) && !e.repeat) { if (this.pertoDe) { e.preventDefault(); this.op.aoUsar(this.pertoDe); } else this.agradar(); }
    });
    on('keyup', (e) => { this.teclas.delete(e.key.toLowerCase()); if (e.key === 'Shift') this.correndo = false; });
    on('blur', () => { this.teclas.clear(); this.correndo = false; });
    const tela = this.render.domElement; let baixo: { x: number; y: number } | null = null; const dedos = new Map<number, PointerEvent>(); let pinca = 0;
    const desce = (e: PointerEvent) => { dedos.set(e.pointerId, e); baixo = dedos.size === 1 ? { x: e.clientX, y: e.clientY } : null; pinca = 0; };
    const move = (e: PointerEvent) => { if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, e); if (dedos.size === 2) { const [a, b] = Array.from(dedos.values()); const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinca) this.aproximar((pinca - d) * 0.004); pinca = d; } };
    const sobe = (e: PointerEvent) => {
      dedos.delete(e.pointerId); if (!baixo || Math.hypot(e.clientX - baixo.x, e.clientY - baixo.y) > 12 || this.travado) return; baixo = null;
      const r = tela.getBoundingClientRect(); const raio = new THREE.Raycaster(); raio.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.plano ? this.orto : this.camera);
      const p = raio.ray.intersectPlane(new THREE.Plane(new V3(0, 1, 0), 0), new V3()); if (!p) return;
      if (Math.hypot(p.x - this.cao.pos.x, p.z - this.cao.pos.z) < 0.9) { this.irAte('cao:nega'); return; }
      const bi = Array.from(this.rua.values()).find((q) => q.saindo === undefined && Math.hypot(p.x - q.pos.x, p.z - q.pos.z) < 1.1); if (bi) { this.irAte(`cliente:${bi.s.id}`); return; }
      const ge = Array.from(this.npcs.values()).find((q) => Math.hypot(p.x - q.b.raiz.position.x, p.z - q.b.raiz.position.z) < 0.9); if (ge) { this.irAte(`gente:${ge.id}`); return; }
      const s = this.assentoPerto(p.x, p.z, 0.62); if (s !== null) { this.sentar(s); return; }
      const a = this.alvos.find((q) => Math.hypot(p.x - q.x, p.z - q.z) < 1.5); if (a) { this.irPara(a.id, true); return; }
      const sala = SALAS.find((q) => q.id !== this.salaAgora && Math.abs(p.x - q.x) < q.w / 2 && Math.abs(p.z - q.z) < q.d / 2 && this.alvos.some((w) => w.id === q.id));
      if (sala) { this.irPara(sala.id, true, Math.hypot(sala.ponto[0] - this.pos.x, sala.ponto[1] - this.pos.z) > 12); return; }
      this.ir(p.x, p.z);
    };
    const cancela = (e: PointerEvent) => { dedos.delete(e.pointerId); baixo = null; };
    const roda = (e: WheelEvent) => { this.aproximar(e.deltaY * 0.0008); e.preventDefault(); };
    tela.addEventListener('pointerdown', desce); tela.addEventListener('pointermove', move); tela.addEventListener('pointerup', sobe); tela.addEventListener('pointercancel', cancela); tela.addEventListener('wheel', roda, { passive: false });
    this.desligar.push(() => { tela.removeEventListener('pointerdown', desce); tela.removeEventListener('pointermove', move); tela.removeEventListener('pointerup', sobe); tela.removeEventListener('pointercancel', cancela); tela.removeEventListener('wheel', roda); });
  }
  private aproximar(d: number) { this.zoom = Math.max(0.6, Math.min(1.9, this.zoom + d)); }
  private ir(x: number, z: number) { this.levantar(); this.caminho = this.grade.rota(this.pos.x, this.pos.z, x, z); this.usarAoChegar = null; this.gesto = 0; const f = this.caminho[this.caminho.length - 1]; if (f) this.marcar(f[0], f[1]); }
  private marcar(x: number, z: number) { this.marca.position.set(x, 0.13, z); (this.marca.material as THREE.MeshBasicMaterial).opacity = 1; }

  /** Frase curta embaixo do nome */
  private escrever(b: Boneco, recado?: string) { if (!b.etiqueta || (b.etiqueta.dataset.r || '') === (recado || '')) return; b.etiqueta.dataset.r = recado || ''; b.etiqueta.querySelector('small')?.remove(); if (recado) { const s = document.createElement('small'); s.textContent = recado; b.etiqueta.append(s); } }
  recado(t: string) { this.meuRecado = t; this.escrever(this.eu, t); }

  // ── Ordens de fora ─────────────────────────────────────────────────────────
  /** Alavanca do celular: x e y de -1 a 1 */
  mover(x: number, y: number) { this.alav.set(x, y); if (x || y) { this.caminho = []; this.usarAoChegar = null; this.gesto = 0; } }
  correr(v: boolean) { this.correndo = v; }
  /** Boneco parado e teclado com quem abriu o painel */
  travar(v: boolean, painel: AlvoId | null = null) { this.travado = v; this.emPainel = painel; if (v) { this.teclas.clear(); this.alav.set(0, 0); this.caminho = []; this.gesto = 0; this.velAgora = 0; this.indoSentar = null; } }
  /** Tela de entrada: câmera de perto, boneco de frente */
  naEntrada(v: boolean) { if (this.entrada && !v) this.eu.acenar(1.2); this.entrada = v; }
  irPara(id: PontoId, usar = false, pular = false) {
    const a = this.alvos.find((q) => q.id === id); if (!a) return; this.levantar();
    if (pular && Math.hypot(a.x - this.pos.x, a.z - this.pos.z) > 4) { this.pulo(a.x, a.z, () => { if (usar) this.op.aoUsar(id); }); return; }
    if (Math.hypot(a.x - this.pos.x, a.z - this.pos.z) < 0.6) { if (usar) this.op.aoUsar(id); return; }
    this.caminho = this.grade.rota(this.pos.x, this.pos.z, a.x, a.z); this.usarAoChegar = usar ? id : null; this.gesto = 0; this.marcar(a.x, a.z);
  }
  /** Passeio guiado: vai de patinete até o lugar, mais rápido que o normal, e avisa quando chega */
  passear(alvo: AlvoId | { x: number; z: number }, fim: () => void) {
    const o = typeof alvo === 'string' ? this.ondeFica(alvo) : alvo; this.levantar(); this.passeando = true; this.fica = null; if (!o) { fim(); return; }
    this.caminho = this.grade.rota(this.pos.x, this.pos.z, o.x, o.z); this.usarAoChegar = null; this.gesto = 0; const chegou = () => { if (typeof alvo === 'string' && !alvo.includes(':') && alvo !== 'janete') this.fica = alvo as PontoId; fim(); };
    if (this.caminho.length) this.aoParar = chegou; else chegou();
  }
  pararPasseio() { this.passeando = false; this.aoParar = null; this.caminho = []; this.fica = null; }
  /** Vista aérea: a cidade inteira, com o nome de cada lugar */
  aerea(v: boolean) { if (this.voo === v) return; this.voo = v; const f = this.cena.fog as THREE.Fog; if (!this.plano) { f.near = v ? 260 : 48; f.far = v ? 560 : 150; } this.camera.far = v ? 480 : 260; this.camera.updateProjectionMatrix(); const c = this.sol.shadow.camera; const q = v ? 60 : 25; c.left = c.bottom = -q; c.right = c.top = q; c.updateProjectionMatrix(); }
  /** Câmera de perto no rosto, com tremidinha de mão: o depoimento */
  depor(v: boolean) { this.depo = v; if (v) { this.caminho = []; this.fica = null; } }
  apontar(id: AlvoId | null) { this.objetivo = id; }
  private ondeFica(id: AlvoId): { x: number; z: number } | null {
    if (id === 'cao:nega') return { x: this.cao.pos.x, z: this.cao.pos.z };
    if (id.startsWith('assento:')) { const a = this.assentos[Number(id.slice(8))]; return a ? { x: a.x, z: a.z } : null; }
    if (id.startsWith('cliente:')) { const b = this.rua.get(id.slice(8)); return b ? { x: b.pos.x, z: b.pos.z } : null; }
    if (id.startsWith('gente:')) { const n = this.npcs.get(id.slice(6)); return n ? { x: n.b.raiz.position.x, z: n.b.raiz.position.z } : null; }
    return this.alvos.find((a) => a.id === id) || null;
  }
  /** Vai até um bichinho ou um colega (que podem estar andando) e usa quando chegar */
  irAte(id: AlvoId, pular = false) {
    const o = this.ondeFica(id); if (!o) return; this.levantar(); if (id.startsWith('cliente:')) { const b = this.rua.get(id.slice(8))!; b.caminho = []; b.espera = 14; }
    if (Math.hypot(o.x - this.pos.x, o.z - this.pos.z) < 1.9) { this.op.aoUsar(id); return; }
    let m: Ponto | null = null; let d0 = Infinity; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const x = o.x + Math.cos(a) * 1.35; const z = o.z + Math.sin(a) * 1.35; const d = Math.hypot(x - this.pos.x, z - this.pos.z); if (!this.grade.bate(x, z) && d < d0) { d0 = d; m = [x, z]; } } if (!m) return;
    if (pular && d0 > 4) { const [x, z] = m; this.pulo(x, z, () => this.op.aoUsar(id)); return; }
    this.caminho = this.grade.rota(this.pos.x, this.pos.z, m[0], m[1]); this.usarAoChegar = id; this.gesto = 0; this.marcar(m[0], m[1]);
  }
  // ── sentar ──
  /** Lugar de sentar livre (sem colega em cima) mais perto de (x, z) */
  private assentoPerto(x: number, z: number, raio: number): number | null { let melhor: number | null = null; let d0 = raio; this.assentos.forEach((a, i) => { const d = Math.hypot(a.x - x, a.z - z); if (d < d0 && this.assentoLivre(i)) { d0 = d; melhor = i; } }); return melhor; }
  private assentoLivre(i: number) { const a = this.assentos[i]; for (const n of Array.from(this.npcs.values())) { const p = n.b.raiz.position; if (Math.hypot(p.x - a.x, p.z - a.z) < 0.55) return false; } return true; }
  /** Vai até a cadeira (chegando pela frente) e senta. Na rede, deita. Andar levanta. */
  sentar(i: number) {
    if (!this.assentos[i] || this.travado) return; if (!this.assentoLivre(i)) { const o = this.assentos[i]; const j = this.assentoPerto(o.x, o.z, 4); if (j === null) return; i = j; } // tem colega ali: pega o lugar livre do lado
    const a = this.assentos[i]; this.levantar(); this.fica = null; this.gesto = 0;
    if (Math.hypot(a.x - this.pos.x, a.z - this.pos.z) < 1.7) { this.sentarJa(i); return; }
    // na cadeira, chega pela frente; na rede, pelo lado da câmera
    const fx = a.pose === 'dorme' ? a.x : a.x + Math.sin(a.giro) * 0.9; const fz = a.pose === 'dorme' ? a.z + 1 : a.z + Math.cos(a.giro) * 0.9; const [x, z] = this.grade.bate(fx, fz) ? this.livrePerto(fx, fz) : [fx, fz];
    this.caminho = this.grade.rota(this.pos.x, this.pos.z, x, z); this.usarAoChegar = null;
    if (this.caminho.length) { this.indoSentar = i; this.marcar(a.x, a.z); } else if (Math.hypot(a.x - this.pos.x, a.z - this.pos.z) < 4) this.sentarJa(i);
  }
  // ── a resenha: cerveja, cigarro lá fora e a espreguiçadeira ──
  /** Pega (ou larga) alguma coisa na mão: a cerveja da churrasqueira ou o cigarro lá fora. Andar pra longe larga. */
  segurar(c: 'cerveja' | 'cigarro' | null) { this.eu.segurar(c); this.itemDe = c ? { x: this.pos.x, z: this.pos.z } : null; }
  /** Vai até o canto do cigarro, do lado de fora, e acende */
  fumar() { this.levantar(); const [x, z] = this.livrePerto(FUMODROMO.x + 0.2, FUMODROMO.z + 0.15); this.caminho = this.grade.rota(this.pos.x, this.pos.z, x, z); this.usarAoChegar = null; this.marcar(x, z); const acende = () => { this.rumo = 0; this.segurar('cigarro'); }; if (this.caminho.length) this.aoParar = acende; else acende(); }
  /** Deita na espreguiçadeira (ou rede) livre mais perto de (x, z) */
  deitarPerto(x: number, z: number) { let melhor = -1; let d0 = 30; this.assentos.forEach((a, i) => { const d = Math.hypot(a.x - x, a.z - z); if (a.pose === 'dorme' && d < d0 && this.assentoLivre(i)) { d0 = d; melhor = i; } }); if (melhor >= 0) this.sentar(melhor); }
  // ── o que o CRM tem pra contar em cada lugar ──
  /** Avisos em cima das salas: vermelho é atraso (ou negociação parada); escuro é informação (visita de hoje, contatos do dia) */
  selos(lista: { sala: SalaId; texto: string; alerta: boolean }[]) {
    const ids = new Set(lista.map((l) => l.sala)); this.selosEl.forEach((v, id) => { if (!ids.has(id)) { v.el.remove(); this.selosEl.delete(id); } });
    for (const l of lista) {
      let v = this.selosEl.get(l.sala); const s = salaDe(l.sala);
      if (!v) { const el = document.createElement('div'); el.className = 'sd-selo'; this.camadaTexto.appendChild(el); v = { el, p: new V3(s.ponto[0], 3.9, s.ponto[1] - 1.8) }; this.selosEl.set(l.sala, v); }
      if (v.el.textContent !== l.texto) v.el.textContent = l.texto; v.el.classList.toggle('alerta', l.alerta);
    }
  }
  /** O que o GPS do canto mostra: os clientes da praça (na cor do que precisam) e o alvo de agora */
  clientesNoMapa() { return Array.from(this.rua.values()).filter((v) => !v.preso && v.saindo === undefined).map((v) => ({ x: v.pos.x, z: v.pos.z, cor: fichaDe(v.s.perfil).cor })); }
  alvoNoMapa(): { x: number; z: number } | null { const l = this.lead; if (l && l.y < 2) return { x: l.x, z: l.z }; return this.objetivo ? this.ondeFica(this.objetivo) : null; }
  /** O lugar livre de sentar mais perto da pessoa (pros primeiros passos) */
  assentoProximo(): number | null { return this.assentoPerto(this.pos.x, this.pos.z, 80); }
  private sentarJa(i: number) {
    this.caminho = []; this.usarAoChegar = null; this.velAgora = 0; this.noAssento = i; const a = this.assentos[i];
    // quem está sentado do lado repara e acena
    const perto = Array.from(this.npcs.values()).filter((n) => !n.fora && Math.hypot(n.b.raiz.position.x - a.x, n.b.raiz.position.z - a.z) < 2.6);
    perto.forEach((n, k) => this.depois(450 + k * 380, () => n.b.acenar(1.2)));
    this.op.aoSentar?.(a, perto.map((n) => n.id));
  }
  /** Onde está sentado (o índice do lugar), ou null */
  sentadoEm() { return this.noAssento; }
  /** Levanta e dá um passo pra frente do lugar (pra não ficar preso na cadeira) */
  levantarDaqui() { const i = this.noAssento; if (i === null) return; const a = this.assentos[i]; this.levantar(); const x = a.x + Math.sin(a.giro) * 0.95; const z = a.z + Math.cos(a.giro) * 0.95; const [fx, fz] = this.grade.bate(x, z) ? this.livrePerto(x, z) : [x, z]; this.caminho = [[fx, fz]]; }
  private levantar() { if (this.noAssento !== null) { this.noAssento = null; this.op.aoSentar?.(null); } this.indoSentar = null; }
  /** O verbo do que dá pra fazer com o alvo, curto, pro "E" em cima dele */
  verbo(id: AlvoId): string { if (id === 'cao:nega') return 'Carinho na Nega'; if (id.startsWith('assento:')) { const i = Number(id.slice(8)); if (i === this.noAssento) return 'Levantar'; return this.assentos[i]?.pose === 'dorme' ? 'Deitar na rede' : 'Sentar'; } if (id.startsWith('cliente:')) { const v = this.rua.get(id.slice(8)); return v ? `Atender ${v.s.nome}` : 'Atender'; } if (id.startsWith('gente:')) { const n = this.npcs.get(id.slice(6)); return n ? `Falar com ${n.nome.split(' ')[0]}` : 'Falar'; } if (id === 'janete') return 'Falar com a Janete'; if (id === 'balcao') return this.rua.size ? 'Atender o próximo' : 'Fila vazia'; return salaDe(id as SalaId).acao; }
  /** O "E" fica em cima do próprio boneco, dizendo o que dá pra fazer ali (a cadeira e a Nega ganham um brilho embaixo).
   *  Em cima da cabeça dele nunca fica escondido atrás do placar, nem no celular em pé. */
  private passoDica(p: THREE.Vector3) {
    const d = this.dicaEl; const id = this.pertoDe; const ok = !!id && !this.travado && !this.entrada && !this.cinema && !this.voo && !this.depo && !this.aperto && this.comNega <= 0;
    if (ok) { p.copy(this.pos); p.y += this.eu.alto + 0.62; }
    const [x, y, dentro] = ok ? this.naTela(p) : [0, 0, false];
    if (!dentro || !id) { d.style.display = 'none'; return; }
    const txt = this.verbo(id); const s = d.lastChild as HTMLElement; if (s.textContent !== txt) s.textContent = txt; d.style.display = ''; d.style.transform = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }
  /** Vai num pulo pra um ponto do mapa (a Nox, por exemplo) */
  pularPara(x: number, z: number) { this.pulo(x, z); }
  /** Vai num pulo: a tela escurece, a pessoa troca de lugar e clareia. É o que o mapa usa: ninguém perde tempo atravessando a cidade. */
  private pulo(x: number, z: number, depois?: () => void) {
    if (!this.veu) { this.veu = document.createElement('div'); this.veu.className = 'sd-veu'; this.el.appendChild(this.veu); }
    const veu = this.veu; const troca = () => { this.levantar(); this.velAgora = 0; this.caminho = []; this.usarAoChegar = null; this.pos.set(x, 0.05, z); this.eu.raiz.position.copy(this.pos); this.cortarCamera = true; this.op.aoAndar?.(x, z); };
    if (this.op.semMovimento) { troca(); depois?.(); return; }
    veu.classList.add('on'); this.depois(200, () => { troca(); this.depois(80, () => veu.classList.remove('on')); this.depois(300, () => depois?.()); });
  }

  // ── os clientes na rua ──
  /** Quem está na rua agora. Quem saiu da lista vai embora; quem está fechando termina o aperto de mão. */
  /** A fila do atendimento, na ordem que chega (o primeiro é o mais urgente). Quem sai da lista vai embora; quem fica anda pro lugar novo. */
  clientes(lista: Solto[]) {
    const fila = lista.slice(0, FILA.length); const ids = new Set(fila.map((b) => b.id)); this.rua.forEach((v, id) => { if (!ids.has(id) && !v.preso && v.saindo === undefined) this.irEmbora(id); }); const primeiraVez = this.rua.size === 0;
    fila.forEach((s0, i) => { const [fx, fz] = FILA[i]; const s = { ...s0, x: fx, z: fz }; const ja = this.rua.get(s.id); if (ja) { if (ja.s.x !== fx || ja.s.z !== fz) { ja.s = { ...ja.s, x: fx, z: fz }; if (!ja.preso) ja.caminho = [[fx, fz]]; } return; }
      const b = new Cliente3D(this.ob, s.perfil, s.vip, s.id, s.visual); this.semSombraSeParada(b.raiz); const [x, z] = primeiraVez ? [fx, fz] : [FILA[FILA.length - 1][0] + 1.6, FILA[FILA.length - 1][1] + 1.2]; b.raiz.position.set(x, 0.05, z); b.raiz.rotation.y = -Math.PI / 2; this.cena.add(b.raiz); const el = document.createElement('div'); el.className = `sd-nome sd-cli${s.vip ? ' vip' : ''}`; el.style.setProperty('--b', fichaDe(s.perfil).cor); el.append(s.nome || fichaDe(s.perfil).nome); this.camadaTexto.appendChild(el); this.rua.set(s.id, { s, b, pos: new V3(x, 0.05, z), caminho: primeiraVez ? [] : [[fx, fz]], espera: 1 + Math.random() * 5, el, preso: false }); });
  }
  private irEmbora(id: string) { const v = this.rua.get(id); if (!v) return; v.b.soltar(this.cena); v.el.remove(); this.rua.delete(id); }
  private livrePerto(x: number, z: number): Ponto { if (!this.grade.bate(x, z, 0.5)) return [x, z]; for (let r = 0.6; r < 6; r += 0.6) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const p: Ponto = [x + Math.cos(a) * r, z + Math.sin(a) * r]; if (!this.grade.bate(p[0], p[1], 0.5)) return p; } return [x, z]; }
  /** Chamou o cliente no balcão: ele chega até a mesa, acena e fica de frente (a ficha abre logo depois) */
  receber(id: string) { const v = this.rua.get(id); if (!v || v.preso || v.saindo !== undefined) return; v.caminho = [[BALCAO.x + 1.75, BALCAO.z]]; v.b.b.acenar(1.8); }
  /** Fecha o atendimento: os dois se cumprimentam por cima do balcão e o cliente vai embora satisfeito, acenando */
  cumprimentar(id: string, fim: () => void) { const v = this.rua.get(id); if (!v || this.aperto) { fim(); return; } v.preso = true; v.caminho = []; v.b.semSinal(); this.aperto = { id, t: 0, fim }; }
  /** Errou o tempo: o cliente recua um passo */
  recuar(id: string) { const v = this.rua.get(id); if (!v) return; const a = Math.atan2(v.pos.z - this.pos.z, v.pos.x - this.pos.x); for (let k = 0; k < 8; k++) { const g = a + (k % 2 ? -1 : 1) * k * 0.4; const x = v.pos.x + Math.cos(g) * 0.7; const z = v.pos.z + Math.sin(g) * 0.7; if (!this.grade.bate(x, z, 0.4)) { v.caminho = [[x, z]]; return; } } }
  /** O telão da praça: o placar da casa no jeito do Alumma (a meta da temporada, as visitas da semana, o top da semana) */
  telao(p: { vendas: number; metaVendas: number; visitas: number; metaVisitas: number; top: { nome: string; pontos: number }[]; eu?: string }) {
    const tela = this.cen.telao; if (!tela) return; const mt = tela.material as THREE.MeshBasicMaterial;
    const c = (mt.map?.image as HTMLCanvasElement | undefined) || Object.assign(document.createElement('canvas'), { width: 1456, height: 600 }); const g = c.getContext('2d')!; const W = c.width; const H = c.height; const F = "Rajdhani, 'Arial Narrow', sans-serif";
    g.fillStyle = '#0b0c11'; g.fillRect(0, 0, W, H); const r1 = g.createRadialGradient(W, 0, 10, W, 0, W * 0.7); r1.addColorStop(0, 'rgba(255,30,86,.22)'); r1.addColorStop(1, 'rgba(255,30,86,0)'); g.fillStyle = r1; g.fillRect(0, 0, W, H);
    const r2 = g.createRadialGradient(0, H, 10, 0, H, W * 0.6); r2.addColorStop(0, 'rgba(124,58,237,.18)'); r2.addColorStop(1, 'rgba(124,58,237,0)'); g.fillStyle = r2; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,.04)'; g.lineWidth = 1; for (let x = 0; x < W; x += 36) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 36) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    // a marca: o círculo neon com o N e o nome
    g.save(); g.shadowColor = '#ff1e56'; g.shadowBlur = 22; g.strokeStyle = '#ff3364'; g.lineWidth = 6; g.beginPath(); g.arc(82, 70, 34, 0, 7); g.stroke(); g.fillStyle = '#ff3364'; g.font = `700 44px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', 82, 73); g.restore();
    g.fillStyle = '#ffffff'; g.font = `700 40px ${F}`; g.textAlign = 'left'; g.textBaseline = 'middle'; const titulo = 'NOX IMÓVEIS · O PLACAR DA CASA'; let x = 140; for (const ch of titulo) { g.fillText(ch, x, 72); x += g.measureText(ch).width + 5; }
    const linha = g.createLinearGradient(140, 0, 900, 0); linha.addColorStop(0, '#ff1e56'); linha.addColorStop(1, 'rgba(255,30,86,0)'); g.fillStyle = linha; g.fillRect(140, 104, 760, 4);
    // os três blocos: a meta da temporada, as visitas da semana e o top da semana
    const bloco = (bx: number, rot: string, cor: string, desenha: (x0: number, y0: number, w: number) => void) => { const by = 150; const bw = 430; const bh = 400; g.fillStyle = 'rgba(255,255,255,.04)'; g.beginPath(); g.moveTo(bx + 18, by); g.lineTo(bx + bw, by); g.lineTo(bx + bw, by + bh - 18); g.lineTo(bx + bw - 18, by + bh); g.lineTo(bx, by + bh); g.lineTo(bx, by + 18); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 2; g.stroke(); g.fillStyle = cor; g.font = `700 26px ${F}`; let lx = bx + 30; for (const ch of rot) { g.fillText(ch, lx, by + 46); lx += g.measureText(ch).width + 4; } desenha(bx + 30, by + 80, bw - 60); };
    const barra = (x0: number, y0: number, w: number, k: number, a: string, b: string) => { g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.roundRect(x0, y0, w, 22, 11); g.fill(); const gr = g.createLinearGradient(x0, 0, x0 + w, 0); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.save(); g.shadowColor = a; g.shadowBlur = 16; g.beginPath(); g.roundRect(x0, y0, Math.max(22, w * Math.min(1, k)), 22, 11); g.fill(); g.restore(); };
    const numero = (x0: number, y0: number, n: string, de: string) => { g.fillStyle = '#ffffff'; g.font = `700 150px ${F}`; g.textAlign = 'left'; g.fillText(n, x0, y0 + 80); const w = g.measureText(n).width; g.fillStyle = '#9ca3b0'; g.font = `700 52px ${F}`; g.fillText(de, x0 + w + 12, y0 + 98); };
    bloco(40, 'META DA TEMPORADA', '#ff3364', (x0, y0, w) => { numero(x0, y0, String(p.vendas), `/ ${p.metaVendas}`); g.fillStyle = '#c9ccd4'; g.font = '600 26px Inter, sans-serif'; g.fillText('vendas assinadas na temporada', x0, y0 + 180); barra(x0, y0 + 230, w, p.vendas / Math.max(1, p.metaVendas), '#ff1e56', '#ff5c36'); });
    bloco(513, 'VISITAS DA SEMANA', '#e8c547', (x0, y0, w) => { numero(x0, y0, String(p.visitas), `/ ${p.metaVisitas}`); g.fillStyle = '#c9ccd4'; g.font = '600 26px Inter, sans-serif'; g.fillText('marcadas pela casa', x0, y0 + 180); barra(x0, y0 + 230, w, p.visitas / Math.max(1, p.metaVisitas), '#e8c547', '#d4a017'); });
    bloco(986, 'TOP DA SEMANA', '#5eead4', (x0, y0) => { p.top.slice(0, 3).forEach((q, i) => { const y = y0 + 22 + i * 92; const eu = q.nome === p.eu; g.fillStyle = ['#e8c547', '#c9ccd4', '#d08a5a'][i]; g.font = `700 60px ${F}`; g.textAlign = 'left'; g.fillText(`${i + 1}º`, x0, y + 20); g.fillStyle = eu ? '#ff3364' : '#ffffff'; g.font = `700 46px ${F}`; g.fillText(q.nome.split(' ')[0].toUpperCase().slice(0, 12), x0 + 96, y + 18); g.fillStyle = '#9ca3b0'; g.font = '700 32px Inter, sans-serif'; g.textAlign = 'right'; g.fillText(String(q.pontos), x0 + 370, y + 20); g.textAlign = 'left'; }); });
    if (!mt.map) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; mt.map = t; mt.needsUpdate = true; } else mt.map.needsUpdate = true;
  }
  /** A costela da semana: uma lenha por visita marcada pela casa */
  costela(feitos: number, meta: number) { this.fogo.estado(feitos, meta); this.fogoEl.querySelector('b')!.textContent = feitos >= meta ? 'Costela pronta! Sexta tem churrasco' : `Costela da semana: ${feitos} de ${meta} visitas`; (this.fogoEl.querySelector('i') as HTMLElement).style.width = `${Math.min(100, (feitos / meta) * 100)}%`; }
  lenha(comCamera = false) { this.fogo.lenha(); this.depois(620, () => { const c = new THREE.Color('#ffb347'); for (let i = 0; i < 26; i++) this.solta(new V3(FOGO.x, 0.8, FOGO.z), new V3((Math.random() - 0.5) * 2.4, 3 + Math.random() * 3.4, (Math.random() - 0.5) * 2.4), 1.1, c, 0.09, 2.4); }); if (comCamera && !this.op.semMovimento && !this.plano) this.cinema = { ate: this.tempo + 2.8, olhar: new V3(FOGO.x, 1.3, FOGO.z), de: new V3(FOGO.x - 2.4, 3.6, FOGO.z + 7.4) }; }
  /** A região da imobiliária: os prédios que ela vende (uma tábua na ponte por unidade vendida) e as placas da cidade */
  regiao(r: Regiao) {
    this.sombraSuja = true;
    this.placasIlha.forEach((q) => q.el.remove()); this.placasIlha = []; const onde = lugarDosPredios(r); montarIlhas(this.ob, this.cena, this.grupoIlhas, r.predios, onde);
    onde.forEach(([x, z], i) => { const l = r.predios[i]; const el = document.createElement('div'); el.className = 'sd-placa'; el.textContent = placaDoPredio(l); this.camadaTexto.appendChild(el); this.placasIlha.push({ el, p: new V3(x, 8.2, z) }); });
    if (this.poste) this.cena.remove(this.poste); this.poste = placasDaCidade(this.ob, r); this.poste.position.set(-6.4, 0, 11.4); this.cena.add(this.poste);
  }
  petSegue(v: boolean) { this.seguePet = v; }
  gestoDe(id: string, g: Gesto) { const n = this.npcs.get(id); if (!n) return; if (g === 'pula') n.b.pular(1.2); else if (g === 'acena') n.b.acenar(); else if (g === 'danca') n.b.raiz.userData.danca = 6; else { n.b.fazer(g, GESTO_DURA[g]); n.b.falar(EMOJI[g], 1.4); } }
  /** Um colega faz uma ação (conversar, rir, toca aqui...) */
  fazerDe(id: string, a: Acao, t = 2) { this.npcs.get(id)?.b.fazer(a, t); }
  /** Os colegas a menos de `r` metros (pra quem a tela pede resposta) */
  pertoDeMim(r = 5): string[] { return Array.from(this.npcs.values()).filter((n) => !n.fora && n.b.raiz.position.distanceTo(this.pos) < r).map((n) => n.id); }
  posicao() { return { x: this.pos.x, z: this.pos.z, rumo: this.rumo }; }
  posicoes() { return Array.from(this.npcs.values()).map((n) => ({ id: n.id, x: n.b.raiz.position.x, z: n.b.raiz.position.z })); }
  aparencia(v: Visual, nome: string, nivel?: number) { const y = this.eu.raiz.rotation.y; this.eu.soltar(this.cena); this.eu = this.criar(v, nome, 'sd-eu', nivel); this.eu.raiz.position.copy(this.pos); this.eu.raiz.rotation.y = y; this.escrever(this.eu, this.meuRecado); }
  gesticular(g: Gesto) { if (g === 'acena') this.eu.acenar(); if (g === 'pula') this.eu.pular(1.2); if (g === 'danca') { this.gesto = this.gesto > 0 ? 0 : 6; } if (g === 'joinha' || g === 'palmas' || g === 'ri') { this.eu.fazer(g, GESTO_DURA[g]); this.eu.falar(EMOJI[g], 1.4); } if (g !== 'danca') this.npcs.forEach((n) => { if (n.b.raiz.position.distanceTo(this.pos) < 5 && !n.caminho.length) setTimeout(() => n.b.acenar(), 300 + Math.random() * 500); }); }
  falar(id: 'janete' | 'eu' | string, texto: string, t?: number) { const b = id === 'janete' ? this.janete : id === 'eu' ? this.eu : this.npcs.get(id)?.b || this.cliente?.b; b?.falar(texto, t); if (id === 'janete') this.janete.acenar(1.2); }
  cabecao(v: boolean) { [this.eu, this.janete, ...Array.from(this.npcs.values()).map((n) => n.b)].forEach((b) => b.cabecudo(v)); }
  modoFesta(seg = 14) { this.festa = seg; this.comemorar(); }

  /** Vista 2D: de cima, sem perspectiva. `retro` liga o visual em pixel. */
  vista2D(v: boolean, retro = false) {
    this.plano = v; this.retro = retro; this.render.domElement.classList.toggle('sd-pixel', v && retro && !!this.op.leve);
    if (v && !this.op.leve && retro && !this.compPixel) { this.compPixel = new EffectComposer(this.render); this.pixel = new RenderPixelatedPass(4, this.cena, this.orto, { normalEdgeStrength: 0.18, depthEdgeStrength: 0.35 }); this.compPixel.addPass(this.pixel); this.compPixel.addPass(new OutputPass()); }
    if (v && !this.op.leve && !retro && !this.compPlano) { this.compPlano = new EffectComposer(this.render, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); this.compPlano.addPass(new RenderPass(this.cena, this.orto)); this.compPlano.addPass(new OutputPass()); this.compPlano.addPass(new ShaderPass(REVELA)); }
    (this.cena.fog as THREE.Fog).near = v ? 900 : 48; (this.cena.fog as THREE.Fog).far = v ? 1000 : 150; this.medir();
  }
  hora(h: Hora) {
    this.sombraSuja = true;
    const p = LUZ[h]; this.luz = p; this.horaAtual = h; const c = this.cen;
    const u = (c.ceu.material as THREE.ShaderMaterial).uniforms; u.alto.value.set(p.alto); u.baixo.value.set(p.baixo); (this.cena.fog as THREE.Fog).color.set(p.nevoa); this.cena.background = new THREE.Color(p.baixo);
    this.hemi.color.set(p.hemi); this.hemi.groundColor.set(p.chao); this.hemi.intensity = p.hemiF * (this.op.leve ? 1.5 : 1); this.sol.color.set(p.sol); this.sol.intensity = p.solF;
    c.matGrama.color.set(p.grama); c.matAreia.color.set(p.areia); c.matMar.color.set(p.mar); c.matPedra.color.set(p.pedra); c.matBorda.color.set(p.borda); c.matMosaico.color.set(p.borda);
    c.morros.forEach((m, i) => m.color.set(MORROS[i]).lerp(new THREE.Color(p.nevoa), h === 'dia' ? 0.28 : 0.5));
    c.estrelas.visible = h === 'noite'; (c.astro.material as THREE.MeshBasicMaterial).color.set(h === 'noite' ? '#fff3d6' : h === 'tarde' ? '#ffe08a' : '#fffbe0'); c.astro.position.set(h === 'tarde' ? -48 : 52, h === 'tarde' ? 20 : 58, -140); (c.nuvens[0].children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>).material.color.set(h === 'noite' ? '#8f83c9' : h === 'tarde' ? '#ffd0b8' : '#ffffff');
    this.ob.acender(p.aceso); this.cena.environmentIntensity = p.ambiente; this.render.toneMappingExposure = p.exp; if (this.bloom) this.bloom.strength = p.bloom;
  }

  /** Colegas online. Quem muda de sala vai andando; quem sai, some. */
  colegas(lista: Colega[]) {
    const ids = new Set(lista.map((c) => c.id)); this.npcs.forEach((n, id) => { if (!ids.has(id)) { n.b.soltar(this.cena); this.npcs.delete(id); } });
    lista.forEach((c) => {
      const n = this.npcs.get(c.id); const chave = JSON.stringify([c.visual || '', c.nivel, c.nome, c.estilo || '', !!c.fora, !!c.folga]); const base = c.visual || visualDe(c.id + c.nome); const vis: Visual = c.fora && c.folga ? { ...base, extra: 'palha' } : base; const classe = c.fora ? `sd-fora${c.folga ? ' sd-folga' : ''}` : ''; const diz = c.fora ? c.recado || (c.folga ? 'Vendeu e folgou' : 'Dormindo') : c.recado;
      if (n) { const mexeu = n.sala !== c.sala || n.x !== c.x || n.z !== c.z || !!n.ocupado !== !!c.ocupado; n.x = c.x; n.z = c.z; n.ocupado = c.ocupado; if (!!n.fora !== !!c.fora) { n.fora = c.fora; n.sala = c.sala; n.lugar = null; n.caminho = []; n.espera = 0; } if (mexeu) { n.sala = c.sala; n.espera = c.x === undefined || c.ocupado ? Math.random() * 1.2 : 0; n.lugar = null; if (c.x !== undefined && !c.ocupado) n.caminho = []; } if (chave !== n.b.raiz.userData.chave) { const p = n.b.raiz.position.clone(); n.b.soltar(this.cena); n.b = this.criar(vis, c.nome, classe, c.nivel, c.estilo); n.b.raiz.position.copy(p); n.b.raiz.userData.chave = chave; } this.escrever(n.b, diz); return; }
      const b = this.criar(vis, c.nome, classe, c.nivel, c.estilo); b.raiz.userData.chave = chave; this.escrever(b, diz); const novo: Npc = { ...c, b, caminho: [], lugar: null, espera: 0 }; this.npcs.set(c.id, novo);
      if (c.fora) return; if (c.x !== undefined && c.z !== undefined && !c.ocupado) { b.raiz.position.set(c.x, 0.05, c.z); return; }
      const l = this.lugarNaSala(novo); novo.lugar = l; b.raiz.position.set(l.x, 0.05, l.z); b.raiz.rotation.y = l.giro; novo.espera = 10 + Math.random() * 20;
    });
  }
  private lugarNaSala(n: Npc): NonNullable<Npc['lugar']> {
    const s = salaDe(n.sala); const usados = Array.from(this.npcs.values()).filter((o) => o !== n && o.lugar && o.sala === n.sala).map((o) => o.lugar!);
    const livres = s.lugares.filter(([x, z]) => !usados.some((u) => Math.hypot(u.x - s.x - x, u.z - s.z - z) < 0.5));
    if (livres.length) { const [x, z, giro, pose] = livres[Math.floor(Math.random() * livres.length)]; return { x: s.x + x, z: s.z + z, giro, pose }; }
    for (let t = 0; t < 30; t++) { const x = s.x + (Math.random() - 0.5) * (s.w - 2); const z = s.z + (Math.random() * 0.45) * (s.d - 1); if (!this.grade.bate(x, z, RAIO + 0.15) && !usados.some((u) => Math.hypot(u.x - x, u.z - z) < 1)) return { x, z, giro: Math.random() * 1.6 - 0.8, pose: 'pe' }; }
    return { x: s.ponto[0] + 1.2, z: s.ponto[1] + 0.6, giro: 0, pose: 'pe' };
  }
  comemorar(ids?: string[]) { this.npcs.forEach((n) => { if (!ids || ids.includes(n.id)) n.b.pular(2.2); }); if (!ids) { this.eu.pular(2.2); this.janete.pular(2.2); } }
  tocarSino() { this.vivos.sino.userData.t = 2.6; }
  mostrarCaptado(v: boolean) { this.vivos.captado.visible = v; if (v) this.confete(this.vivos.captado.position.clone().setY(2.2), 26); }

  soltarLead() {
    if (this.lead) return; const x = BALCAO.x - 1.6; const z = BALCAO.z + 1.9; this.lugarLead++;
    const g = new THREE.Group(); const cx = (w: number, h: number, d: number, cor: string, b: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.ob.mat(cor, b)); m.castShadow = this.sombraViva(); g.add(m); return m; };
    cx(0.95, 0.85, 0.95, '#ffd04a', 0.45); cx(1.0, 0.9, 0.22, '#ff3f5f', 0.4); cx(0.22, 0.9, 1.0, '#ff3f5f', 0.4); cx(1.06, 0.2, 1.06, '#ffe27a', 0.45).position.y = 0.44; for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 8, 16), this.ob.mat('#ff3f5f', 0.4)); l.position.set(s * 0.2, 0.68, 0); l.rotation.z = s * 0.6; g.add(l); }
    const feixe = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.0, 30, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd04a', transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); feixe.position.set(x, 15, z); feixe.renderOrder = 4;
    g.position.set(x, 18, z); this.cena.add(g, feixe); this.lead = { g, feixe, y: 18, x, z };
  }
  tirarLead() { if (this.lead) { this.cena.remove(this.lead.g, this.lead.feixe); this.lead = null; } }
  temLead() { return !!this.lead; }
  /** Vai até a caixa do lead */
  irAoLead() { if (this.lead) { if (Math.hypot(this.lead.x - this.pos.x, this.lead.z - this.pos.z) > 4) this.pulo(this.lead.x, this.lead.z + 1); else this.ir(this.lead.x, this.lead.z); } }

  trazerCliente(nome: string, v: Visual) { this.levarCliente(); const b = this.criar(v, nome, 'sd-cliente'); const pos = new V3(-3.6, 0.05, 5.4); b.raiz.position.copy(pos); this.cliente = { b, pos }; this.rastro = []; b.acenar(3); }
  levarCliente() { if (this.cliente) { this.cliente.b.soltar(this.cena); this.cliente = null; } }
  /** Arruma a sala particular: o nome na porta e os objetos de quem é dono dela */
  salaDeQuem(dono: string, itens: string[]) { escreverPorta(this.vivos.placaMesa, dono); this.vivos.itens.forEach((o, k) => { o.visible = itens.includes(k); }); }
  /** Continua sentado (ou treinando) depois de fechar o painel, até andar */
  ficar(id: PontoId | null) { this.fica = id; }
  /** Retratos dos perfis de cliente pra carteira, tirados com o próprio motor do jogo */
  retratos(t = 200): Record<string, string> {
    const cena = new THREE.Scene(); cena.environment = this.cena.environment; cena.environmentIntensity = 0.3; cena.add(new THREE.HemisphereLight('#ffffff', '#d8c8b8', this.op.leve ? 2.4 : 1.7)); const sol = new THREE.DirectionalLight('#ffedd2', 2.6); sol.position.set(-2.5, 3.5, 4); cena.add(sol); const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20); cam.position.set(0.62, 2.0, 2.9); cam.lookAt(0.03, 1.72, 0);
    const alvo = new THREE.WebGLRenderTarget(t, t, { samples: 4 }); const px = new Uint8Array(t * t * 4); const c = document.createElement('canvas'); c.width = c.height = t; const g = c.getContext('2d')!; const gama = new Uint8ClampedArray(256).map((_, i) => Math.round(255 * (i / 255 <= 0.0031308 ? (i / 255) * 12.92 : 1.055 * (i / 255) ** (1 / 2.4) - 0.055))); const saida: Record<string, string> = {}; const cor = new THREE.Color(); this.render.getClearColor(cor); const alfa = this.render.getClearAlpha(); this.render.setClearColor('#000000', 0);
    for (const f of FICHAS) { const b = new Cliente3D(this.ob, f.id, false, `retrato-${f.id}`); b.semSinal(); for (let i = 0; i < 30; i++) b.animar(0.4, 0.05, 'parado', false); b.raiz.rotation.y = 0.12; cena.add(b.raiz); this.render.setRenderTarget(alvo); this.render.clear(); this.render.render(cena, cam); this.render.readRenderTargetPixels(alvo, 0, 0, t, t, px); const im = g.createImageData(t, t); for (let y = 0; y < t; y++) for (let x = 0; x < t; x++) { const de = ((t - 1 - y) * t + x) * 4; const para = (y * t + x) * 4; const a = px[de + 3]; for (let k = 0; k < 3; k++) im.data[para + k] = gama[a ? Math.min(255, Math.round((px[de + k] * 255) / a)) : 0]; im.data[para + 3] = a; } g.putImageData(im, 0, 0); saida[f.id] = c.toDataURL('image/png'); b.soltar(cena); }
    this.render.setRenderTarget(null); this.render.setClearColor(cor, alfa); alvo.dispose(); return saida;
  }

  definirAndares(n: number) { while (this.andares.length < Math.min(n, 60)) { const a = novoAndar(this.ob, this.andares.length); this.andares.push(a); this.cen.predio.add(a); } this.cen.guindaste.position.y = Math.max(16, this.andares.length * 1.2 + 9); }
  /** Venda: a câmera vai até o prédio, o andar novo desce e estouram os fogos */
  subirAndar(comCamera = true) {
    const a = novoAndar(this.ob, this.andares.length); a.userData.cai = 13; a.position.y += 13; this.andares.push(a); this.cen.predio.add(a); const topo = 0.2 + this.andares.length * 1.2; this.comemorar();
    if (comCamera && !this.op.semMovimento && !this.plano) this.cinema = { ate: this.tempo + 5, olhar: new V3(PREDIO.x, topo * 0.62 + 2, PREDIO.z), de: new V3(PREDIO.x + 9, topo * 0.7 + 5, PREDIO.z + 30) };
    for (let i = 0; i < 9; i++) this.depois(500 + i * 400, () => this.fogos(PREDIO.x - 10 + Math.random() * 20, topo + 4 + Math.random() * 7, PREDIO.z + 3));
  }
  private depois(ms: number, f: () => void) { const t = setTimeout(() => { if (!this.morto) f(); }, ms); this.desligar.push(() => clearTimeout(t)); }
  fogos(x: number, y: number, z: number) { const c = new THREE.Color(['#ffd04a', '#ff4d6d', '#4fb4ff', '#3fe08a', '#b48cff'][Math.floor(Math.random() * 5)]); const p = new V3(x, y, z); for (let i = 0; i < 48; i++) this.solta(p, new V3().randomDirection().multiplyScalar(4.5 + Math.random() * 3.5), 1.1 + Math.random() * 0.6, c, 0.3, 4); }
  fogosAqui() { for (let i = 0; i < 6; i++) this.depois(i * 260, () => this.fogos(this.pos.x - 8 + Math.random() * 16, 7 + Math.random() * 4, this.pos.z - 8 - Math.random() * 4)); }
  confete(p = this.pos.clone().setY(2), n = 40) { const cs = ['#ffd04a', '#ff4d6d', '#4fb4ff', '#3fe08a', '#b48cff'].map((c) => new THREE.Color(c)); for (let i = 0; i < n; i++) this.solta(p, new V3((Math.random() - 0.5) * 6, 3.5 + Math.random() * 4, (Math.random() - 0.5) * 6), 1.2 + Math.random() * 0.7, cs[i % 5], 0.15, 6.5); }
  moedas(n: number) { const c = new THREE.Color('#ffd04a'); const p = this.pos.clone().setY(1.7); for (let i = 0; i < Math.min(60, 6 + n); i++) this.solta(p, new V3((Math.random() - 0.5) * 5, 4 + Math.random() * 4, (Math.random() - 0.5) * 5), 0.9 + Math.random() * 0.4, c, 0.17, 8); }
  chuvaDeMoedas() { const c = new THREE.Color('#ffd04a'); for (let k = 0; k < 14; k++) this.depois(k * 120, () => { for (let i = 0; i < 12; i++) this.solta(new V3(this.pos.x + (Math.random() - 0.5) * 16, 10, this.pos.z + (Math.random() - 0.5) * 12), new V3(0, -3, 0), 1.8, c, 0.24, 6); }); }
  private solta(p: THREE.Vector3, v: THREE.Vector3, vida: number, cor: THREE.Color, tam: number, peso: number) { if (this.particulas.length >= N_PART) this.particulas.shift(); this.particulas.push({ p: p.clone(), v, vida, total: vida, cor, tam, gira: Math.random() * 6, peso }); }
  /** Texto que sobe da cabeça do boneco: "+20 visita marcada" */
  aviso(texto: string, tipo: 'ponto' | 'info' = 'ponto') { const el = document.createElement('div'); el.className = `sd-sobe sd-${tipo}`; el.textContent = texto; this.camadaTexto.appendChild(el); this.avisos.push({ el, p: this.pos.clone().setY(3.1 + this.avisos.length * 0.5), t: 0 }); }
  agradar() { if (this.cao.pos.distanceTo(this.pos) <= 2.6) this.carinhoNaNega(); }
  // ── a Nega: carinho de verdade, barriga, bolinha e petisco ──
  /** A Nega vem pra frente da pessoa, a `d` metros, e as duas ficam se olhando enquanto durar */
  private negaNaFrente(d: number, seg: number) {
    const c = this.cao; this.levantar(); this.caminho = []; this.usarAoChegar = null; this.gesto = 0; this.velAgora = 0;
    c.caminho = []; c.corre = false; c.deita = 0; c.lambe = 0; c.indoLamber = false; if (c.busca !== 'volta') c.busca = '';
    const dx = c.pos.x - this.pos.x; const dz = c.pos.z - this.pos.z; const l = Math.hypot(dx, dz) || 1; let x = this.pos.x + (dx / l) * d; let z = this.pos.z + (dz / l) * d;
    if (this.grade.bate(x, z, 0.3)) { [x, z] = this.livrePerto(x, z); } c.alvo.set(x, 0.05, z); this.comNega = seg;
  }
  /** Carinho: ela senta de frente e levanta a cabeça, a pessoa agacha e faz carinho; no fim ela pula e lambe */
  carinhoNaNega() {
    const c = this.cao; if (this.travado || c.colo > 0 || c.barriga > 0 || c.come > 0) return;
    this.negaNaFrente(1.15, 2.7); c.colo = 2.8; this.eu.fazer('carinho', 2.6); this.op.aoSom?.('cao');
    this.depois(2500, () => { c.feliz = 1.2; c.lambe = 0.9; this.talvezSorte(); });
    this.op.aoAgradar?.();
  }
  /** Coçar a barriga: ela se joga de costas, de pata pra cima, e a pessoa agacha e coça */
  cocarBarriga() {
    const c = this.cao; if (this.travado || c.colo > 0 || c.barriga > 0 || c.come > 0) return;
    this.negaNaFrente(0.98, 3.2); c.barriga = 3.3; this.eu.fazer('coca', 3.1);
    this.depois(3200, () => { c.feliz = 1.4; this.op.aoSom?.('cao'); }); this.op.aoAgradar?.();
  }
  /** Joga a bolinha pra frente: a Nega corre, pega e traz de volta (aí dá pra jogar de novo) */
  jogarBolinha() {
    const c = this.cao; if (this.travado || c.colo > 0 || c.barriga > 0 || c.come > 0) return; const b = this.bolinhaDaNega(); if (b.estado === 'ar' || b.estado === 'boca') return;
    this.levantar(); this.caminho = []; this.gesto = 0; this.comNega = 0;
    // joga pro lado mais aberto: de onde está olhando, procura uma direção sem parede por perto
    let dir = this.rumo; for (let k = 0; k < 12; k++) { const g = this.rumo + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.5; if (!this.grade.bate(this.pos.x + Math.sin(g) * 6, this.pos.z + Math.cos(g) * 6, 0.3) && !this.grade.bate(this.pos.x + Math.sin(g) * 3, this.pos.z + Math.cos(g) * 3, 0.3)) { dir = g; break; } }
    this.rumo = dir; this.eu.fazer('joga', 0.95); b.estado = 'guardada'; b.m.visible = false;
    this.depois(400, () => { this.eu.pontaDoItem(this.tmp); b.m.position.set(this.pos.x + Math.sin(dir) * 0.35, Math.max(1.6, this.tmp.y), this.pos.z + Math.cos(dir) * 0.35); b.v.set(Math.sin(dir) * 8.5, 4.4, Math.cos(dir) * 8.5); b.estado = 'ar'; b.m.visible = true; c.busca = 'indo'; c.buscaT = 0; c.deita = 0; c.lambe = 0; c.caminho = []; this.op.aoSom?.('cao'); });
  }
  /** Petisco (quem comprou na loja): ela senta, pega no ar e mastiga */
  darPetisco() {
    const c = this.cao; if (this.travado || c.colo > 0 || c.barriga > 0 || c.come > 0) return;
    this.negaNaFrente(1.3, 2.2); c.colo = 0.9; this.eu.fazer('pega', 0.9);
    this.depois(700, () => { c.colo = 0; c.come = 1.6; const cor = new THREE.Color('#e2b23e'); for (let i = 0; i < 10; i++) this.solta(c.pos.clone().setY(1.05), new V3((Math.random() - 0.5) * 1.2, 1.4 + Math.random(), (Math.random() - 0.5) * 1.2), 1, cor, 0.09, 2); });
    this.depois(2300, () => { c.feliz = 1.6; this.op.aoSom?.('cao'); }); this.op.aoAgradar?.();
  }
  /** Tem bolinha no chão perto da pessoa, ou ainda não jogou: dá pra jogar */
  bolinhaPronta() { const b = this.bolinha; return !b || b.estado === 'guardada' || (b.estado === 'chao' && this.cao.busca !== 'indo'); }
  private bolinhaDaNega() {
    if (!this.bolinha) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), this.ob.mat('#d4ec3a', 0.08)); m.castShadow = this.sombraViva(); m.visible = false; this.cena.add(m); this.bolinha = { m, v: new V3(), estado: 'guardada' }; }
    return this.bolinha;
  }
  private passoBolinha(dt: number) {
    const b = this.bolinha; if (!b || (b.estado !== 'ar' && b.estado !== 'chao')) return; const p = b.m.position; const v = b.v;
    if (b.estado === 'ar' || v.lengthSq() > 0.01) {
      v.y -= 13 * dt; const nx = p.x + v.x * dt; const nz = p.z + v.z * dt; if (this.grade.bate(nx, p.z, 0.1)) v.x *= -0.55; else p.x = nx; if (this.grade.bate(p.x, nz, 0.1)) v.z *= -0.55; else p.z = nz; p.y += v.y * dt;
      if (p.y < 0.13) { p.y = 0.13; if (Math.abs(v.y) > 1.2) v.y = -v.y * 0.5; else { v.y = 0; b.estado = 'chao'; } const at = Math.exp(-dt * 2.6); v.x *= at; v.z *= at; }
      if (p.x < MUNDO.x0 + 1 || p.x > MUNDO.x1 - 1) v.x *= -0.5; if (p.z < MUNDO.z0 + 1 || p.z > MUNDO.z1 - 1) v.z *= -0.5; p.x = Math.min(MUNDO.x1 - 1, Math.max(MUNDO.x0 + 1, p.x)); p.z = Math.min(MUNDO.z1 - 1, Math.max(MUNDO.z0 + 1, p.z));
      b.m.rotation.x += v.z * dt * 6; b.m.rotation.z -= v.x * dt * 6;
    }
  }
  // ── a conversa com um colega, o toca aqui e o brinde ──
  /** Bate-papo: a pessoa fala, o colega responde (quem decide as falas é a tela: no CRM de verdade ninguém fala pelo outro) */
  papo(id: string, minha: string, dele?: string) {
    const n = this.npcs.get(id); if (!n) return; this.eu.falar(minha, 2.6); this.eu.fazer('conversa', 2.2);
    if (dele) { this.depois(2000, () => { n.b.falar(dele, 3.4); n.b.fazer('conversa', 2.6); }); this.depois(4700, () => { if (Math.random() < 0.6) n.b.fazer('ri', 1.3); }); }
  }
  /** Toca aqui: as duas mãos se encontram no alto, com faísca e estalo */
  tocaAqui(id: string) {
    const n = this.npcs.get(id); if (!n) return; this.eu.fazer('toca', 1.1); n.b.fazer('toca', 1.1);
    this.depois(470, () => { const meio = this.pos.clone().lerp(n.b.raiz.position, 0.5).setY(2.55); const c = new THREE.Color('#ffd04a'); for (let i = 0; i < 16; i++) this.solta(meio, new V3().randomDirection().multiplyScalar(2.2 + Math.random() * 1.5), 0.55, c, 0.09, 1.5); this.op.aoSom?.('palma'); });
    this.depois(1150, () => { this.eu.fazer('ri', 1); n.b.fazer('ri', 1.1); });
  }
  /** Brinde: todo mundo perto levanta a garrafa (quem não tem, ganha uma na hora) e bate no meio */
  brindar(ids?: string[]) {
    if (!this.eu.segura) this.segurar('cerveja'); else if (this.eu.segura === 'cigarro') return;
    const gente = Array.from(this.npcs.values()).filter((n) => !n.fora && (ids ? ids.includes(n.id) : n.b.raiz.position.distanceTo(this.pos) < 4.5));
    gente.forEach((n) => { if (!n.b.segura) { n.b.segurar('cerveja'); n.b.raiz.userData.devolve = true; } n.b.fazer('brinda', 1.4); this.virar(n.b.raiz, Math.atan2(this.pos.x - n.b.raiz.position.x, this.pos.z - n.b.raiz.position.z), 1); });
    this.eu.fazer('brinda', 1.4);
    this.depois(560, () => { const meio = this.pos.clone(); gente.forEach((n) => meio.add(n.b.raiz.position)); meio.multiplyScalar(1 / (gente.length + 1)).setY(2.3); const c = new THREE.Color('#fff2b0'); for (let i = 0; i < 22; i++) this.solta(meio, new V3().randomDirection().multiplyScalar(1.6 + Math.random() * 1.6), 0.7, c, 0.08, 1.2); this.op.aoSom?.('brinde'); });
    this.depois(1500, () => { this.eu.falar('Saúde!', 1.8); gente.forEach((n, k) => this.depois(160 * k, () => n.b.falar(['Saúde!', 'Tim-tim!', 'Às vendas!'][k % 3], 1.8))); });
    this.depois(6000, () => gente.forEach((n) => { if (n.b.raiz.userData.devolve) { n.b.segurar(null); n.b.raiz.userData.devolve = false; } }));
    return gente.length;
  }
  /** Vai até o isopor, agacha, pega a cerveja e abre (pssst, espuminha) */
  pegarCerveja() {
    if (this.eu.segura === 'cerveja') { this.eu.fazer('brinda', 0.8); return; }
    this.levantar(); const [x, z] = this.livrePerto(ISOPOR.x, ISOPOR.z + 0.95); this.caminho = this.grade.rota(this.pos.x, this.pos.z, x, z); this.usarAoChegar = null; this.marcar(x, z);
    const abre = () => { this.rumo = Math.PI; this.eu.fazer('pega', 0.85); this.depois(520, () => { this.segurar('cerveja'); this.op.aoSom?.('abre'); this.eu.pontaDoItem(this.tmp); const c = new THREE.Color('#fffaf0'); for (let i = 0; i < 9; i++) this.solta(this.tmp.clone(), new V3((Math.random() - 0.5) * 0.5, 0.7 + Math.random() * 0.6, (Math.random() - 0.5) * 0.5), 0.8, c, 0.06, 1.4); }); };
    if (this.caminho.length) this.aoParar = abre; else abre();
  }

  // ── Quadro a quadro ────────────────────────────────────────────────────────
  private medir() {
    this.larg = Math.max(1, this.el.clientWidth); this.alt = Math.max(1, this.el.clientHeight); const leve = !!this.op.leve;
    const pr = this.plano && this.retro && leve ? Math.min(0.4, 330 / this.alt) : Math.min(window.devicePixelRatio || 1, leve ? 1.5 : [1.75, 1.25, 1, this.forcaLeve ? 0.85 : 1][this.ritmo.nivel] || 1);
    this.render.setPixelRatio(pr); this.render.setSize(this.larg, this.alt); this.composer?.setPixelRatio(pr); this.composer?.setSize(this.larg, this.alt);
    this.compPlano?.setPixelRatio(pr); this.compPlano?.setSize(this.larg, this.alt);
    if (this.compPixel) { this.compPixel.setPixelRatio(1); this.compPixel.setSize(this.larg, this.alt); this.pixel?.setPixelSize(Math.max(2, Math.round(this.alt / 300))); }
    const a = this.larg / this.alt; this.camera.aspect = a; this.camera.fov = a < 0.8 ? 50 : 37; this.camera.updateProjectionMatrix();
  }
  /** Modo leve na mão: sem brilho, sem sombra, menos ponto na tela. Pra notebook fraco e bateria. */
  modoLeve(v: boolean) { if (this.op.leve) return; this.forcaLeve = v; const nivel = v ? 3 : this.palpite(); this.ritmo = { n: 0, soma: 0, nivel }; if (this.ao) this.ao.enabled = nivel === 0; this.sombraDeGente(); this.medir(); }
  medidas() { const i = this.render.info; return { desenhos: i.render.calls, triangulos: i.render.triangles, nivel: this.op.leve ? 'celular' : this.ritmo.nivel }; }
  /** Placa de vídeo do próprio processador (quase todo notebook de trabalho) já abre num nível mais leve */
  private palpite(): number { if (this.op.qualidadeFixa) return 0; try { const gl = this.render.getContext(); const x = gl.getExtension('WEBGL_debug_renderer_info'); const nome = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); if (/swiftshader|llvmpipe|basic render|HD Graphics [2-5]\d{2,3}\b|HD Graphics\)/i.test(nome)) return 3; if (/intel|uhd|iris|radeon\(tm\) graphics|vega \d|mali|adreno/i.test(nome)) return 1; } catch { /* sem a informação, começa cheio e mede */ } return 0; }
  /** Se o aparelho não acompanha, tira enfeite em vez de travar */
  private vigiarRitmo(dt: number) {
    if (this.op.qualidadeFixa || this.op.leve || this.forcaLeve || document.hidden || this.tempo < 1 || dt > 0.5) return; const r = this.ritmo; r.n++; r.soma += dt; const cedo = this.tempo < 12; if (r.n < (cedo ? 36 : 110)) return; const fps = r.n / r.soma; r.n = r.soma = 0;
    if (fps < 38 && r.nivel < 3) { r.nivel = Math.min(3, r.nivel + (fps < 20 ? 2 : 1)); this.op.aoNivel?.(r.nivel); if (this.ao) this.ao.enabled = false; this.sombraDeGente(); this.medir(); }
  }
  private laco = () => {
    this.raf = requestAnimationFrame(this.laco); const real = this.relogio.getDelta(); if (document.hidden) return; const dt = Math.min(0.05, real); this.tempo += dt; this.vigiarRitmo(real);
    this.passo(dt);
    // sombra: quadro sim, quadro não, quando a placa é fraca
    this.quadro++;
    if (this.plano && !this.depo) { if (this.compPixel && this.retro) this.compPixel.render(); else if (this.compPlano) this.compPlano.render(); else this.render.render(this.cena, this.orto); } else if (this.composer && this.ritmo.nivel < 2) this.composer.render(); else this.render.render(this.cena, this.camera);
  };

  /** Um passo do mundo inteiro, sem desenhar (o laço usa; as fotos de teste também) */
  passo(dt: number) { this.passoEu(dt); this.passoColegas(dt); this.passoCao(dt); this.passoBolinha(dt); this.passoRua(dt); this.passoCenario(dt); this.passoParedes(dt); if (passoTerreno(this.terreno, this.pos.x, this.pos.z, dt, [this.cao.pos])) this.sombraSuja = true; this.passoCamera(dt); this.passoSombrinhas(); this.passoTrilha(); this.passoTextos(dt); }
  /** Sombra ao vivo (a cada quadro, com boneco projetando) só no nível mais alto */
  private sombraViva() { return this.ritmo.nivel === 0 && !this.forcaLeve && !this.op.leve; }
  /** Boneco só projeta sombra de verdade quando a sombra é ao vivo; senão, fica a sombrinha */
  private sombraDeGente() {
    const v = this.sombraViva(); const poe = (o: THREE.Object3D) => o.traverse((q) => { if ((q as THREE.Mesh).isMesh) q.castShadow = v; });
    poe(this.eu.raiz); poe(this.janete.raiz); this.npcs.forEach((n) => poe(n.b.raiz)); this.rua.forEach((r) => poe(r.b.raiz)); if (this.cliente) poe(this.cliente.b.raiz); poe(this.cao.raiz);
    if (this.lead) poe(this.lead.g); this.sombraSuja = true;
  }
  /** Os pontinhos do caminho: uma malha só, até 70 pontos, do pé da pessoa até o destino */
  private trilha!: THREE.InstancedMesh;
  private montarTrilha() {
    const g = new THREE.CircleGeometry(0.11, 12); g.rotateX(-Math.PI / 2);
    this.trilha = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#ff3364', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }), 70); this.trilha.frustumCulled = false; this.trilha.count = 0; this.trilha.renderOrder = 1; this.cena.add(this.trilha);
  }
  private passoTrilha() {
    const t = this.trilha; if (!t) return; let n = 0; const passo = 0.62; let sobra = passo - ((this.tempo * 1.6) % passo); /* os pontinhos andam na direção do destino */ let x = this.pos.x; let z = this.pos.z;
    if (this.caminho.length && !this.passeando && !this.entrada) for (const [ax, az] of this.caminho) { const dx = ax - x; const dz = az - z; const d = Math.hypot(dx, dz); let s = passo - sobra; while (s < d && n < 70) { this.m4.makeTranslation(x + (dx / d) * s, 0.115, z + (dz / d) * s); t.setMatrixAt(n++, this.m4); s += passo; } sobra = (sobra + d) % passo; x = ax; z = az; if (n >= 70) break; }
    t.count = n; t.instanceMatrix.needsUpdate = true;
  }
  private montarSombrinhas() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!; const gr = g.createRadialGradient(32, 32, 1, 32, 32, 31); gr.addColorStop(0, 'rgba(20,16,30,0.62)'); gr.addColorStop(0.55, 'rgba(20,16,30,0.3)'); gr.addColorStop(1, 'rgba(20,16,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    this.sombrinhas = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }), 56);
    this.sombrinhas.frustumCulled = false; this.sombrinhas.count = 0; this.sombrinhas.renderOrder = 1; this.cena.add(this.sombrinhas);
  }
  private passoSombrinhas() {
    const s = this.sombrinhas; if (!s) return; const k = this.sombraViva() ? 0.85 : 1.15; let n = 0;
    const poe = (x: number, z: number, r: number) => { if (n >= 56) return; this.m4.makeScale(r * k, 1, r * k).setPosition(x, 0.12, z); s.setMatrixAt(n++, this.m4); };
    if (!this.entrada) poe(this.pos.x, this.pos.z, this.noAssento !== null && this.assentos[this.noAssento].pose === 'dorme' ? 1.6 : 1.2);
    poe(JANETE.x, JANETE.z, 1.2); this.npcs.forEach((q) => { const p = q.b.raiz.position; poe(p.x, p.z, q.fora ? 1.7 : 1.2); }); this.rua.forEach((v) => poe(v.pos.x, v.pos.z, 1.15)); if (this.cliente) poe(this.cliente.pos.x, this.cliente.pos.z, 1.15);
    poe(this.cao.pos.x, this.cao.pos.z, this.cao.deita > 0 ? 1.15 : 0.95);
    s.count = n; s.instanceMatrix.needsUpdate = true; (s.material as THREE.MeshBasicMaterial).opacity = this.sombraViva() ? 0.6 : 1;
  }
  private andar(p: THREE.Vector3, dx: number, dz: number) { const preso = this.grade.bate(p.x, p.z); if (preso || !this.grade.bate(p.x + dx, p.z)) p.x += dx; if (preso || !this.grade.bate(p.x, p.z + dz)) p.z += dz; }
  private seguir(p: THREE.Vector3, caminho: Ponto[], passo: number): number | null {
    if (!caminho.length) return null; const [ax, az] = caminho[0]; const dx = ax - p.x; const dz = az - p.z; const d = Math.hypot(dx, dz);
    if (d <= passo) { p.x = ax; p.z = az; caminho.shift(); } else { p.x += (dx / d) * passo; p.z += (dz / d) * passo; } return Math.atan2(dx, dz);
  }
  private virar(o: THREE.Object3D, alvo: number, dt: number) { const d = Math.atan2(Math.sin(alvo - o.rotation.y), Math.cos(alvo - o.rotation.y)); o.rotation.y += d * Math.min(1, dt * 11); }
  private resto(p: THREE.Vector3, c: Ponto[]) { let t = 0; let x = p.x; let z = p.z; for (const [a, b] of c) { t += Math.hypot(a - x, b - z); x = a; z = b; } return t; }

  private passoEu(dt: number) {
    let vx = this.alav.x; let vz = this.alav.y; const t = this.teclas;
    if (t.has('arrowleft') || t.has('a')) vx -= 1; if (t.has('arrowright') || t.has('d')) vx += 1; if (t.has('arrowup') || t.has('w')) vz -= 1; if (t.has('arrowdown') || t.has('s')) vz += 1;
    const m = Math.hypot(vx, vz); let e: Estado = 'parado'; const sentado = this.travado && this.emPainel ? this.alvos.find((a) => a.id === this.emPainel) : null; const encara = this.travado && this.emPainel && !sentado ? this.ondeFica(this.emPainel) : null;
    if (m > 0.12 || this.caminho.length) this.fica = null;
    if (m > 0.12 && this.noAssento !== null) this.levantar();
    if (m > 0.12) this.comNega = 0;
    if (m > 0.12) {
      // arranca macio (sem dar o tranco) e vira pra onde aponta
      const alvoV = (this.correndo ? CORRE : ANDA) * Math.min(1, m); this.velAgora += (alvoV - this.velAgora) * Math.min(1, dt * (alvoV > this.velAgora ? 8 : 14));
      this.dirAnda.x = vx / m; this.dirAnda.z = vz / m; const k = this.velAgora * dt; this.andar(this.pos, this.dirAnda.x * k, this.dirAnda.z * k); this.rumo = Math.atan2(vx, vz); e = this.correndo ? 'patinete' : 'andando';
    } else if (this.caminho.length) {
      const longe = this.resto(this.pos, this.caminho); const pat = this.correndo || longe > 9 || (this.eu.raiz.userData.pat && longe > 3); this.eu.raiz.userData.pat = pat;
      // embala no começo e diminui no fim, pra chegar parando
      const alvoV = (pat ? CORRE : ANDA) * (this.passeando ? 1.7 : 1) * Math.min(1, 0.35 + longe / 1.6); this.velAgora += (alvoV - this.velAgora) * Math.min(1, dt * 8);
      const x0 = this.pos.x; const z0 = this.pos.z; const r = this.seguir(this.pos, this.caminho, this.velAgora * dt); if (r !== null) this.rumo = r; const dd = Math.hypot(this.pos.x - x0, this.pos.z - z0); if (dd > 1e-4) { this.dirAnda.x = (this.pos.x - x0) / dd; this.dirAnda.z = (this.pos.z - z0) / dd; } e = pat ? 'patinete' : 'andando';
      if (!this.caminho.length) { this.velAgora = 0; e = 'parado'; this.eu.raiz.userData.pat = false; /* chegou: para (e o que for fazer ao chegar não é cancelado pelo passo) */ if (this.indoSentar !== null) { const i = this.indoSentar; this.indoSentar = null; this.sentarJa(i); } if (this.aoParar) { const f = this.aoParar; this.aoParar = null; f(); } if (this.usarAoChegar) { const u = this.usarAoChegar; this.usarAoChegar = null; const o = this.ondeFica(u); if (o && Math.hypot(o.x - this.pos.x, o.z - this.pos.z) > 2.6) this.irAte(u); else if (o) this.op.aoUsar(u); } }
    } else if (this.velAgora > 0.05 && !this.travado && this.noAssento === null) {
      // soltou a tecla: freia em meio passo, em vez de parar seco
      this.velAgora = Math.max(0, this.velAgora - dt * 26); const k = this.velAgora * dt; this.andar(this.pos, this.dirAnda.x * k, this.dirAnda.z * k); if (this.velAgora > 0.7) e = 'andando';
    } else if (this.noAssento !== null) {
      const a = this.assentos[this.noAssento]; const q = Math.min(1, dt * 7); this.pos.x += (a.x - this.pos.x) * q; this.pos.z += (a.z - this.pos.z) * q; this.rumo = a.giro; const falta = Math.abs(Math.atan2(Math.sin(a.giro - this.eu.raiz.rotation.y), Math.cos(a.giro - this.eu.raiz.rotation.y))); e = falta > 0.6 && a.pose !== 'dorme' ? 'parado' : a.pose;
    } else if (sentado && Math.hypot(sentado.x - this.pos.x, sentado.z - this.pos.z) < 1.6) { this.pos.x += (sentado.x - this.pos.x) * Math.min(1, dt * 6); this.pos.z += (sentado.z - this.pos.z) * Math.min(1, dt * 6); this.rumo = sentado.giro; e = sentado.pose; } else if (encara || this.aperto) { const o = encara || this.ondeFica(`cliente:${this.aperto!.id}`); if (o) this.rumo = Math.atan2(o.x - this.pos.x, o.z - this.pos.z); if (this.aperto && Math.abs(this.pos.z - BALCAO.z) < 1.6 && Math.abs(this.pos.x - BALCAO.x) < 1.4) { this.pos.x += (BALCAO.x + 0.45 - this.pos.x) * Math.min(1, dt * 5); this.pos.z += (BALCAO.z - this.pos.z) * Math.min(1, dt * 5); } if (this.aperto && this.aperto.t < 1.25) e = 'aperto'; } else if (this.fica && (!this.travado || this.passeando)) { const a = this.alvos.find((q) => q.id === this.fica); if (a && Math.hypot(a.x - this.pos.x, a.z - this.pos.z) < 0.7) { e = a.pose; this.rumo = a.giro; } else this.fica = null; } else if (this.comNega > 0) { this.comNega -= dt; this.rumo = Math.atan2(this.cao.pos.x - this.pos.x, this.cao.pos.z - this.pos.z); } else if (this.gesto > 0) { this.gesto -= dt; e = 'danca'; }
    if (this.entrada) { this.rumo = Math.sin(this.tempo * 0.5) * 0.35; if (Math.floor(this.tempo) % 9 === 3) this.eu.acenar(0.8); }
    if (this.depo) { this.rumo = 0; e = 'parado'; }
    if (this.festa > 0 && e === 'parado' && !this.depo) e = 'danca';
    if (this.itemDe && Math.hypot(this.pos.x - this.itemDe.x, this.pos.z - this.itemDe.z) > 14) this.segurar(null);
    if (this.eu.segura === 'cigarro' && !this.op.semMovimento) {
      const traga = this.eu.tragando(); if (Math.random() < dt * (traga ? 1 : 4)) { this.eu.pontaDoItem(this.tmp); this.solta(this.tmp.clone(), new V3((Math.random() - 0.5) * 0.14, 0.38 + Math.random() * 0.2, (Math.random() - 0.5) * 0.14), 2.0, new THREE.Color('#e3e6ec'), 0.1, -0.12); }
      // acabou a tragada: solta a fumaça pela boca
      if (this.tragava && !traga) { const b = this.pos.clone().setY(this.eu.alto - 0.38); b.x += Math.sin(this.rumo) * 0.32; b.z += Math.cos(this.rumo) * 0.32; for (let i = 0; i < 7; i++) this.solta(b.clone(), new V3(Math.sin(this.rumo) * 0.5 + (Math.random() - 0.5) * 0.3, 0.3 + Math.random() * 0.3, Math.cos(this.rumo) * 0.5 + (Math.random() - 0.5) * 0.3), 1.8, new THREE.Color('#eef0f4'), 0.14, -0.1); }
      this.tragava = traga;
    }
    if (e === 'patinete' && this.eu.visual.rastro && Math.random() < dt * 26) this.solta(new V3(this.pos.x - Math.sin(this.rumo) * 0.7, 0.35, this.pos.z - Math.cos(this.rumo) * 0.7), new V3((Math.random() - 0.5) * 0.8, 0.9 + Math.random(), (Math.random() - 0.5) * 0.8), 0.9, new THREE.Color(this.eu.visual.rastro), 0.17, 0.4);
    this.eu.raiz.position.copy(this.pos); this.virar(this.eu.raiz, this.rumo, dt); this.eu.animar(e, dt, this.op.semMovimento, this.velAgora);

    let perto: AlvoId | null = null; let d0 = 9; for (const a of this.alvos) { const d = Math.hypot(this.pos.x - a.x, this.pos.z - a.z); if (d < a.raio && d < d0) { d0 = d; perto = a.id; } }
    { let q: AlvoId | null = null; let m = 2; this.rua.forEach((v, id) => { const d = Math.hypot(this.pos.x - v.pos.x, this.pos.z - v.pos.z); if (!v.preso && v.saindo === undefined && d < m) { m = d; q = `cliente:${id}`; } }); if (q) perto = q; else if (!perto) { m = 1.7; this.npcs.forEach((n, id) => { const o = n.b.raiz.position; const d = Math.hypot(this.pos.x - o.x, this.pos.z - o.z); if (d < m) { m = d; q = `gente:${id}`; } }); if (q) perto = q; } }
    // a Nega e os lugares de sentar entram quando não tem cliente, colega nem sala mais perto
    if (!perto && !this.travado && Math.hypot(this.pos.x - this.cao.pos.x, this.pos.z - this.cao.pos.z) < 2.1) perto = 'cao:nega';
    if (this.noAssento === null && !this.travado && (!perto || (!perto.includes(':') && d0 > 0.9))) { const s = this.assentoPerto(this.pos.x, this.pos.z, 1.25); if (s !== null) perto = `assento:${s}`; }
    if (!perto && this.noAssento !== null && !this.travado) perto = `assento:${this.noAssento}`;
    if (perto !== this.pertoDe) { this.pertoDe = perto; this.op.aoChegarPerto(perto); }
    { let dentro: SalaId | null = null; for (const s of SALAS) if (Math.abs(this.pos.x - s.x) < s.w / 2 + 0.2 && Math.abs(this.pos.z - s.z) < s.d / 2 + 0.3) dentro = s.id; if (dentro !== this.salaAgora) { this.salaAgora = dentro; this.op.aoSala?.(dentro); } }
    this.publicar(m > 0.12 || this.caminho.length > 0);

    if (this.lead) { const l = this.lead; l.y = Math.max(0.62, l.y - dt * 13); l.g.position.y = l.y + (l.y <= 0.62 ? 0.12 + Math.sin(this.tempo * 3) * 0.12 : 0); l.g.rotation.y += dt * 1.3; (l.feixe.material as THREE.MeshBasicMaterial).opacity = 0.2 + Math.sin(this.tempo * 4) * 0.07; if (l.y < 1.2 && Math.hypot(this.pos.x - l.x, this.pos.z - l.z) < 1.25) { if (this.op.podeLead && !this.op.podeLead()) { if (this.tempo > this.negou) { this.negou = this.tempo + 6; this.op.aoNegarLead?.(); } } else { this.confete(new V3(l.x, 1, l.z)); this.tirarLead(); this.op.aoPegarLead(l.x, l.z); } } }
    if (this.cliente) {
      const c = this.cliente; const u = this.rastro[this.rastro.length - 1]; if (!u || u.distanceTo(this.pos) > 0.3) this.rastro.push(this.pos.clone()); if (this.rastro.length > 400) this.rastro.shift();
      let est: Estado = 'parado'; const dist = c.pos.distanceTo(this.pos);
      if (dist > 1.8 && this.rastro.length) { const a = this.rastro[0]; const d = c.pos.distanceTo(a); const passo = (dist > 6 ? CORRE * 1.15 : ANDA * 1.05) * dt; this.virar(c.b.raiz, Math.atan2(a.x - c.pos.x, a.z - c.pos.z), dt); if (d <= passo + 0.05) this.rastro.shift(); else c.pos.add(this.tmp.copy(a).sub(c.pos).multiplyScalar(passo / d)); est = 'andando'; } else this.virar(c.b.raiz, Math.atan2(this.pos.x - c.pos.x, this.pos.z - c.pos.z), dt);
      c.b.raiz.position.copy(c.pos); c.b.animar(est, dt, this.op.semMovimento);
    }
    const dj = Math.hypot(this.pos.x - JANETE.x, this.pos.z - JANETE.z); this.virar(this.janete.raiz, dj < 11 ? Math.atan2(this.pos.x - JANETE.x, this.pos.z - JANETE.z) * 0.85 : 0, dt * 0.5); this.janete.animar(this.festa > 0 ? 'danca' : 'parado', dt, this.op.semMovimento);
  }

  /** Avisa os outros pra onde estou indo: na largada, ao parar e no máximo a cada segundo e meio */
  private publicar(anda: boolean) {
    const p = this.publicado; const c = this.caminho[this.caminho.length - 1]; const [x, z] = c || [this.pos.x, this.pos.z]; const longe = Math.hypot(x - p.x, z - p.z) > 1; if (this.entrada || !this.op.aoAndar) return;
    if ((longe && this.tempo - p.t > 1.5) || (p.anda && !anda && Math.hypot(x - p.x, z - p.z) > 0.3)) { this.publicado = { x, z, t: this.tempo, anda }; this.op.aoAndar(x, z); } else p.anda = anda;
  }

  // ── clientes na rua e a costela ──
  private passoRua(dt: number) {
    const t = this.tempo;
    this.rua.forEach((v) => {
      let e: Estado = 'parado'; const d = Math.hypot(v.pos.x - this.pos.x, v.pos.z - this.pos.z); const alvo = this.emPainel === `cliente:${v.s.id}`;
      if (v.saindo !== undefined) { // atendido: vai embora andando, acena uma vez e some no fim do caminho
        v.saindo += dt; if (v.caminho.length) { const r = this.seguir(v.pos, v.caminho, 1.7 * dt); if (r !== null) this.virar(v.b.raiz, r, dt); e = 'andando'; }
        const k = v.caminho.length ? 1 : Math.max(0, 1 - (v.saindo - (v.b.raiz.userData.parou ??= v.saindo)) * 3); v.b.raiz.scale.setScalar(Math.max(0.001, k));
        if (k <= 0 || v.saindo > 14) { this.irEmbora(v.s.id); return; } v.b.raiz.position.copy(v.pos); v.b.animar(t, dt, e, false); return;
      }
      if (!v.preso && !v.caminho.length && !alvo && Math.hypot(v.pos.x - v.s.x, v.pos.z - v.s.z) > 0.3) v.caminho = [[v.s.x, v.s.z]];
      if (!v.preso) { if (v.caminho.length) { const r = this.seguir(v.pos, v.caminho, (v.s.perfil === 'novo' ? 2.6 : 1.5) * dt); if (r !== null && !alvo) this.virar(v.b.raiz, r, dt); e = 'andando'; } else { v.espera -= dt; if (alvo || (d < 2.4 && Math.abs(this.pos.x - v.pos.x) > 0.8)) this.virar(v.b.raiz, Math.atan2(this.pos.x - v.pos.x, this.pos.z - v.pos.z), dt * 0.7); else this.virar(v.b.raiz, -Math.PI / 2, dt * 0.7); if (!v.el.dataset.viu && d < 4) { v.el.dataset.viu = '1'; v.b.b.acenar(1.3); } } }
      if (this.aperto?.id === v.s.id) { const w = this.aperto; w.t += dt; const dx = this.pos.x - v.pos.x; const dz = this.pos.z - v.pos.z; const l = Math.hypot(dx, dz) || 1; if (l > 1.32) { const k = Math.min(l - 1.32, dt * 3); v.pos.x += (dx / l) * k; v.pos.z += (dz / l) * k; } this.virar(v.b.raiz, Math.atan2(dx, dz), dt); e = w.t < 1.25 ? 'aperto' : 'parado'; if (w.t >= 1.25 && !v.el.dataset.fim) { v.el.dataset.fim = '1'; v.b.b.pular(0.8); this.confete(new V3(v.pos.x, 1.9, v.pos.z), v.s.vip ? 80 : 40); } if (w.t > 2.1) { this.aperto = null; v.preso = false; v.saindo = 0; v.el.style.display = 'none'; const [x, z] = this.livrePerto(15, 11.4); v.caminho = this.grade.rota(v.pos.x, v.pos.z, x, z); if (!v.caminho.length) v.caminho = [[v.pos.x + 1.2, v.pos.z + 2.4]]; v.b.b.acenar(2.2); w.fim(); } }
      v.b.raiz.position.copy(v.pos); v.b.animar(t, dt, e, d < 2.2);
    });
    this.fogo.animar(t, dt, this.horaAtual !== 'dia'); if (Math.random() < dt * 5 && Math.hypot(this.pos.x - FOGO.x, this.pos.z - FOGO.z) < 26) this.solta(new V3(FOGO.x + (Math.random() - 0.5) * 0.6, 1.5, FOGO.z + (Math.random() - 0.5) * 0.4), new V3(0.3 + Math.random() * 0.4, 1.5, 0), 2.4, new THREE.Color('#ffffff').lerp(new THREE.Color(this.luz.nevoa), 0.6), 0.3, -0.25);
  }

  private passoColegas(dt: number) {
    let r = 0; this.npcs.forEach((n) => {
      const p = n.b.raiz.position; let e: Estado = 'parado';
      if (n.fora) { const [x, z] = REDES[r % REDES.length]; r++; p.set(x, 0.05, z); n.b.raiz.rotation.y = Math.PI / 2; n.b.animar('dorme', dt); if (n.folga && Math.random() < dt * 1.6) this.solta(new V3(x + (Math.random() - 0.5) * 1.8, 1.1, z + (Math.random() - 0.5) * 0.7), new V3(0, 0.7, 0), 1.2, new THREE.Color('#ffd98a'), 0.07, -0.1); return; }
      const papo = this.emPainel === `gente:${n.id}`;
      if (papo) { const l = n.lugar; const sentado = !!l && ['senta', 'liga', 'dorme'].includes(l.pose) && Math.hypot(l.x - p.x, l.z - p.z) < 0.7; if (sentado) { e = l!.pose; this.virar(n.b.raiz, l!.giro, dt); } else this.virar(n.b.raiz, Math.atan2(this.pos.x - p.x, this.pos.z - p.z), dt); n.espera = Math.max(n.espera, 3); } else
      if (n.caminho.length) { const pat = this.resto(p, n.caminho) > 16; const r = this.seguir(p, n.caminho, (pat ? 8.5 : 3.6) * dt); if (r !== null) this.virar(n.b.raiz, r, dt); e = pat ? 'patinete' : 'andando'; } else {
        n.espera -= dt; const l = n.lugar; if (l && Math.hypot(l.x - p.x, l.z - p.z) < 0.7) { p.x = l.x; p.z = l.z; this.virar(n.b.raiz, l.giro, dt); e = l.pose === 'pe' ? 'parado' : l.pose; }
        if (n.x !== undefined && n.z !== undefined && !n.ocupado) { if (Math.hypot(n.x - p.x, n.z - p.z) > 0.8) { n.lugar = null; n.caminho = this.grade.rota(p.x, p.z, n.x, n.z); } n.espera = 1; } else if (n.espera <= 0) { n.lugar = this.lugarNaSala(n); n.caminho = this.grade.rota(p.x, p.z, n.lugar.x, n.lugar.z); if (n.caminho.length) { const f = n.caminho[n.caminho.length - 1]; if (Math.hypot(f[0] - n.lugar.x, f[1] - n.lugar.z) > 0.05) n.caminho.push([n.lugar.x, n.lugar.z]); } n.espera = 26 + Math.random() * 40; }
      }
      if (n.b.raiz.userData.danca > 0) { n.b.raiz.userData.danca -= dt; if (e === 'parado') e = 'danca'; }
      if (this.festa > 0 && e === 'parado') e = 'danca'; n.b.animar(e, dt, this.op.semMovimento);
    });
  }

  /** Quem tá mais perto da Nega agora (a gente ou um colega), pra ela ir lamber */
  private genteDaNega(raio: number): THREE.Vector3 | null {
    const c = this.cao; let melhor: THREE.Vector3 | null = null; let d = raio;
    const ve = (p: THREE.Vector3) => { const q = Math.hypot(p.x - c.pos.x, p.z - c.pos.z); if (q < d) { d = q; melhor = p; } };
    ve(this.pos); this.npcs.forEach((n) => { if (!n.fora) ve(n.b.raiz.position); }); return melhor;
  }
  /** A cena de sorte: a câmera fecha na Nega lambendo, o boneco faz carinho e ri, e no fim cai o bônus. Rara de propósito. */
  private talvezSorte() {
    const c = this.cao; if (this.tempo < this.proxSorte || Math.random() > 0.5) return; if (this.genteDaNega(1.9) !== this.pos) return;
    if (this.travado || this.emPainel || this.cinema || this.depo || this.entrada || this.passeando || this.voo || this.plano || this.salaAgora === 'ligacao' || this.op.podeSorteNega?.() === false) return;
    this.proxSorte = this.tempo + 240; this.caminho = []; c.lambe = 2.6; c.feliz = 0.5;
    this.rumo = Math.atan2(c.pos.x - this.pos.x, c.pos.z - this.pos.z); this.eu.acenar(2); this.depois(700, () => this.eu.falar('Hahaha! Nega!', 2));
    if (!this.op.semMovimento) { const meio = this.pos.clone().lerp(c.pos, 0.5).setY(0.85); const lado = new V3(c.pos.z - this.pos.z, 0, this.pos.x - c.pos.x).normalize(); this.cinema = { ate: this.tempo + 2.6, olhar: meio, de: meio.clone().addScaledVector(lado, 3.4).add(new V3(0, 1.5, 1.2)) }; }
    this.depois(2300, () => { const cor = new THREE.Color('#ffd04a'); for (let i = 0; i < 12; i++) this.solta(this.pos.clone().setY(1.6), new V3((Math.random() - 0.5) * 1.6, 2 + Math.random(), (Math.random() - 0.5) * 1.6), 1.2, cor, 0.12, 2.2); this.op.aoSorteNega?.(); });
  }
  private passoCao(dt: number) {
    const c = this.cao; c.feliz = Math.max(0, c.feliz - dt); let anda = false; c.proxCorrida -= dt;
    c.colo = Math.max(0, c.colo - dt); c.barriga = Math.max(0, c.barriga - dt); c.come = Math.max(0, c.come - dt);
    const quieta = c.colo > 0 || c.barriga > 0 || c.come > 0; // com a pessoa: fica parada de frente pra ela
    if (c.feliz > 0 && !quieta) { c.deita = 0; c.lambe = Math.max(c.lambe, 0.6); } // carinho acorda e ganha lambida
    const perto = this.genteDaNega(1.7); const b = this.bolinha;
    if (quieta) {
      c.caminho = []; c.corre = false; c.pos.x += (c.alvo.x - c.pos.x) * Math.min(1, dt * 5); c.pos.z += (c.alvo.z - c.pos.z) * Math.min(1, dt * 5);
      // de frente pra pessoa; de barriga pra cima, de lado (a barriga fica na frente da mão, a cabeça pro lado)
      this.virar(c.raiz, Math.atan2(this.pos.x - c.pos.x, this.pos.z - c.pos.z) + (c.barriga > 0 ? Math.PI / 2 : 0), dt);
      if (Math.random() < dt * (c.barriga > 0 ? 5 : 4)) this.solta(c.pos.clone().setY(c.barriga > 0 ? 0.75 : 1.25), new V3((Math.random() - 0.5) * 0.7, 1.1 + Math.random() * 0.6, (Math.random() - 0.5) * 0.7), 1, new THREE.Color('#ff6f93'), 0.1, -0.35);
    } else if (c.busca && b) { // a bolinha: corre atrás, pega com a boca e traz
      c.buscaT += dt; c.deita = 0; c.lambe = 0;
      if (c.busca === 'indo') {
        const alvo = b.m.position; const d = Math.hypot(alvo.x - c.pos.x, alvo.z - c.pos.z);
        if (d < 0.55 && b.estado === 'chao') { b.estado = 'boca'; b.v.set(0, 0, 0); c.busca = 'volta'; c.buscaT = 0; c.caminho = []; }
        else if (c.buscaT > 12) { c.busca = ''; b.estado = 'guardada'; b.m.visible = false; } // não achou caminho: desiste
        else { if (!c.caminho.length || Math.random() < dt * 2.5) c.caminho = this.grade.rota(c.pos.x, c.pos.z, alvo.x, alvo.z); c.corre = true; }
      } else if (c.busca === 'volta') {
        const d = Math.hypot(this.pos.x - c.pos.x, this.pos.z - c.pos.z);
        if (d < 1.45) { b.estado = 'chao'; c.cabeca.getWorldPosition(b.m.position); b.m.position.y = 0.4; b.v.set(Math.sin(c.raiz.rotation.y) * 0.8, 1.2, Math.cos(c.raiz.rotation.y) * 0.8); c.busca = 'espera'; c.buscaT = 0; c.caminho = []; c.corre = false; c.feliz = 0.6; this.op.aoSom?.('cao'); }
        else if (c.buscaT > 14) { c.busca = ''; b.estado = 'guardada'; b.m.visible = false; }
        else { if (!c.caminho.length || Math.random() < dt * 2.5) c.caminho = this.grade.rota(c.pos.x, c.pos.z, this.pos.x, this.pos.z); c.corre = true; }
      } else { // esperando a próxima: sentada, olhando pra pessoa, rabo varrendo o chão
        this.virar(c.raiz, Math.atan2(this.pos.x - c.pos.x, this.pos.z - c.pos.z), dt); if (c.buscaT > 9 || c.pos.distanceTo(this.pos) > 9) c.busca = '';
      }
      if (c.caminho.length && c.busca !== 'espera') { const r = this.seguir(c.pos, c.caminho, 9.5 * dt); if (r !== null) this.virar(c.raiz, r, dt); anda = true; }
      if (b.estado === 'boca') { c.cabeca.getWorldPosition(this.tmp); const g = c.raiz.rotation.y; b.m.position.set(this.tmp.x + Math.sin(g) * 0.3, this.tmp.y - 0.08, this.tmp.z + Math.cos(g) * 0.3); }
    } else if (c.lambe > 0) { // parou em alguém e tá lambendo
      c.lambe -= dt; c.caminho = []; c.corre = false; if (perto) this.virar(c.raiz, Math.atan2(perto.x - c.pos.x, perto.z - c.pos.z), dt);
      if (Math.random() < dt * 3) this.solta(c.pos.clone().setY(1.05), new V3((Math.random() - 0.5) * 0.6, 1.2 + Math.random() * 0.5, (Math.random() - 0.5) * 0.6), 0.9, new THREE.Color('#ff7a9a'), 0.1, -0.4);
      if (c.lambe <= 0 && Math.random() < 0.35) c.deita = 16 + Math.random() * 22; // às vezes se joga ali mesmo
    } else if (c.deita > 0) c.deita -= dt;
    else if (c.caminho.length) {
      const vel = c.corre ? 9.5 : this.seguePet && c.pos.distanceTo(this.pos) > 5 ? 9 : 3; const r = this.seguir(c.pos, c.caminho, vel * dt); if (r !== null) this.virar(c.raiz, r, dt); anda = true;
      if (!c.caminho.length) { if (c.corre) { c.corre = false; c.deita = 22 + Math.random() * 26; } else if (c.indoLamber && this.genteDaNega(1.9)) { c.lambe = 2.4 + Math.random() * 1.2; this.talvezSorte(); } c.indoLamber = false; }
    } else {
      c.espera -= dt;
      if (c.proxCorrida <= 0 && !this.seguePet) { // a corridinha: uns 20 metros de uma vez, e depois cansa
        const longe = RUA.filter(([x, z]) => Math.hypot(x - c.pos.x, z - c.pos.z) > 12 && Math.hypot(x - c.pos.x, z - c.pos.z) < 26); const [x, z] = longe.length ? longe[Math.floor(Math.random() * longe.length)] : RUA[0];
        c.caminho = this.grade.rota(c.pos.x, c.pos.z, x, z); c.corre = c.caminho.length > 0; c.proxCorrida = 55 + Math.random() * 60;
      } else if (c.espera <= 0 && !(this.seguePet && c.pos.distanceTo(this.pos) < 3)) {
        // vai até alguém (a gente ou um colega) ou passeia pela praça
        const alguem = this.seguePet ? this.pos : Math.random() < 0.6 ? this.genteDaNega(16) : null;
        const [x, z] = alguem ? [alguem.x + (Math.random() - 0.5) * 1.2, alguem.z + 0.9] : RUA[Math.floor(Math.random() * RUA.length)];
        c.caminho = this.grade.rota(c.pos.x, c.pos.z, x, z); c.indoLamber = !!alguem && !this.seguePet; c.espera = this.seguePet ? 0.4 : 2 + Math.random() * 5;
      }
    }
    // a pose: deitada de lado dormindo, sentada (carinho, petisco, esperando a bolinha) ou de barriga pra cima
    const gente = !!this.genteDaNega(3); const deitada = c.deita > 0 && !quieta && !c.busca; c.tombo += ((deitada ? 1 : 0) - c.tombo) * Math.min(1, dt * (deitada ? 9 : 5));
    const sentada = c.colo > 0 || c.come > 0 || c.busca === 'espera'; c.senta += ((sentada ? 1 : 0) - c.senta) * Math.min(1, dt * 8); c.costas += ((c.barriga > 0 ? 1 : 0) - c.costas) * Math.min(1, dt * 6);
    const s = c.senta * (1 - c.costas); const k = c.costas; const t = this.tempo;
    c.raiz.position.copy(c.pos); const f = t * (anda ? (c.corre ? 22 : 13) : 0);
    c.pernas.forEach((q, i) => { const tras = i % 2 === 0; q.rotation.x = anda ? Math.sin(f + (i % 3 ? Math.PI : 0)) * (c.corre ? 1.0 : 0.7) : deitada ? Math.sin(t * 0.7 + i) * 0.08 : k > 0.05 ? Math.sin(t * 11 + i * 1.7) * 0.55 * k + (tras ? 0.4 : -0.4) * k : tras ? -1.15 * s : 0.5 * s; });
    const abana = c.feliz > 0 || c.lambe > 0 || quieta || c.busca ? 24 : gente && !deitada ? 17 : deitada ? 1.6 : 8; c.rabo.rotation.z = Math.sin(t * abana) * (deitada ? 0.12 : c.feliz > 0 || gente || c.lambe > 0 || quieta || c.busca ? 0.85 : 0.4);
    c.miolo.rotation.z = c.tombo * 1.42 * (1 - k) + k * 2.95; c.miolo.rotation.x = -0.5 * s;
    c.miolo.position.y = 0.43 - c.tombo * 0.17 * (1 - k) - s * 0.08 - k * 0.12 + (deitada ? Math.sin(t * 1.6) * 0.006 : 0) + (k > 0.5 ? Math.sin(t * 9) * 0.012 : 0);
    c.raiz.position.y = 0.05 + (c.feliz > 0 && !quieta ? Math.abs(Math.sin(t * 9)) * 0.22 : c.corre ? Math.abs(Math.sin(t * 11)) * 0.08 : 0);
    const lambendo = c.lambe > 0 && !quieta; const come = c.come > 0;
    c.cabeca.rotation.z = deitada ? 0 : k > 0.3 ? 0.5 * k : c.colo > 0 ? Math.sin(t * 2.4) * 0.2 : Math.sin(t * 0.9) * 0.12;
    c.cabeca.rotation.x = lambendo ? -0.2 + Math.sin(t * 15) * 0.22 : come ? Math.sin(t * 16) * 0.14 : c.colo > 0 ? -0.3 + Math.sin(t * 2.4) * 0.06 : 0; c.cabeca.position.z = 0.38 + (lambendo ? Math.max(0, Math.sin(t * 15)) * 0.05 : 0);
    if (c.lingua) { c.lingua.scale.y = lambendo ? 1.5 + Math.sin(t * 15) * 0.4 : k > 0.3 ? 1.7 : quieta ? 1.35 : deitada ? 0.6 : 1; c.lingua.position.z = 0.27 + (lambendo ? 0.03 : 0); }
    if (deitada) { c.zz -= dt; if (c.zz <= 0) { c.zz = 1.4; this.solta(c.pos.clone().setY(0.85), new V3(0.15, 0.55, 0), 2.2, new THREE.Color('#dfe6ff'), 0.09, -0.05); } }
  }



  private passoCenario(dt: number) {
    const t = this.tempo; const c = this.cen; const v = this.vivos; const parado = !!this.op.semMovimento;
    if (!parado) {
      if (this.pos.x > 8 || this.entrada || this.plano) { const at = c.mar.geometry.attributes.position as THREE.BufferAttribute; const a = at.array as Float32Array; const b = c.marBase; for (let i = 0; i < a.length; i += 3) a[i + 1] = Math.sin(b[i] * 0.32 + t * 1.1) * 0.11 + Math.cos(b[i + 2] * 0.27 + b[i] * 0.1 + t * 0.8) * 0.11; at.needsUpdate = true; const nm = c.matMar.normalMap; if (nm) nm.offset.set(t * 0.006, t * 0.011); }
      c.espuma.forEach((m, i) => { m.position.x = 48.4 + i * 2.7 + Math.sin(t * 0.75 + i * 1.8) * 0.8; m.position.z = Math.sin(t * 0.1 + i) * 3; (m.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(t * 0.75 + i * 1.8 + 1.2) * 0.35; });
      c.nuvens.forEach((n, i) => { n.position.x += dt * (0.35 + (i % 3) * 0.15); if (n.position.x > 105) n.position.x = -105; }); c.roda.rotation.z += dt * 0.09; c.roda.children.forEach((k) => { if (k.userData.cabine) k.rotation.z = -c.roda.rotation.z; }); c.balao.position.y = 20 + Math.sin(t * 0.35) * 1.6; c.balao.position.x = 26 + Math.sin(t * 0.09) * 7;
      c.barcos.forEach((b, i) => { b.position.y = 0.12 + Math.sin(t * 1.1 + i * 2) * 0.16; b.rotation.z = Math.sin(t * 0.9 + i) * 0.05; b.position.x += Math.sin(t * 0.07 + i * 2) * dt * 0.4; }); c.gaivotas.forEach((g, i) => { const a = t * 0.28 + i * 1.6; g.position.set(47 + Math.cos(a) * (8 + i * 2), 8 + Math.sin(a * 2) * 1.1 + i * 0.5, 6 + Math.sin(a) * (17 + i * 2)); g.rotation.y = -a; g.children[1].rotation.z = Math.sin(t * 8 + i) * 0.5; g.children[2].rotation.z = -Math.sin(t * 8 + i) * 0.5; });
      c.guindaste.rotation.y = Math.sin(t * 0.14) * 0.6 + 0.15; v.holograma.rotation.y += dt * 0.5; v.torreStand.rotation.y += dt * 0.32; (v.brasa.material as THREE.MeshStandardMaterial).emissiveIntensity = 2 + Math.sin(t * 7) * 0.5;
      if (Math.random() < dt * 3.4 && Math.hypot(this.pos.x - 22.7, this.pos.z - 15) < 24) this.solta(new V3(22.7 + (Math.random() - 0.5) * 0.3, 3.7, 14.8), new V3(0.25 + Math.random() * 0.3, 1.3, 0), 2.1, new THREE.Color('#ffffff').lerp(new THREE.Color(this.luz.nevoa), 0.55), 0.34, -0.25);
      if (Math.floor(t * 5) !== Math.floor((t - dt) * 5)) { for (let i = 0; i < v.leds.count; i++) if (Math.random() < 0.3) v.leds.setColorAt(i, this.corLed.set(Math.random() < 0.12 ? '#ff5c3f' : Math.random() < 0.5 ? '#3dff9e' : '#14533a')); if (v.leds.instanceColor) v.leds.instanceColor.needsUpdate = true; }
      if (v.captado.visible) v.captado.rotation.y += dt * 0.5; if (Math.floor(t / 20) !== Math.floor((t - dt) / 20)) desenharRelogio(v.relogio);
    }
    const si = v.sino; if (si.userData.t > 0) { si.userData.t -= dt; si.rotation.z = Math.sin(si.userData.t * 13) * 0.55 * Math.min(1, si.userData.t); } else si.rotation.z = 0;
    this.andares.forEach((g) => { if (g.userData.cai > 0) { this.sombraSuja = true; const q = Math.min(g.userData.cai, dt * 10); g.userData.cai -= q; g.position.y -= q; if (g.userData.cai <= 0) this.cen.guindaste.position.y = Math.max(16, this.andares.length * 1.2 + 9); } });
    { const id = this.pertoDe; const mk = this.anelPerto.material as THREE.MeshBasicMaterial; const o = id && (id === 'cao:nega' || (id.startsWith('assento:') && id !== `assento:${this.noAssento}`)) && !this.travado ? this.ondeFica(id) : null; if (o) { this.anelPerto.position.set(o.x, 0.12, o.z); this.anelPerto.scale.setScalar(1 + Math.sin(t * 5) * 0.08); } mk.opacity += ((o ? 0.85 : 0) - mk.opacity) * Math.min(1, dt * 10); }
    this.aneis.forEach((m, id) => { const alvo = id === this.objetivo; m.scale.setScalar((alvo ? 1.18 : 1) + Math.sin(t * (alvo ? 5 : 2)) * (alvo ? 0.13 : 0.04)); (m.material as THREE.MeshBasicMaterial).opacity = this.entrada ? 0 : id === this.pertoDe ? 1 : alvo ? 0.95 : 0.55; });
    const mk = this.marca.material as THREE.MeshBasicMaterial; mk.opacity = this.caminho.length ? 0.9 : Math.max(0, mk.opacity - dt * 3); this.marca.scale.setScalar(1 + Math.sin(t * 6) * 0.12);
    const o = this.objetivo ? this.ondeFica(this.objetivo) : null; const l = this.lead; const [ox, oz] = l && l.y < 2 ? [l.x, l.z] : o ? [o.x, o.z] : [0, 0]; const longe = Math.hypot(ox - this.pos.x, oz - this.pos.z);
    this.seta.visible = !!(o || l) && !this.travado && !this.entrada && longe > 3; if (this.seta.visible) { const g = Math.atan2(ox - this.pos.x, oz - this.pos.z); const r = 1.55 + Math.sin(t * 5) * 0.12; this.seta.position.set(this.pos.x + Math.sin(g) * r, 0.24, this.pos.z + Math.cos(g) * r); this.seta.rotation.y = g; }

    // luz das salas: poucas lâmpadas, que andam junto com o jogador
    if (this.festa > 0) { this.festa -= dt; this.sol.color.setHSL((t * 0.6) % 1, 0.8, 0.7); if (Math.random() < dt * 9) this.confete(this.tmp.set(this.pos.x + (Math.random() - 0.5) * 12, 6, this.pos.z + (Math.random() - 0.5) * 8).clone(), 6); if (this.festa <= 0) this.hora(this.horaAtual); }
    if (this.luz.sala > 0 || this.festa > 0) { const perto = SALAS.map((s) => ({ s, d: Math.hypot(s.x - this.pos.x, s.z - this.pos.z) })).sort((a, b) => a.d - b.d).slice(0, this.luzes.length).map((q) => q.s); this.luzes.forEach((q) => { const fica = q.alvo && perto.some((s) => s.id === q.alvo); if (!fica) { q.f = Math.max(0, q.f - dt * 3); if (q.f === 0) { const livre = perto.find((s) => !this.luzes.some((w) => w.alvo === s.id)); if (livre) { q.alvo = livre.id; q.l.position.set(livre.x, 5.2, livre.z + 1.2); q.l.color.set(livre.cor).lerp(new THREE.Color('#fff0d8'), 0.45); } } } else q.f = Math.min(1, q.f + dt * 2.5); q.l.intensity = q.f * this.luz.sala; }); } else this.luzes.forEach((q) => { q.l.intensity = 0; });

    if (this.entrada && !this.plano) { const q = this.luzes[0]; q.alvo = null; q.f = 0; q.l.position.set(this.pos.x - 1.1, 2.3, this.pos.z + 3); q.l.color.set('#fff0de'); q.l.intensity = 7; }

    const mt = new THREE.Matrix4(); const qt = new THREE.Quaternion(); const eixo = this.tmp.set(0.5, 1, 0.3).normalize().clone(); const esc = new V3(); this.particulas = this.particulas.filter((p) => (p.vida -= dt) > 0);
    this.particulas.forEach((p, i) => { p.v.y -= dt * p.peso; p.p.addScaledVector(p.v, dt); const k = p.tam * Math.min(1, (p.vida / p.total) * 1.6); this.malhaPart.setMatrixAt(i, mt.compose(p.p, qt.setFromAxisAngle(eixo, p.gira + t * 6), esc.setScalar(k))); this.malhaPart.setColorAt(i, p.cor); }); this.malhaPart.count = this.particulas.length; this.malhaPart.instanceMatrix.needsUpdate = true; if (this.malhaPart.instanceColor) this.malhaPart.instanceColor.needsUpdate = true;
  }

  /** Parede que ficaria na frente do boneco abaixa, como numa casa de boneca */
  private passoParedes(dt: number) {
    for (const s of SALAS) { const g = this.paredes.get(s.id)!; const fundo = s.z - s.d / 2; const tapa = this.pos.z < fundo + 0.4 && this.pos.z > fundo - 11.5 && Math.abs(this.pos.x - s.x) < s.w / 2 + 7 && !this.cinema && !this.entrada; const alvo = tapa ? (s.aberta ? 0.12 : 0.17) : 1; const k0 = this.alturaParede.get(s.id)!; const k = k0 + (alvo - k0) * Math.min(1, dt * 8); if (Math.abs(k - k0) < 1e-4 && k0 === alvo && g.userData.plano === this.plano) continue; this.sombraSuja = true; g.userData.plano = this.plano; this.alturaParede.set(s.id, Math.abs(k - alvo) < 0.004 ? alvo : k); g.scale.y = k; g.children.forEach((q) => { if (q.userData.some) q.visible = k > 0.62; else if ((q as THREE.Mesh).renderOrder === 2) q.visible = k > 0.62 && !this.plano; }); }
  }

  private camEntrada(p: THREE.Vector3, o: THREE.Vector3) { const em = this.camera.aspect < 0.95; const x = this.pos.x; const z = this.pos.z; if (em) { p.set(x + 0.5, 2.9, z + 8.6); o.set(x, -0.55, z); } else { const k = Math.min(1.25, this.camera.aspect / 1.78); p.set(x - 0.9 * k, 2.35, z + 7.4); o.set(x - 1.75 * k, 1.5, z); } }
  private passoCamera(dt: number) {
    const em = this.camera.aspect < 0.95; const k = this.zoom * (em ? 1.22 : 1); // tela estreita (o placar ocupa o alto): olha um pouco mais pra frente, e o boneco desce na tela
    const frente = this.larg <= 760 ? 2.4 : 0; const p = this.tmp.set(this.pos.x, 9.9 * k, this.pos.z + 13.4 * k - frente); const o = new V3(this.pos.x, 1.2, this.pos.z - 1.6 - frente); let v = this.op.semMovimento ? 60 : 6;
    if (this.entrada) { this.camEntrada(p, o); v = this.op.semMovimento ? 60 : 5; } else if (this.travado && (this.emPainel?.startsWith('cliente:') || this.emPainel?.startsWith('gente:')) && this.ondeFica(this.emPainel)) { const b = this.ondeFica(this.emPainel)!; const mx = (this.pos.x + b.x) / 2; const mz = (this.pos.z + b.z) / 2; if (this.emPainel.startsWith('gente:')) { p.set(mx + 0.4, em ? 4.6 : 3.7, mz + (em ? 8.6 : 7.2)); o.set(mx, em ? 0.55 : 1.45, mz); } else { p.set(mx + 0.6, em ? 4.2 : 3.1, mz + (em ? 8.2 : 6.6)); o.set(mx, em ? -0.15 : 0.72, mz); } } else if (this.travado && this.emPainel) { const q = 0.62; if (em) { p.set(this.pos.x, 9 * q, this.pos.z + 13.2 * q); o.set(this.pos.x, -1.7, this.pos.z); } else { const dx = Math.min(3, 1.62 * this.camera.aspect); p.set(this.pos.x + dx, 8.2 * q + 0.6, this.pos.z + 13.6 * q); o.set(this.pos.x + dx, 1.5, this.pos.z - 1.4); } }
    if (this.voo) { const l = Math.max(1, 1.62 / this.camera.aspect); p.set(-14, 92 * l, 24 + 84 * l); o.set(-14, 0, 24); v = this.op.semMovimento ? 60 : 1.9; }
    if (this.depo) { const t = this.op.semMovimento ? 0 : this.tempo; p.set(this.pos.x + 0.62 + Math.sin(t * 0.7) * 0.03 + Math.sin(t * 1.9) * 0.012, 1.98 + Math.sin(t * 0.9) * 0.018, this.pos.z + (em ? 3.9 : 2.75)); o.set(this.pos.x - (em ? 0 : 0.3), 1.68, this.pos.z); v = this.op.semMovimento ? 60 : 7; }
    if (this.cinema) { if (this.tempo < this.cinema.ate) { p.copy(this.cinema.de); o.copy(this.cinema.olhar); v = 2.6; } else this.cinema = null; }
    if (this.cortarCamera) { this.cortarCamera = false; v = 1e4; }
    const f = 1 - Math.exp(-dt * v); this.camPos.lerp(p, f); this.camOlhar.lerp(o, f); this.camera.position.copy(this.camPos); this.camera.lookAt(this.camOlhar);
    if (this.plano) { const h = this.voo ? 40 : (em ? 15 : 11.5) * this.zoom; const w = (h * this.larg) / this.alt; this.orto.left = -w; this.orto.right = w; this.orto.top = h; this.orto.bottom = -h; this.orto.updateProjectionMatrix(); const passo = (2 * h) / (this.alt / Math.max(2, Math.round(this.alt / 300))); const ax = this.voo ? 6 : this.travado && this.emPainel && !em ? this.pos.x + w * 0.3 : this.pos.x; const az = this.voo ? 18 : this.travado && this.emPainel && em ? this.pos.z + h * 0.55 : this.pos.z; this.camOlhar.set(Math.round(ax / passo) * passo, 0, Math.round(az / passo) * passo); this.orto.position.set(this.camOlhar.x, 40, this.camOlhar.z + 34); this.orto.lookAt(this.camOlhar.x, 0, this.camOlhar.z - 0.8); this.orto.updateMatrixWorld(); }
    const a = this.luz.angulo; const cx = this.cinema ? PREDIO.x : this.pos.x; const cz = this.cinema ? PREDIO.z + 8 : this.pos.z - 4; const g = 50 / 2048; const sx = Math.round(cx / g) * g; const sz = Math.round(cz / g) * g; this.sombraT -= dt;
    if (this.sombraViva() || this.sombraSuja || this.sombraT <= 0 || Math.hypot(sx - this.sombraCentro.x, sz - this.sombraCentro.z) > 4) { this.sombraCentro.set(sx, 0, sz); this.sombraSuja = false; this.sombraT = 2.5; this.sol.target.position.set(sx, 0, sz); this.sol.position.set(sx + a[0], a[1], sz + a[2]); if (this.sol.castShadow) this.render.shadowMap.needsUpdate = true; } this.cen.ceu.position.set(this.camPos.x * 0.6, 0, this.camPos.z * 0.6);
  }

  private naTela(p: THREE.Vector3): [number, number, boolean] { const v = this.tmp.copy(p).project(this.plano ? this.orto : this.camera); return [(v.x * 0.5 + 0.5) * this.larg, (-v.y * 0.5 + 0.5) * this.alt, v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15]; }
  private passoTextos(dt: number) {
    const p = new V3(); const poe = (b: Boneco) => { if (!b.etiqueta) return; p.copy(b.raiz.position); p.y += b.alto; const [x, y, ok] = this.naTela(p); const v = ok && !this.cinema && !this.entrada && !this.voo && !this.depo; b.etiqueta.style.display = v ? '' : 'none'; if (b.balao) b.balao.style.display = v ? '' : 'none'; if (!v) return; const t = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; b.etiqueta.style.transform = t; if (b.balao) b.balao.style.transform = `${t} translateY(-26px)`; };
    this.placasIlha.forEach((q) => { const [x, y, ok] = this.naTela(q.p); const ver = ok && !this.entrada && !this.depo && (this.voo || this.pos.x > 33); q.el.style.display = ver ? '' : 'none'; if (ver) q.el.style.transform = `translate(-50%,-100%) translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`; });
    this.placas2D.forEach((q) => { const [x, y, ok] = (this.plano || this.voo) && !this.entrada && !this.depo ? this.naTela(q.p) : [0, 0, false]; q.el.style.display = ok ? '' : 'none'; if (ok) q.el.style.transform = `translate(-50%,-100%) translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`; });
    this.rua.forEach((v) => { p.copy(v.pos); p.y = 2.32; const [x, y, ok] = this.naTela(p); const d = Math.hypot(v.pos.x - this.pos.x, v.pos.z - this.pos.z); const ver = ok && !this.cinema && !this.entrada && !v.preso && v.saindo === undefined && (d < 2.4 || (d < 9 && v.s.x === FILA[0][0])); v.el.style.display = ver ? '' : 'none'; if (ver) v.el.style.transform = `translate(-50%,0) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; });
    if (this.negaEl) { const c = this.cao; p.copy(c.pos); p.y = c.deita > 0 ? 0.95 : 1.3; const [x, y, ok] = this.naTela(p); const ver = ok && !this.cinema && !this.entrada && !this.depo && !this.voo && c.pos.distanceTo(this.pos) < 9; this.negaEl.style.display = ver ? '' : 'none'; if (ver) { this.negaEl.textContent = c.deita > 0 ? 'Nega 💤' : 'Nega'; this.negaEl.style.transform = 'translate(-50%,-100%) translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; } }
    { p.set(FOGO.x, 3.9, FOGO.z); const [x, y, ok] = this.naTela(p); const ver = ok && !this.entrada && Math.hypot(FOGO.x - this.pos.x, FOGO.z - this.pos.z) < 24; this.fogoEl.style.display = ver ? '' : 'none'; if (ver) this.fogoEl.style.transform = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
    this.passoDica(p);
    this.selosEl.forEach((v) => { const [x, y, ok] = !this.entrada && !this.depo && !this.cinema ? this.naTela(v.p) : [0, 0, false]; v.el.style.display = ok ? '' : 'none'; if (ok) v.el.style.transform = `translate(-50%,-100%) translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`; });
    poe(this.eu); poe(this.janete); this.npcs.forEach((n) => poe(n.b)); if (this.cliente) poe(this.cliente.b);
    this.avisos = this.avisos.filter((a) => { a.t += dt; a.p.y += dt * 0.75; const [x, y] = this.naTela(a.p); a.el.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; a.el.style.opacity = String(Math.min(1, (2.3 - a.t) * 1.6)); if (a.t > 2.3) { a.el.remove(); return false; } return true; });
  }

  destruir() {
    this.morto = true; cancelAnimationFrame(this.raf); this.obs.disconnect(); this.desligar.forEach((f) => f());
    this.cena.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); const mt = m.material as THREE.Material | THREE.Material[] | undefined; (Array.isArray(mt) ? mt : mt ? [mt] : []).forEach((x) => { (x as THREE.MeshBasicMaterial).map?.dispose(); x.dispose(); }); });
    this.cena.environment?.dispose(); this.ob.descartar(); limparGeometrias(); limparSinais(); limparTexturas(); this.composer?.dispose(); this.compPixel?.dispose(); this.compPlano?.dispose(); this.render.dispose(); this.render.domElement.remove(); this.camadaTexto.remove();
  }
}
export { letreiro };

/** Conteúdo do modo demonstração. Pessoas, falas, imóveis e valores são inventados. */
import type { PontoId, SalaId, Visual } from '@/lib/sede/salas';
import type { Perfil } from '@/lib/sede/rua';

export interface Opcao { t: string; certa?: boolean; porque: string }
export interface Contato { nome: string; perfil: string; atende: boolean; visual?: Visual; fala?: string; opcoes?: Opcao[]; imovel?: number; querer?: string; /** mil reais guardados pra entrada */ guardado?: number }

export const CONTATOS: Contato[] = [
  { nome: 'Seu Osvaldo', perfil: 'Pediu informação ontem à noite', atende: false },
  {
    nome: 'Marina', perfil: 'Veio do anúncio. Quer dois quartos perto da praia', atende: true, imovel: 0,
    visual: { pele: '#f0b98f', cabelo: '#6b4226', camisa: '#4fb4ff', corte: 1, extra: 'nenhum' },
    fala: 'Oi! Eu vi o anúncio, sim, mas agora tô sem tempo.', querer: 'Quero dois quartos e ir a pé pra praia.', guardado: 50,
    opcoes: [
      { t: 'Tranquilo. Fica melhor amanhã às 10h ou às 18h?', certa: true, porque: 'Duas opções de horário deixam o sim mais fácil.' },
      { t: 'Posso te mandar tudo pelo WhatsApp?', porque: 'Ela diz que sim, e a conversa morre ali.' },
      { t: 'Então me liga quando tu puder.', porque: 'Agora o próximo passo depende dela.' },
    ],
  },
  { nome: 'Dona Célia', perfil: 'Baixou a tabela na semana passada', atende: false },
  {
    nome: 'Paulo', perfil: 'Quer investir pra alugar por temporada', atende: true, imovel: 1,
    visual: { pele: '#8a5636', cabelo: '#241c24', camisa: '#fff6ea', corte: 3, extra: 'barba' },
    fala: 'Interesse eu tenho. Meu medo é a obra atrasar.', querer: 'É pra investir. Quero algo pequeno, que alugue o ano todo.', guardado: 40,
    opcoes: [
      { t: 'Essa construtora nunca atrasa, pode ficar tranquilo.', porque: 'Promessa que tu não controla vira problema depois.' },
      { t: 'Vem ver a obra comigo no sábado? Te mostro o andamento e os documentos.', certa: true, porque: 'Tu trocou o medo por algo que ele pode ver.' },
      { t: 'Então melhor tu comprar um pronto.', porque: 'Tu desistiu antes do cliente.' },
    ],
  },
  {
    nome: 'Bia', perfil: 'Casada, um filho, mora de aluguel', atende: true, imovel: 2,
    visual: { pele: '#ffdcc0', cabelo: '#d59a45', camisa: '#25d0b8', corte: 2, extra: 'nenhum' },
    fala: 'A gente gostou, mas achou caro.', querer: 'A gente precisa de três quartos, por causa do pequeno.', guardado: 60,
    opcoes: [
      { t: 'Consigo baixar pra vocês.', porque: 'Baixar o preço antes de entender só confirma que estava caro.' },
      { t: 'Caro comparado com o quê? Vem aqui que a gente faz a conta junto.', certa: true, porque: 'Tu descobriu a comparação e já marcou a visita.' },
      { t: 'É o preço de mercado.', porque: 'Encerra o assunto sem resolver a dúvida.' },
    ],
  },
];

export const IMOVEIS = [
  { nome: 'Vila das Conchas', texto: 'Dois quartos, a 300 metros da praia', valor: 420 },
  { nome: 'Studio Farol', texto: 'Um ambiente, com portaria e lavanderia', valor: 310 },
  { nome: 'Jardim da Barra', texto: 'Três quartos, com parquinho', valor: 540 },
];
export const IMOVEL_CAPTADO = { nome: 'Casa do seu Nélio', texto: 'Pronta pra morar. Foi tu que captou', valor: 380 };

export const ATRASOS: { id: string; nome: string; nota: string; dias: number; opcoes: Opcao[] }[] = [
  { id: 'd0', nome: 'Dona Célia', nota: 'Pediu pra falar depois do dia 5', dias: 6, opcoes: [
    { t: 'Ligar agora mesmo assim', porque: 'Ela pediu pra esperar. Assim tu começa errado.' },
    { t: 'Deixar marcado pro dia 6, de manhã', certa: true, porque: 'Ela deu a data. Tu cumpre.' },
    { t: 'Lembrar disso depois', porque: 'Sem data marcada, atrasa de novo.' } ] },
  { id: 'd1', nome: 'Seu Osvaldo', nota: 'Não atendeu duas vezes, sempre de manhã', dias: 4, opcoes: [
    { t: 'Tentar às 18h30 e mandar um áudio curto', certa: true, porque: 'Tu mudou o horário e o canal.' },
    { t: 'Tentar amanhã às 9h', porque: 'Mesmo horário, mesma resposta.' },
    { t: 'Descartar', porque: 'Duas tentativas é cedo pra desistir.' } ] },
  { id: 'd2', nome: 'Kelly', nota: 'Contou que já comprou com outra imobiliária', dias: 11, opcoes: [
    { t: 'Continuar chamando toda semana', porque: 'Ela já decidiu. Teu tempo vale mais.' },
    { t: 'Deixar parado na lista', porque: 'Vai ficar em vermelho pra sempre.' },
    { t: 'Encerrar e anotar o motivo', certa: true, porque: 'Sai da tua fila, e a casa aprende com o motivo.' } ] },
];

/** Quem está na rua quando o jogo começa. O lead novo e o cliente que assina entram depois. */
export interface NaRua { id: string; perfil: Perfil; nome: string; nota: string; x: number; z: number; vip?: boolean; visual?: Visual; fala?: string; opcoes: Opcao[] }
const V = (pele: string, cabelo: string, camisa: string, calca: string, corte: number, extra: Visual['extra'] = 'nenhum'): Visual => ({ pele, cabelo, camisa, calca, corte, extra });
export const NA_RUA: NaRua[] = [
  { id: 'd0', perfil: 'atrasado', nome: 'Dona Célia', nota: ATRASOS[0].nota, x: 5.6, z: 9.6, visual: V('#f0b98f', '#c9c2ba', '#9a9186', '#5c5650', 2), fala: 'Vocês ficaram de me ligar depois do dia 5.', opcoes: ATRASOS[0].opcoes },
  { id: 'd1', perfil: 'atrasado', nome: 'Seu Osvaldo', nota: ATRASOS[1].nota, x: -20.4, z: 9.4, visual: V('#ffdcc0', '#e4ddd2', '#8d8579', '#4f4a45', 5, 'oculos'), fala: 'De manhã eu tô no serviço, não dá pra atender.', opcoes: ATRASOS[1].opcoes },
  { id: 'd2', perfil: 'atrasado', nome: 'Kelly', nota: ATRASOS[2].nota, x: 23.4, z: 9.2, visual: V('#8a5636', '#2a2126', '#a59a8c', '#5c5650', 1), fala: 'Já comprei, mas gostei do atendimento.', opcoes: ATRASOS[2].opcoes },
  { id: 'r1', perfil: 'retorno', nome: 'Tati', nota: 'Pediu retorno hoje, depois do almoço', x: -9.2, z: 1.4, visual: V('#c98a5e', '#54382a', '#6d97bd', '#3b3f52', 1), fala: 'Pode me ligar às 14h? Aí eu tô no intervalo.', opcoes: [
    { t: 'Ligar às 14h em ponto', certa: true, porque: 'Tu cumpriu o combinado. Isso já vende.' }, { t: 'Mandar "oi, sumida"', porque: 'Quem sumiu não foi ela.' }, { t: 'Deixar pra amanhã', porque: 'Amanhã ela já combinou com outro.' } ] },
  { id: 'v1', perfil: 'visita', nome: 'Gustavo', nota: 'Visita marcada pra hoje às 16h', x: 20.9, z: 1.2, visual: V('#ffdcc0', '#8a5b34', '#e08b52', '#6b7a8c', 0, 'bone'), fala: 'Tô saindo de casa daqui a pouco.', opcoes: [
    { t: 'Esperar ele aparecer', porque: 'Se ele se perder no caminho, tu descobre tarde.' }, { t: 'Confirmar agora e mandar a localização', certa: true, porque: 'Uma mensagem, e ele chega certo.' }, { t: 'Perguntar se ele ainda quer', porque: 'Tu deu a ideia de desistir.' } ] },
  { id: 'p1', perfil: 'proposta', nome: 'Igor', nota: 'Proposta aberta há 5 dias', x: 10.6, z: -7, visual: V('#f0b98f', '#2a2126', '#333c55', '#262c40', 0), fala: 'Tô pensando ainda. Minha mulher ficou com uma dúvida.', opcoes: [
    { t: 'Mandar a proposta de novo', porque: 'Ele já tem. Falta resolver a dúvida.' }, { t: 'Baixar o preço', porque: 'Tu nem sabe se o problema é preço.' }, { t: 'Ligar com os dois juntos e combinar o dia da decisão', certa: true, porque: 'Tu tirou a dúvida de quem decide.' } ] },
  { id: 'c1', perfil: 'dono', nome: 'Dona Zilda', nota: 'Placa de "vende" feita à mão', x: 38.8, z: 3.4, visual: V('#c98a5e', '#b9b0a6', '#6f9a72', '#8a7355', 1, 'palha'), fala: 'Tô vendendo sozinha faz meses.', opcoes: [
    { t: 'Fotografar a casa e já anunciar', porque: 'Sem autorização da dona, dá problema.' }, { t: 'Mostrar por quanto saíram as casas da rua', certa: true, porque: 'Tu ajudou antes de pedir a casa.' }, { t: 'Dizer que sozinha ela não vende', porque: 'Ela sabe. Precisa de solução, não de bronca.' } ] },
  { id: 't1', perfil: 'duvida', nome: 'Dr. Alves', nota: 'Tem sempre um "mas"', x: -26.4, z: -7, visual: V('#ffdcc0', '#b9b0a6', '#7d6a94', '#40394f', 5, 'oculos'), fala: 'Vou esperar o preço baixar.', opcoes: [
    { t: 'E se não baixar? Vamos ver quanto tu paga de aluguel até lá?', certa: true, porque: 'A espera também custa. Agora ele vê a conta.' }, { t: 'O preço só sobe, compra agora', porque: 'Pressão sem conta parece golpe.' }, { t: 'Tá certo, espera então', porque: 'Tu concordou em perder a venda.' } ] },
];
export const LEADS_NOVOS: Omit<NaRua, 'x' | 'z'>[] = [
  { id: 'n1', perfil: 'novo', nome: 'Marcos', nota: 'Veio do anúncio agora há pouco', visual: V('#c98a5e', '#2a2126', '#e9b949', '#39415a', 0), fala: 'Vi o anúncio. Quanto custa?', opcoes: [
    { t: 'Mandar a tabela inteira', porque: 'Ele abre, se assusta e some.' }, { t: 'Falar o valor e perguntar: é pra morar ou pra investir?', certa: true, porque: 'Tu respondeu e já puxou a conversa.' }, { t: 'Responder mais tarde, com calma', porque: 'Ele já chamou mais duas imobiliárias.' } ] },
  { id: 'n2', perfil: 'novo', nome: 'Renata', nota: 'Pediu contato pelo site', vip: true, visual: V('#ffdcc0', '#8a5b34', '#e9b949', '#39415a', 1), fala: 'Quero mudar até março.', opcoes: [
    { t: 'Perguntar o que não pode faltar no imóvel', certa: true, porque: 'Tu descobriu o que decide a compra.' }, { t: 'Mandar dez opções', porque: 'Dez opções viram nenhuma.' }, { t: 'Avisar que março é cedo', porque: 'Ela te deu um prazo. Usa a favor.' } ] },
];

export const TREINO: { diz: string; opcoes: Opcao[] }[] = [
  { diz: 'Tá caro.', opcoes: [
    { t: 'Dar desconto na hora', porque: 'O cliente aprende que o primeiro preço não vale.' },
    { t: 'Perguntar: caro comparado com o quê?', certa: true, porque: 'A resposta mostra qual é a dúvida de verdade.' },
    { t: 'Mandar outra opção mais barata', porque: 'Tu troca o produto sem saber se o problema era o preço.' } ] },
  { diz: 'Vou falar com a minha esposa.', opcoes: [
    { t: 'Combinado, me avisa.', porque: 'Tu saiu da conversa mais importante.' },
    { t: 'Boa. Que dia vocês dois conseguem vir ver juntos?', certa: true, porque: 'Quem decide junto precisa ver junto.' },
    { t: 'Mas a decisão é tua, né?', porque: 'Tu criou uma briga que não é tua.' } ] },
  { diz: 'Me manda por WhatsApp.', opcoes: [
    { t: 'Mando agora. E pra ver ao vivo, quinta às 18h ou sábado às 10h?', certa: true, porque: 'Tu atendeu o pedido e já puxou o próximo passo.' },
    { t: 'Mandar o PDF e esperar', porque: 'PDF sozinho não marca visita.' },
    { t: 'Dizer que por WhatsApp não manda', porque: 'O cliente pediu ajuda e levou uma regra.' } ] },
];

export const SEMANA: { dia: string; o: string; onde: 'Na sala' | 'Online' | 'Na rua'; sala?: SalaId }[] = [
  { dia: 'Seg', o: 'Abertura da semana, 9h', onde: 'Na sala', sala: 'recepcao' },
  { dia: 'Ter', o: 'Mutirão de ligação, 10h', onde: 'Online', sala: 'ligacao' },
  { dia: 'Qua', o: 'Treino curto, 14h', onde: 'Na sala', sala: 'treino' },
  { dia: 'Qui', o: 'Mutirão de ligação, 10h', onde: 'Online', sala: 'ligacao' },
  { dia: 'Sex', o: 'Destaque da semana e churrasco, 16h', onde: 'Na sala', sala: 'churrasco' },
  { dia: 'Sáb', o: 'Visitas com cliente', onde: 'Na rua', sala: 'vitrine' },
];

export const DONOS: { x: number; y: number; nome: string; pista: string; nao?: string }[] = [
  { x: 24, y: 64, nome: 'Casa com placa desbotada', pista: 'A placa de "vende" tá lá faz tempo' },
  { x: 55, y: 30, nome: 'Prédio em obra', pista: 'Tem tapume e guindaste', nao: 'Esse já tem imobiliária. Procura quem tá vendendo sozinho.' },
  { x: 47, y: 78, nome: 'Terreno com mato alto', pista: 'Ninguém aparece pra limpar', nao: 'O dono não atende. Anota pra voltar outro dia.' },
];
export const DONO_FALA: { diz: string; opcoes: Opcao[] } = { diz: 'Já tentei vender essa casa. Ninguém aparece.', opcoes: [
  { t: 'Eu vendo em um mês, garantido.', porque: 'Tu prometeu o que não depende só de ti.' },
  { t: 'Posso refazer as fotos e te mostrar por quanto saíram as casas vizinhas?', certa: true, porque: 'Tu mostrou trabalho antes de pedir a casa.' },
  { t: 'Baixa o preço que vende.', porque: 'Ele nem te conhece, e tu já quer que ele perca dinheiro.' } ] };

export const ALUGUEIS: { t: string; nota: string; faz: string; fez: string }[] = [
  { t: 'Aluguel da casa 12', nota: 'Vence hoje', faz: 'Mandar lembrete', fez: 'Lembrete enviado' },
  { t: 'Chave do studio 3', nota: 'Tem visita às 15h', faz: 'Separar a chave', fez: 'Chave separada' },
  { t: 'Contrato da Rua das Palmeiras', nota: 'Termina em 30 dias', faz: 'Chamar pra renovar', fez: 'Conversa marcada' },
];

export const PREDIO_UNIDADES = (() => { const s: Record<string, 'livre' | 'reservado' | 'vendido'> = {}; for (let a = 6; a >= 1; a--) for (let f = 1; f <= 5; f++) s[`${a}0${f}`] = (a * 7 + f * 3) % 5 === 0 ? 'vendido' : (a + f * 2) % 7 === 0 ? 'reservado' : 'livre'; return s; })();
export const precoUnidade = (u: string) => 348 + Number(u[0]) * 9 + (Number(u[2]) % 2) * 14;

export const OBJETOS: { id: string; nome: string; como: string; sala: SalaId }[] = [
  { id: 'planta', nome: 'Planta', como: 'Termina o treino', sala: 'treino' },
  { id: 'ampulheta', nome: 'Ampulheta', como: 'Zera os atrasos', sala: 'crm' },
  { id: 'foguete', nome: 'Foguete', como: 'Marca uma visita', sala: 'ligacao' },
  { id: 'predinho', nome: 'Predinho dourado', como: 'Assina uma venda', sala: 'war' },
  { id: 'binoculo', nome: 'Binóculo', como: 'Capta um imóvel', sala: 'captacao' },
  { id: 'chave', nome: 'Chave', como: 'Fecha o dia da locação', sala: 'locacao' },
  { id: 'caneca', nome: 'Caneca', como: 'Brinda com a turma', sala: 'churrasco' },
  { id: 'robo', nome: 'Robô', como: 'Mexe na sala das máquinas', sala: 'maquinas' },
];

export const COLEGAS_DEMO = [
  { id: 'a', nome: 'Ana', nivel: 6, estilo: 'competir' as const, sala: 'ligacao' as SalaId, visual: { pele: '#c98a5e', cabelo: '#241c24', camisa: '#3aa99c', corte: 1, extra: 'nenhum' as const } },
  { id: 'b', nome: 'Bruno', nivel: 4, estilo: 'aparecer' as const, sala: 'ligacao' as SalaId, visual: { pele: '#ffdcc0', cabelo: '#d59a45', camisa: '#e0a03c', corte: 0, extra: 'bone' as const } },
  { id: 'c', nome: 'Caio', nivel: 3, estilo: 'acertar' as const, sala: 'treino' as SalaId, visual: { pele: '#8a5636', cabelo: '#241c24', camisa: '#8f7cc4', corte: 4, extra: 'oculos' as const } },
  { id: 'd', nome: 'Duda', nivel: 5, estilo: 'ajudar' as const, sala: 'vitrine' as SalaId, visual: { pele: '#f0b98f', cabelo: '#6b4226', camisa: '#f4ecdf', corte: 2, extra: 'nenhum' as const } },
  { id: 'e', nome: 'Edu', nivel: 2, estilo: 'competir' as const, sala: 'academia' as SalaId, recado: 'Perna hoje', visual: { pele: '#5e3823', cabelo: '#241c24', camisa: '#c9d86a', corte: 3, extra: 'nenhum' as const } },
  { id: 'g', nome: 'Gabi', nivel: 4, estilo: 'acertar' as const, sala: 'coworking' as SalaId, visual: { pele: '#ffdcc0', cabelo: '#8a5b34', camisa: '#5c8fc4', corte: 1, extra: 'oculos' as const } },
  { id: 'h', nome: 'Hugo', nivel: 3, estilo: 'ajudar' as const, sala: 'cozinha' as SalaId, recado: 'Fazendo um strogonoff', visual: { pele: '#f0b98f', cabelo: '#241c24', camisa: '#c9674f', corte: 0, extra: 'barba' as const } },
  { id: 'l', nome: 'Lia', nivel: 7, estilo: 'competir' as const, sala: 'quiosque' as SalaId, fora: true, folga: true, recado: 'Vendeu ontem e folgou', visual: { pele: '#c98a5e', cabelo: '#6b4226', camisa: '#e4d3b0', corte: 1, extra: 'nenhum' as const } },
  { id: 'm', nome: 'Téo', nivel: 2, estilo: 'acertar' as const, sala: 'quiosque' as SalaId, fora: true, recado: 'No dentista', visual: { pele: '#f0b98f', cabelo: '#241c24', camisa: '#7f93ad', corte: 0, extra: 'nenhum' as const } },
  { id: 'j', nome: 'Jô', nivel: 5, estilo: 'aparecer' as const, sala: 'reuniao' as SalaId, visual: { pele: '#8a5636', cabelo: '#241c24', camisa: '#d98aa8', corte: 4, extra: 'nenhum' as const } },
];
export const PAPOS: Record<string, string[]> = {
  a: ['Hoje eu tô imparável!', 'Já marquei duas. E tu?', 'Bora ligar junto?'], b: ['Esse cliente vai sair, tu vai ver.', 'Me chama se precisar de ajuda na visita.'], c: ['Treinei a do "tá caro". Funciona mesmo.', 'Qual objeção tu mais escuta?'], d: ['Chegou cliente? Traz pra cá!', 'A vista desse aqui é linda.'],
  e: ['Tô treinando, já te respondo!', 'Bora puxar um ferro depois?'], g: ['Tô no foco, me manda no chat.', 'Fechando uma tabela aqui.'], h: ['Senta aí, tá quase pronto!', 'Quem trouxe a batata palha?'], j: ['A gente tá decidindo o plantão. Entra aí!'],
};
/** Conversa que já estava rolando quando tu chegou, e o que respondem quando tu fala */
export const CHAT_INICIAL = [
  { de: 'd', nome: 'Duda', texto: 'Chegou cliente na Vitrine agora, quem pode me ajudar com a papelada?', canal: 'geral' }, { de: 'a', nome: 'Ana', texto: 'Eu! Termino essa ligação e vou aí', canal: 'geral' }, { de: 'b', nome: 'Bruno', texto: 'Faltam poucas lenhas pra costela sair, hein', canal: 'geral' },
  { de: 'h', nome: 'Hugo', texto: 'Tem strogonoff pra quem chegar', canal: 'sala:cozinha' }, { de: 'a', nome: 'Ana', texto: 'Terceira ligação seguida que atende, tô com sorte', canal: 'sala:ligacao' }, { de: 'j', nome: 'Jô', texto: 'Pauta de hoje: plantão de sábado', canal: 'sala:reuniao' },
];
export const RESPOSTAS: { se: RegExp; quem: string; diz: string }[] = [
  { se: /ajud|socorro|d[uú]vida/i, quem: 'a', diz: 'Eu ajudo! Me conta o que é.' }, { se: /vend|assin|fech/i, quem: 'b', diz: 'É isso aí! Mais um andar no prédio!' }, { se: /marquei|visita/i, quem: 'd', diz: 'Boa! Mais uma lenha na costela.' }, { se: /almo[cç]o|rango|fome|comida|cozinha/i, quem: 'h', diz: 'Vem pra cozinha, tá saindo!' }, { se: /parab/i, quem: 'j', diz: 'Merecido demais!' }, { se: /bora|vamo/i, quem: 'b', diz: 'Bora! Tô indo.' }, { se: /oi|bom dia|boa tarde|boa noite|e a[ií]/i, quem: 'g', diz: 'Oi! Chegou na hora boa.' },
];

/** O passeio: nove paradas pra entender a cidade inteira. Serve de demonstração e de primeiro dia de quem entra no time. */
export interface Parada { titulo: string; texto: string; alvo?: PontoId | { x: number; z: number }; aerea?: boolean; ms?: number }
export const PASSEIO: Parada[] = [
  { titulo: 'A cidade inteira', texto: 'Cada lugar é uma aba do CRM ou um canto da turma. O boneco de cada um fica onde a pessoa tá agora.', aerea: true, ms: 9000 },
  { titulo: 'Recepção', texto: 'A Janete é a gerente. Ela olha o teu CRM e diz qual é o próximo passo.', alvo: 'janete' },
  { titulo: 'Sala de ligação', texto: 'Quem tá aqui tá com cliente na linha. Cada contato vale 1 ponto, e 10 no dia dão bônus de moeda.', alvo: 'ligacao' },
  { titulo: 'Na rua', texto: 'Cliente esperando aparece na rua. Relógio vermelho é retorno atrasado: chega perto e atende.', alvo: { x: 4, z: 10.4 } },
  { titulo: 'Academia', texto: 'Foi treinar? O boneco treina. Não dá ponto, e a turma sabe que tu responde depois.', alvo: 'academia' },
  { titulo: 'Coworking', texto: 'Trabalhando no computador. Liga o tempo de foco e quem te chamar vê que é pra esperar.', alvo: 'coworking' },
  { titulo: 'Cozinha', texto: 'Hora do rango e da resenha. Não rende nada, e é assim mesmo.', alvo: 'cozinha' },
  { titulo: 'Reunião 1', texto: 'Entrou na sala, entrou no áudio com quem tá nela.', alvo: 'reuniao' },
  { titulo: 'Praia', texto: 'Cada visita marcada põe lenha na costela. No mar, a ponte de cada prédio cresce a cada venda. Na rede, descansa quem tá fora.', alvo: { x: 40.2, z: 17.2 }, ms: 9500 },
];

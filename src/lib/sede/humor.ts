/**
 * O HUMOR — comédia de escritório em primeira pessoa: aconteceu algo, a câmera fecha
 * no boneco e ele solta uma frase seca. Texto nosso, situação nossa.
 *
 * AS REGRAS (valem pra qualquer frase nova):
 *  - a piada é sobre a situação, nunca sobre uma pessoa, um cliente ou o número de alguém;
 *  - curta, seca, sem ponto de exclamação; quem fala não sabe que é engraçado;
 *  - aparece pouco (INTERVALO) e dá pra desligar no celular, em Ajustes.
 */
export type Gatilho = 'perdeu' | 'ganhou' | 'vendeu' | 'marcou' | 'mao' | 'dez' | 'limpo' | 'academia' | 'cozinha' | 'coworking' | 'reuniao' | 'churrasco' | 'praia' | 'parado';
export const FRASES: Record<Gatilho, string[]> = {
  perdeu: ['Eu tinha um método.', 'Não perdi. Investi em aprendizado.', 'Agora eu sei que não funciona. Isso também é resultado.'],
  ganhou: ['Eu nunca duvidei. Quem viu as outras vezes não precisa comentar.', 'Vou guardar com responsabilidade. Quanto custa a cartola mesmo?'],
  vendeu: ['Ele disse: vou pensar. Eu pensei junto.', 'Não chorei. É o ar-condicionado daqui, que resseca o olho.', 'Três meses de conversa. Assinou em quatro segundos.'],
  marcou: ['Dez ou dezoito horas? Repara que eu não perguntei se vinha.', 'Marquei pra sábado. Minha família já sabe. Minha família sempre sabe.'],
  mao: ['Eu fui de aperto, ele foi de soquinho. Ninguém saiu bem dessa.', 'Foi um cumprimento. Tecnicamente.'],
  dez: ['Dez ligações. Uma era engano. A gente conversou bastante.', 'Dez contatos. Minha mãe não conta, mas atendeu.'],
  limpo: ['Zero atrasado. Tirei print. Vai pra moldura.', 'Não tem mais nada em vermelho. Eu não sei o que fazer com as mãos.'],
  academia: ['Eu avisei que tava na academia. Ninguém perguntou fazendo o quê.', 'Hoje foi perna. Amanhã eu atendo sentado.'],
  cozinha: ['Vim buscar uma água. Faz quarenta minutos.', 'Aqui ninguém fala de trabalho. A gente fala do micro-ondas.'],
  coworking: ['O fone não tá tocando nada. É uma placa de agora não.', 'Tô com doze abas abertas. Uma é trabalho. É a do meio.'],
  reuniao: ['Essa reunião podia ser uma mensagem. A mensagem podia ser um ok.', 'A gente marcou uma reunião pra decidir o horário da reunião.'],
  churrasco: ['Perguntei quem cuidava da carne. Quatro responderam. Aí começou o problema.', 'Falaram que era só uma passadinha. Já escureceu.'],
  praia: ['Ligação na orla sai mais calma. E com vento. Bastante vento.', 'Tô trabalhando. O mar é que tá passando.'],
  parado: ['Não tô parado. Tô deixando o mercado vir até mim.', 'A porta da Janete tá sempre aberta. Ela não tem porta.'],
};
/** No mínimo isto entre um depoimento e outro (em segundos) */
export const INTERVALO = { real: 420, demo: 50 };
const ja = new Map<Gatilho, number>();
/** Uma frase do gatilho, sem repetir até rodar todas */
export function frase(g: Gatilho): string { const l = FRASES[g]; const n = ja.has(g) ? ja.get(g)! + 1 : Math.floor(Math.random() * l.length); ja.set(g, n); return l[n % l.length]; }

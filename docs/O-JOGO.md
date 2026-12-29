# O Jogo e a Sede: como funciona e onde mexer

Leia antes de alterar qualquer coisa de pontos, ranking ou distribuição de lead.
Este repositório é público: não coloque aqui comissão, nomes de corretores ou dados de clientes.

## A ideia

O jogo existe para puxar **visita e reunião marcada**, que é de onde sai a venda.
Cada corretor tem seu placar e a casa inteira joga contra a mesma meta. Não há times.
O ponto vale igual em casa ou no escritório, porque a operação é híbrida.

- **Temporada:** o mesmo trimestre do Financeiro (`configFinanceiro.periodoInicio`). A primeira valendo começa em 06/01/2027.
- **Missão da semana:** 1ª zerar atraso, 2ª marcar, 3ª levar o cliente, 4ª fechar. O destaque sai na sexta, às 16h.
- **Meta da casa:** marcações na semana e vendas por corretor na temporada, em `src/lib/jogo.ts`.
- **Pote:** cada venda assinada soma no pote. O valor fica no banco (`sedeConfig.potePorVenda`), não no código.
- **Lead novo:** vai para quem está com o CRM em dia. Atraso pausa o lead, não gera punição.

## Pontos

| Jogada | Pontos | Trava contra ponto falso |
| --- | --- | --- |
| Contato registrado | 1 | Um por cliente no dia, até 20 por dia |
| Lead aceito em até 5 min | 2 | Só o que chegou entre 8h e 20h |
| Dia fechado sem atraso | 5 | Dia útil encerrado, com pelo menos um contato |
| Visita ou reunião marcada | 20 | Remarcação não conta |
| Visita ou reunião feita | 30 | Resultado confirmado no pop-up; o colega convidado também ganha |
| Proposta na mesa | 15 | Uma por cliente na semana |
| Venda assinada | 100 | Só depois de confirmada no Financeiro |

## Onde está

- `src/lib/jogo.ts`: regras, pesos e metas. Sem Firebase. **Mudar ponto é aqui.**
- `src/lib/jogoDados.ts`: lê o CRM e grava `jogoSemanas/{imobiliariaId}_{inicio}` (só contagens, no máximo 1 vez por hora).
- `src/app/dashboard/jogo/page.tsx`: a tela do corretor.
- `src/lib/__tests__/jogo.test.mjs`: rode `node src/lib/__tests__/jogo.test.mjs` depois de mexer nas regras.
- Quem fica fora do ranking: a mesma lista de Admin > Meets & Visitas.

## A Sede

A cidade em 3D onde cada aba do CRM é um lugar. Página `/dashboard/sede`, motor em `src/lib/sede/`, telas em `src/components/sede/`.

- **Moeda não é ponto.** Ponto sai só do CRM (`jogo.ts`). Moeda fica em `sede/bolso.ts` e compra roupa, skin, enfeite e lead extra (que só abre com 10 contatos no dia).
- **Moeda só sai de ação no CRM.** Andar, passear, ficar num lugar ou online não paga nada. A tabela `MOEDAS` (em `bolso.ts`) é a mesma que aparece no jogo, tocando nas moedas:

| Ação no CRM | Moedas | Trava |
| --- | --- | --- |
| Contato registrado | 2 cada | até 30 por dia, um por cliente |
| Bater 10, 20 e 30 contatos no dia | 15, 35, 60 | uma vez cada faixa |
| Visita ou reunião marcada | 50 | remarcação não conta |
| Cliente da fila resolvido no CRM | 6 a 50 (VIP, o triplo) | até 12 por dia |
| Lead novo pego no atendimento | 5 | até 6 por dia |
| Missão do dia (as três são de contato: 5, 10 e a do teu jeito) | 25 a 50 | uma vez cada |
| As três missões | 40 | uma vez por dia |
| Sorte da Nega | 5 | depois de 3 contatos, até 2 por dia |

  Cada moeda entra com a fonte (`ganhar`): o extrato do dia e o total ficam no bolso (`ganhos`, `total`).
- **O rodízio normal de leads não depende de moeda.** Depende de energia: contato enche, lead gasta.
- **Lugar de descanso não rende nada.** Ficar online também não. Não existe histórico de presença.
- **Quem está fora aparece na rede da praia,** com o recado que deixou. Sem hora e sem "visto por último".
- **O jeito de cada um** (`sedeEstilo`) fica no banco, nunca no código.
- **Humor** em `sede/humor.ts`: sobre a situação, nunca sobre pessoa, cliente ou número.
- **Mudar sala, cor ou rota** é só em `sede/salas.ts`. **Mudar o tom das cores** é só no começo de `sede/obra.ts`.
- **Cidade e prédios** vêm de `sedeConfig/{imobiliariaId}`. O jogo é o mesmo em qualquer cidade do Brasil.
- **O modo normal é o padrão.** O CRM abre como sempre. No Início tem o cartão da Sede, e cada um pode marcar "abrir direto na Sede" (no cartão ou nos Ajustes do celular do jogo). Fica em `usuarios/{uid}.sedeAbrirDireto` e vale uma vez por sessão: depois, Início é Início. Código em `sede/padrao.ts` e `components/sede/CartaoDaSede.tsx`.
- **O mapa leva na hora.** Tocou num lugar, a tela escurece, a pessoa troca de lugar e a aba já abre (`pulo` em `sede/mundo.ts`). Andar continua valendo pra quem quiser passear.
- **A Nega** é a mascote: preta, olho caramelo, gordinha. Lambe quem está perto, abana o rabo, dá uma corridinha e se joga pra dormir. Quando lambe o boneco da pessoa, a câmera fecha e cai a sorte: `SORTE_NEGA` em `sede/bolso.ts` (5 moedas, até 2 por dia, só depois de 3 contatos no dia; número de teste).
- **A loja tem dois lados:** Visual (roupas e skins, chapéu, patinete, rastro, petisco da Nega) e Leads (o diamante é o lead extra, com a mesma regra de sempre). As roupas e skins (`ROUPAS` em `sede/salas.ts`: polo, florida, moletom, vestido, social, terno, camisa da Nox, camisa do time, regata, jaqueta, capa de herói e smoking) são desenhadas no próprio boneco, sem desenho a mais.
- **Lugares: só o que existe no sistema.** Cada sala abre uma aba do CRM (Ligação Ativa, Central do CRM, Agenda, Vitrine e materiais, Captações...). Fora do sistema ficam só a churrasqueira (o ponto de encontro: áudio, cerveja na mão, cigarro no canto de fora, espreguiçadeira), a loja do quiosque e a praia. Não tem academia, cozinha, coworking, sala de reunião nem roleta.
- **Avisos em cima das salas** (`selos` em `sede/mundo.ts`): vermelho na Central do CRM com os atrasados e na War Room com negociação parada; visita de hoje na Agenda e contatos do dia na Ligação.
- **GPS no canto:** redondo, a pessoa no meio, com os clientes da fila e o alvo de agora. Aparece em qualquer tela.
- **Leve em qualquer notebook:** a cidade parada vira poucas malhas (`obra.ts`), cada boneco é um desenho só (`pelar` em `boneco.ts`), e a sombra da cidade é refeita só quando precisa, com uma sombrinha embaixo de cada boneco.
- **O terreno da Nox** (`sede/terreno.ts`, medidas em `salas.ts`): 32 m de frente por 54 de fundo, imobiliária na frente, gramadão com a casinha da Nega, muro cinza com portão automático, três casas e a kitnet no fundo. O que fica na frente da câmera abaixa quando a pessoa passa atrás.
- **Os prédios da casa** na demonstração aparecem só com o nome (Ayra, Feel Beach and Park, Lavitta e Breeze). Número de venda e o ponto no mapa ficam no banco, pelos Ajustes da Sede.
- **Fila do atendimento** (`BALCAO` e `FILA` em `sede/salas.ts`): os clientes que precisam de algo hoje esperam enfileirados no balcão ao lado da recepção, do mais urgente pro menos. Ninguém caça cliente pela praça: o botão "Atender" leva pro balcão e abre o primeiro. "Depois" manda o cliente pro fim da fila. O lead novo do rodízio cai do lado do balcão.
- **Os clientes da fila são os leads** que precisam de algo hoje. Atender: o cliente chega no balcão, acena, e a ficha dele abre numa janela por cima da cidade, a mesma do CRM (o "Falei / Não atendeu / Remarcar", as anotações e a qualificação). O jogo não inventa tela de CRM. Terminou o atendimento na ficha, a janela fecha, os dois se cumprimentam por cima do balcão, a moeda cai e o cliente vai embora acenando. Fechou sem terminar, o jogo avisa o que falta. O chip da fila conta quem espera e leva ao mais urgente.
- **A ponte da janela** (`sede/ponte.ts`): a aba do CRM aberta dentro da Sede avisa o jogo do que a pessoa fez, só com o id e o tipo: contato (Falei, Não atendeu, WhatsApp, a tentativa da Ligação Ativa), visita ou meet marcada, e o fim do atendimento. Fora da Sede não faz nada. No CRM de verdade, a moeda continua saindo do que foi gravado no banco; a ponte só fecha a janela na hora certa.
- **A demonstração é o CRM do Espelho:** os clientes da fila são os leads de demonstração do próprio CRM, e cada sala abre a tela de verdade do Espelho (onde nada é salvo). Contato, visita marcada e atendimento chegam pela ponte e pagam moeda igual. Na janela do atendimento, um "Concluir" faz de conta que terminou (o Espelho não salva).
- **Interação de verdade na cidade** (`Acao` em `sede/boneco.ts`, o resto em `sede/mundo.ts`):
  - **A Nega:** carinho (ela senta de frente e levanta a cabeça, a pessoa se curva e faz carinho), coçar a barriga (ela se joga de costas, de lado pra pessoa), jogar a bolinha (ela corre, pega com a boca e traz; dá pra jogar de novo) e, pra quem comprou o petisco, dar petisco. O E faz carinho; os outros aparecem como botões do lado.
  - **Colegas:** falar com alguém abre uma faixa embaixo, e os dois se viram um pro outro com a câmera enquadrando. Na demonstração tem puxar papo (balão de fala dos dois, com gesto), toca aqui (as mãos se encontram no alto, com estalo) e brinde. No CRM de verdade ninguém fala pelo outro: o "Dar um oi" manda uma mensagem de verdade.
  - **Sentar:** o boneco vira antes de sentar, muda de jeito sentado (perna cruzada, mão na nuca, olhando o celular), quem está do lado acena, e o E vira "Levantar".
  - **Reagir** (botão 😀, ou 1 a 6): acenar, pular, dançar, joinha, palmas e risada. Na demonstração, quem está perto responde do mesmo jeito.
  - **Churrasqueira:** a cerveja sai do isopor (agacha, pega, abre), o brinde junta todo mundo perto (quem não tem garrafa ganha uma na hora), e o cigarro é no canto de fora.
- **O menu do Alumma na Sede** (`components/sede/MenuAlumma.tsx`): a mesma barra do CRM, com o "N" da Nox em cima, os mesmos itens, ícones (`components/IconesAlumma.tsx`, que o CRM também usa), cores e grupos (Vendas, Ferramentas, Gestão), mais os lugares que só existem na Sede (Atendimento, Churrasqueira, Loja). Tocou num item, a pessoa já está lá e a tela abre; com uma tela do CRM aberta, a troca é na hora, como no CRM. Os números em cima dos itens são os do CRM (atraso em vermelho, visita de hoje, contatos, quem espera na fila). Na primeira vez, um balãozinho aponta pro menu.
- **Os lugares têm o nome e a cor do item do menu** (Início, CRM, Andamento dos Leads, Agenda, Ligação Ativa, Captações, Materiais de apoio, Calculadora, Comissões...): a placa, o anel no chão, o GPS e a janela usam a mesma cor do ícone no CRM.
- **Andar sem procurar:** clicar no prédio de um lugar leva até a porta e abre (longe, vai num pulo); o caminho aparece no chão, em pontinhos rosa, até o destino.
- **A fila segue o Plano de ação do CRM:** primeiro o lead novo e o atrasado, depois o de hoje, a proposta parada e, por último, os "leads esquecidos" (aberto e sem próximo passo, o perfil `sumido` em `sede/rua.ts`). A Janete também cobra os esquecidos. Cada pessoa vê só os clientes dela (`leads` com o `userId` dela) e só os lugares que a barra do CRM mostra pra ela (as mesmas regras de administrador, desenvolvedor, locação e Ayra).
- **O placar da casa** (onde era o campinho): um telão no jeito da TV do saguão, com a meta da temporada, as visitas da semana e o top da semana (`telao` em `sede/mundo.ts`). O campinho, a vista 2D e a câmera de depoimento saíram do placar: não ajudavam a usar o CRM (o depoimento continua aparecendo sozinho nas conquistas).
- **O mapa inteiro** (`components/sede/Mapa.tsx`): a planta escura com a grade do CRM, cada lugar com o ícone, a cor e o nome do menu, os números do CRM em cima, o atendimento com a fila e o "tu" em rosa. Embaixo (ou do lado, na tela larga), o mesmo menu em blocos. O GPS do canto também ficou no escuro do Alumma.
- **Andar é rápido:** o passo é mais ligeiro, o patinete entra em caminho de mais de 9 metros, e clicar num lugar a mais de 12 metros vai num pulo.
- **A marca da Nox na cidade:** o centro da praça é o círculo neon com o N (o mesmo do menu do CRM), cercado pela calçada de ondas de Penha; totens com a marca do app (o NOX em pixel no roxo) na entrada da praça e na calçada da imobiliária; as placas são as do Alumma (caixa alta, letra espaçada, néon na cor do lugar); e a turma da demonstração usa a camisa da Nox.
- **A cara do Alumma:** janelas, placar e botões usam o mesmo kit das telas do CRM (`globals.css`): vidro escuro, borda fina, rosa na ação, dourado na moeda e no nível, Rajdhani em caixa alta nos títulos. O mundo 3D continua colorido. Em tela baixa (o painel do app), a conversa vira uma faixa fina e o placar sai da frente.
- **Primeiros passos:** na primeira vez, o objetivo ensina fazendo (andar, falar com a Janete, atender, resolver no CRM, sentar). Fica no navegador (`sede_inicio`), dá pra pular e rever no "?", que também mostra as missões e as teclas em qualquer tamanho de tela.
- **Sentar e deitar:** toda cadeira, banco, sofá e rede é lugar (`sentavel` em `sede/obra.ts`). Chega perto e aperta E, ou clica na cadeira. Andar levanta. O "E" aparece em cima do boneco dizendo o que dá pra fazer ali.
- **O andar:** 4,4 m/s a pé e 10 de patinete, com arrancada e freada macias. A perna acompanha a velocidade (`ciclo` em `sede/boneco.ts`), então o pé não escorrega. Mudou a velocidade, o passo se ajusta sozinho.
- **Testes:** `rua`, `gerente`, `equilibrio` e `sede`, em `src/lib/__tests__/`. O `equilibrio` falha se o jogo passar a pagar mais pra quem passeia do que pra quem liga.

## Antes de publicar

1. Na TV do escritório, entrar uma vez com a conta da imobiliária.
2. Publicar as regras do banco: `firebase deploy --only firestore:rules`. O push no GitHub **não** publica regras.
3. Em Admin > Distribuição de Anúncios, ligar "CRM em dia" com tolerância de 24 horas, só depois de o time zerar os atrasos.
4. Em Admin > Financeiro, confirmar as vendas pendentes. Sem isso, venda não pontua.

## Ainda não feito

- Placar do jogo na TV e na tela inicial.
- Mudança na tabela de comissão, prevista para a segunda temporada.
- As coleções exigem login, mas qualquer conta logada ainda lê e grava quase tudo (ver dívidas em `firestore.rules`).

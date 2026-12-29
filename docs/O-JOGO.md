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
- **Os clientes da fila são os leads** que precisam de algo hoje. O cartão do atendimento diz o que fazer (`TAREFA` em `sede/rua.ts`) e o botão abre a ficha do cliente no CRM, numa janela por cima da cidade. Resolveu lá, o cliente cumprimenta na praça e paga moeda. Fechou a janela sem resolver, o jogo avisa o que falta. Na demonstração, a ficha é de mentira (escolhe o que fazer, registra e conclui). O chip "na praça" conta quem espera e leva ao mais urgente.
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

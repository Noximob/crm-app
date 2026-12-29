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

- **Moeda não é ponto.** Ponto sai só do CRM (`jogo.ts`). Moeda sai do jogo (`sede/bolso.ts`) e compra enfeite, giro na roleta e lead extra, que só abre com 10 contatos no dia.
- **O rodízio normal de leads não depende de moeda.** Depende de energia: contato enche, lead gasta.
- **Lugar de descanso não rende nada.** Ficar online também não. Não existe histórico de presença.
- **Quem está fora aparece na rede da praia,** com o recado que deixou. Sem hora e sem "visto por último".
- **O jeito de cada um** (`sedeEstilo`) fica no banco, nunca no código.
- **Humor** em `sede/humor.ts`: sobre a situação, nunca sobre pessoa, cliente ou número.
- **Mudar sala, cor ou rota** é só em `sede/salas.ts`. **Mudar o tom das cores** é só no começo de `sede/obra.ts`.
- **Cidade e prédios** vêm de `sedeConfig/{imobiliariaId}`. O jogo é o mesmo em qualquer cidade do Brasil.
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

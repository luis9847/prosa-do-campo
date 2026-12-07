# Atualização diária dos preços

Este documento descreve como atualizar os arquivos de dados do site: `data/cotacoes.json` (todo dia útil), `data/noticias.json` e `data/clima.json` (notícias; todo dia útil) e `data/dicas.json` (dicas e leituras; de vez em quando). Pode ser seguido por uma pessoa ou por uma tarefa agendada do Claude.

## Regras que não podem ser quebradas

1. **Nunca inventar nem estimar um valor.** Se não achar um preço novo em fonte confiável, mantenha o valor anterior com a data dele, ou escreva "sem dado".
2. **Toda linha tem data.** A coluna "Data" mostra o dia a que o preço se refere, não o dia da coleta.
3. **Conferir o ano.** Descarte páginas de 2025 ou anteriores. Já apareceram preços de leite e de dólar de anos antigos nas buscas.
4. **Só Minas Gerais.** Preços de outros estados ficam de fora. A única exceção é o bloco "Referências nacionais", que já está identificado como tal.
5. **Separar pregão de fechamento.** Valores durante o pregão são estimativas, e o texto precisa dizer isso. O dólar leva sempre o horário.
6. **Conferir duas vezes quando possível.** Exemplo: a variação do dia deve bater com o preço anterior (1.802 para 1.747 é −3,05%). Se duas fontes divergirem, explique no campo `nota`, como foi feito com o dólar.
7. A variação de grãos e café no resumo diário do O Tempo é a **média das praças**. Diga isso na nota.

## Onde buscar

| Dado | Fonte usada | Observação |
|---|---|---|
| Soja, milho, feijão, frango, algodão, banana, leite (Conseleite-MG) | O Tempo, "Cotações do agro em Minas" (uma página por dia, com dados da BBM, Avimig, Conab, CeasaMinas) | Endereço: `otempo.com.br/agro/AAAA/MM/DD/cotacoes-do-agro-em-minas-DD-MM-AAAA` |
| Café por cooperativa (tipo 6 dura, cereja descascado) | Cotação do Café (`cotacaodocafe.com`) e Café em Foco (`muzambinho.com.br`) | O primeiro é do pregão; o segundo, do fechamento |
| Indicadores de café | Cepea, via Muzambinho.com e Brasil 61 | Referência nacional |
| Boi gordo | Cepea, via portais de notícias | Ainda falta Sul de Minas |
| Leite pago ao produtor | Cepea, via Diário do Comércio | Sai uma vez por mês |
| Hortifrúti | Boletim semanal da Seapa-MG (Ceasa Minas) | Sai uma vez por semana |
| Dólar | Portais de câmbio (BPMoney, Istoé Dinheiro, Piranot) e PTAX do Banco Central | Registrar horário |

## Formato do arquivo

- `atualizadoEm`: data e hora da coleta, no formato `2026-11-25T16:30:00-03:00`. **Sempre atualizar.** Com mais de 30 horas, o site avisa que os preços podem estar desatualizados.
- `dolar`: `valor`, `variacaoPct`, `hora`, `data`, `tipo`, `ptax`, `fonte`, `url`, `nota`, `linhas`.
- `ticker`: lista da faixa rolante. Cada item tem `k` (nome), `v` (valor), `u` (unidade), `d` (data) e `dir` (`1` alta, `-1` queda, `0` estável, `null` sem seta).
- `paineis`: quadros de cotação. Cada um tem `icone` (`boi`, `leite`, `grao`, `cafe`, `cesta`, `folha`), `titulo`, `sub`, `blocos` (tabelas com `colunas`, `linhas`, `nota` e `fontes`). Linhas aceitam texto simples ou `{ "t": texto, "s": legenda, "cls": "val|up|down|dt" }`.
- Notícias ficam em arquivos próprios (o campo `noticias` não existe mais em `cotacoes.json`):
  - `data/noticias.json`: `atualizadoEm` e `itens` com `titulo` (exato, como na página), `fonte`, `data` (`dd/mm/aaaa`, com ano), `url` (só `https://`), `tema` (`boi`, `leite`, `cafe`, `graos`, `mercado`) e `impacto` (uma frase própria, opcional; nunca copiar trecho da matéria). Manter de 12 a 20 itens dos últimos 15 dias, apagando os mais velhos.
  - `data/clima.json`: `noticias` (mesmo formato, com `tema` `chuva`, `geada`, `calor`, `seca` ou `geral`, e `regiao` `Sul de Minas`, `Minas Gerais` ou `Brasil`), `links` (avisos oficiais) e `sazonal` (perspectiva oficial, ou `null`).
  - `data/dicas.json`: `dicas` (`area`: `cafe`, `milho`, `soja`, `feijao`, `corte`, `recria`, `leite`; `titulo`, `texto`, `epoca`, `fonte`, `url`, `data`) e `artigos`. Só fontes técnicas (Embrapa, Epamig, Emater-MG, Cooxupé, universidades). Sem dose de remédio nem receita de agrotóxico.
  - Regra para notícias: abrir cada página, conferir título, data e ano antes de incluir. Se não abrir, não entra.

## Passo a passo

1. Buscar os valores novos nas fontes acima, seguindo as regras. Também buscar notícias novas do mercado (boi, leite, café, grãos) e do clima em Minas e atualizar `noticias.json` e `clima.json`.
2. Editar os arquivos de dados e atualizar `atualizadoEm` de cada um.
3. Validar que o arquivo continua correto: `for f in data/*.json; do node -e "JSON.parse(require('fs').readFileSync('$f','utf8'))" || echo erro em $f; done`.
4. Publicar o arquivo. No GitHub, é um commit com a mensagem "Atualiza cotações DD/MM".
5. Abrir o site e conferir a faixa de cotações, o dólar no menu e as tabelas.

## Texto para a tarefa agendada do Claude

> Atualize `data/cotacoes.json` do site Prosa do Campo seguindo `ATUALIZACAO-DIARIA.md`. Busque os preços de hoje de Minas Gerais (soja, milho, feijão, café por cooperativa, leite, boi, hortifrúti, frango, dólar) . Não invente valores, confira o ano e as datas, mantenha a data de cada preço, atualize `atualizadoEm`, valide o JSON e publique com a mensagem "Atualiza cotações DD/MM". No fim, liste o que não foi possível confirmar.

## Como achar os preços do dia (regra obrigatória, acrescentada em 30/11/2026)

Em 27/11 as atualizações rodaram, mas deixaram soja, milho, feijão e frango com a data de 26/11, embora a página de 27/11 do O Tempo já estivesse no ar desde as 12h01. O motivo foi não achar essa página. Para não repetir:

1. A fonte principal de grãos, feijão, frango, algodão, banana e leite é a página diária do O Tempo "Cotações do agro em Minas", com endereço no formato `https://www.otempo.com.br/agro/AAAA/MM/D/cotacoes-do-agro-em-minas-DD-MM-AAAA` (o dia pode ter um ou dois dígitos). Ela sai por volta das 12h em dias úteis.
2. Procure-a com WebSearch no modo "extended" usando o texto `cotações do agro em Minas O Tempo DD/MM/AAAA` com a data de hoje e, se não aparecer, a do último dia útil. Abra o resultado com WebFetch e leia a frase "Preços em DD/MM" no rodapé da seção de cotações.
3. Use o preço e a variação dessa página e coloque na coluna Data a data que a própria página informa. Atualize a faixa rolante (ticker) com os mesmos valores.
4. As páginas de sábado e domingo repetem os valores da sexta, sem preço novo: ignore-as e não use a data do fim de semana.
5. Na execução do meio-dia, se a página de hoje ainda não saiu, use a do último dia útil. Na do fim do dia, procure de novo a de hoje antes de desistir.
6. Se o valor da página for diferente do que está no arquivo, ele deve ser atualizado, mesmo que a diferença seja pequena. Só deixe como está se a página realmente trouxer a mesma data e os mesmos números.
7. No resumo final, diga quais itens ficaram com data antiga e por quê.

## Histórico de preços (página Cotações)

A página Cotações monta a tabela de preços direto de `data/cotacoes.json` (arquivo `assets/flatten.js`) e mostra o histórico a partir de `data/historico.json`.

Depois de editar `data/cotacoes.json`, e antes do commit, rode na pasta do repositório:

    node tools/gerar-historico.js

O comando acrescenta ao `data/historico.json` os preços que têm data (nunca apaga pontos antigos). Esse é o único outro arquivo, além dos três de dados, que deve entrar no commit. Não edite o `historico.json` à mão.

Para a tabela e o histórico funcionarem, mantenha em `cotacoes.json`:
- os títulos dos quadros começando com Boi, Leite, Grãos, Outros, Café e Hortifrúti;
- a ordem e as colunas dos blocos de cada quadro, como estão hoje;
- as datas de cada preço no formato dd/mm (na coluna Data, no texto "em dd/mm" ou no fim da legenda "cooperativa · dd/mm" do café);
- o texto do preço só com o número em formato brasileiro (por exemplo 1.732,00), sem "R$".

## Cobertura: todo o estado de Minas Gerais (desde 07/12/2026)

O site cobre o estado inteiro, não só o Sul de Minas. Em cada atualização:
- Procure preços, notícias e alertas de todas as regiões (Sul de Minas, Triângulo, Alto Paranaíba, Noroeste, Norte de Minas, Zona da Mata, Vale do Rio Doce, Centro-Oeste e Região Central), sem dar preferência a uma delas.
- Notícias: de 15 a 25 itens em `noticias.json` e de 8 a 12 em `clima.json`. Use `regiao` com o nome da região da notícia, ou `Minas Gerais` quando valer para o estado todo.
- Boi gordo: mantenha as praças da tabela e, quando achar, a linha "Média de Minas (Safras & Mercado)" (primeira posição da faixa rolante: "Boi Minas (média)"). Não chame de "à vista" um valor cuja fonte não diga a modalidade.
- Café, grãos e leite: acrescente praças de outras regiões (por exemplo Triângulo e Alto Paranaíba, Zona da Mata e Cerrado Mineiro) quando a fonte trouxer preço de Minas com data.

## Regiões (notícias e dicas)
- Em `data/noticias.json`, cada item deve ter `regiao`: "Minas Gerais" (estado todo), uma região específica (ex.: "Triângulo Mineiro", "Norte de Minas", "Zona da Mata", "Sul de Minas", "Noroeste de Minas") ou "Brasil". O site cria os filtros sozinho.
- Em `data/dicas.json`, o campo `regiao` é opcional e aparece na legenda do cartão.
- `data/regioes.json` alimenta o painel "Minas por região" no Início (café por região, Conab/Seapa). Atualize só quando sair novo levantamento.

## Aba Ceasas (data/ceasa.json), atualização semanal
- Fonte: "Boletim Semanal de Preços - Hortaliças", da Seapa-MG (arquivo precos-hortalicas-semanal-DD-MM-26*.pdf em mg.gov.br). Sai às segundas ou terças, com média semanal de 10 hortaliças no entreposto de Contagem (CeasaMinas e Hortifruti Cepea).
- Campos: semanaAtual, semanaAnterior, itens (produto, atual, anterior, var com sinal), resumo, fonte {t,u}, atualizadoEm. Só atualize quando o período do boletim for mais novo; não invente valores.
- Abas da página Cotações: Mercado físico (#fisico), Ceasas (#ceasas), Histórico (#historico) e Dólar (#dolar). A aba Histórico lê data/historico.json.

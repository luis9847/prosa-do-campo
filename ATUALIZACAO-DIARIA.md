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

> Atualize `data/cotacoes.json` do site Prosa do Campo seguindo `ATUALIZACAO-DIARIA.md`. Busque os preços de hoje de Minas Gerais (soja, milho, feijão, café por cooperativa, leite, boi, hortifrúti, frango, dólar) . Não invente valores, confira o ano e as datas, mantenha a data de cada preço, atualize `atualizadoEm`, valide o JSON e publique com a mensagem "Atualiza cotações DD/MM". Aplique as orientações deste manual sobre fontes dos destaques e validade dos alertas nas duas listas de notícias. No fim, liste o que não foi possível confirmar.

## Como achar os preços do dia (regra obrigatória, acrescentada em 30/11/2026)

Em 27/11 as atualizações rodaram, mas deixaram soja, milho, feijão e frango com a data de 26/11, embora a página de 27/11 do O Tempo já estivesse no ar desde as 12h01. O motivo foi não achar essa página. Para não repetir:

1. A fonte principal de grãos, feijão, frango, algodão, banana e leite é a página diária do O Tempo "Cotações do agro em Minas", com endereço no formato `https://www.otempo.com.br/agro/AAAA/MM/D/cotacoes-do-agro-em-minas-DD-MM-AAAA` (o dia pode ter um ou dois dígitos). Ela sai por volta das 12h em dias úteis.
2. Procure-a com WebSearch no modo "extended" usando o texto `cotações do agro em Minas O Tempo DD/MM/AAAA` com a data de hoje e, se não aparecer, a do último dia útil. Abra o resultado com WebFetch e leia a frase "Preços em DD/MM" no rodapé da seção de cotações.
3. Use o preço e a variação dessa página e coloque na coluna Data a data que a própria página informa. Atualize a faixa rolante (ticker) com os mesmos valores.
4. As páginas de sábado e domingo repetem os valores da sexta, sem preço novo: ignore-as e não use a data do fim de semana.
5. Na execução do meio-dia, se a página de hoje ainda não saiu, use a do último dia útil. Na do fim do dia, procure de novo a de hoje antes de desistir.
6. Se o valor da página for diferente do que está no arquivo, ele deve ser atualizado, mesmo que a diferença seja pequena. Só deixe como está se a página realmente trouxer a mesma data e os mesmos números.
7. No resumo final, diga quais itens ficaram com data antiga e por quê.

## Validade dos alertas nas duas rotinas diárias

Na execução do meio-dia e na do fim do dia, confira os alertas em `data/clima.json` (lista `noticias`) e em `data/noticias.json` (lista `itens`). Registre em `validade` o fim da vigência informado pela fonte oficial, com data, hora e fuso em ISO 8601. Se o prazo não estiver confirmado, deixe o alerta para revisão antes de destacá-lo. Reportagens sobre fatos ocorridos podem continuar sem esse campo.

## Fontes das cotações em destaque

Nos quatro itens do ticker exibidos na capa, mantenha `fonte.t` (nome) e `fonte.u` (link HTTPS da publicação) junto ao valor e à data. Ao trocar a cotação, confira que a fonte corresponde ao produto, praça, período e valor. Para o leite, mantenha o mês de referência em `d` (por exemplo, `out/26`). A capa apresenta o mês por extenso.

Para mostrar a diferença em reais, preencha também `comparacao` no item do ticker com o produto, unidade, nome da fonte, data, valor atual e valor anterior numérico, conforme os exemplos da soja e do boi. Use duas observações consecutivas da mesma série, praça e metodologia. Remova a comparação se não houver par confirmado.

## Decisões do dono do site
- Logo: fica a atual (07/12/2026). Não trocar logo, ícones do app nem favicon.
- Chat: descartado. Não propor nem criar botão ou convite de chat.
- Giro do Campo (07/12/2026): seção removida da capa por decisão do dono. O vídeo do Davi foi preservado nos ativos para possível retomada futura com vídeos reais de fazendeiros. A publicação semanal continua pausada.\n- Fonte de notícias diárias: priorizar a editoria Agro do O TEMPO (`https://www.otempo.com.br/agro`) e complementar com notícias oficiais da Seapa-MG (`https://www.mg.gov.br/agricultura`).

## Revisão de integridade (29/12/2026)
- A rotina de migração é única em dias úteis às 13h (Brasília); as referências a duas rotinas acima são históricas, salvo nova autorização.
- Atualize conjuntamente ticker e painéis com a mesma praça, modalidade, valor e data. Não transforme a referência do Triângulo em média de Minas. A média estadual a prazo é uma série distinta; mantenha o histórico da modalidade não especificada separado. Em comparações, inclua a dataAnterior da observação consecutiva e confirme a mesma série; caso contrário remova comparacao.
- Se uma referência anterior não puder ser reconfirmada, mantenha a data original, marque revisao: true no ticker e no objeto da data da linha correspondente e não acrescente ponto ao histórico até confirmação. Datas de fins de semana não são novas cotações diárias. Não confunda frango vivo com frango resfriado, nem média estadual com praça específica.
- Atualize data/ceasa.json e o painel de hortifrúti juntos quando sair o boletim semanal. Consulte também as cotações oficiais da Seapa-MG (https://www.mg.gov.br/agricultura/agrodados/cotacoes). Verifique a data de referência, não só a publicação; indicadores de outros estados não substituem MG.
- Execute node tools/gerar-historico.js após dados confirmados. Não misture modalidades ou incorpore pontos pendentes. Valide todos os JSONs, JavaScript e os valores iguais em capa e tabelas antes de publicar.
- Notícias: elimine duplicidades entre Destaques e Últimas notícias, retire itens com mais de 15 dias da lista ativa (podem ser preservados em historico), use título, fonte, data e link específico. Use imagens próprias/ilustrativas já autorizadas; imagens externas exigem licença confirmada e imagemAutorizada: true.
- Alertas: use alerta: true e validade ISO confirmada pela fonte oficial. Alertas sem validade confirmada não entram na capa. Os encerrados vão para data/clima.json historico. Atualize as notícias meteorológicas sem inventar avisos vigentes.
- Prosa Regional: revisar data/regional.json diariamente; priorize Aguanil, Campo Belo e vizinhos. Distinguir agenda futura confirmada, serviço rural e arquivo. Não anunciar eventos sem confirmação.


## Capa editorial e busca (29/12/2026)
- A capa mostra uma manchete principal e duas secundárias com diversidade de editorias; títulos, fontes, datas e links continuam vindos de `data/noticias.json`. Use temas existentes (`boi`, `leite`, `cafe`, `graos`, `hortifruti`, `producao`, `mercado`, `tecnologia`). Notícias do clima e Prosa Regional são carregadas de seus arquivos, sem reclassificar arquivo como notícia nova. Os filtros e a busca usam esses dados; não invente conteúdo para preencher uma seção.
- As imagens locais são ilustrativas; a imagem de pecuária `assets/editorial-pecuaria.webp` foi gerada por IA e deve permanecer identificada como ilustração. Imagens externas só com autorização confirmada e `imagemAutorizada: true`; não use imagem que sugira registro fotográfico do fato sem essa confirmação.
- O portal informa quando está sem atualização da rede. Dados JSON são buscados sem cache HTTP; quando offline, uma resposta válida da mesma rota pode ser exibida com aviso. Não remover datas de referência nem confundir a hora da coleta com a data de cada preço.
- Ao mudar o frontend, altere a versão dos recursos CSS/JS e a versão do cache do service worker de modo coordenado. Nunca apague caches de outros projetos no mesmo domínio. A automação diária atualiza apenas os dados editoriais previstos neste manual.

## Matérias individuais, agenda e transparência editorial (29/12/2026)
- A rotina de dados permanece em dias úteis às 13h (Brasília). Depois de validar os JSONs editoriais, execute também `node tools/gerar-materias.js` e inclua no mesmo commit as páginas criadas/atualizadas em `materias/`, `data/materias-index.json` e `sitemap.xml`. Preserve as URLs anteriores; não apague o arquivo de matérias antigas quando limpar as listas da capa.
- As matérias são resumos editoriais ou serviços próprios, nunca reportagens exclusivas sem apuração. Mantenha os links específicos, datas de referência, indicação de ilustração e créditos. Para conteúdo próprio adicional, preencha `editorial: true`, `corpo` (parágrafos próprios) e `fontes` complementares conforme os exemplos de `data/regional.json`.
- Revise `data/agenda.json`. Só inclua eventos futuros com status confirmado, data ISO (AAAA-MM-DD), município, categoria e URL do organizador. Programação recorrente sem próxima data confirmada deve permanecer em `recorrentes`; não invente datas nem divulgue evento vencido como próximo.
- A página de sugestões está preparada sem contato oficial; nenhum formulário ou envio deve ser habilitado até o proprietário fornecer um canal.

## Crescimento e monetização (30/12/2026)
- Ao executar `node tools/gerar-materias.js`, inclua também `arquivo.html` e `feed.xml` (RSS) no commit, junto das matérias, índice e sitemap. Preserve as URLs do arquivo.
- A configuração de métricas `assets/metrics-config.js` permanece desativada até o proprietário fornecer ID e autorizar ativação. Não invente números, contatos ou anúncios. Siga `CRESCIMENTO-MONETIZACAO.md`. A rotina diária continua em dias úteis às 13h.

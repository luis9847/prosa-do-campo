# Prosa do Campo — operação de crescimento e monetização

## Estado atual
O portal possui arquivo de matérias, RSS, sitemap atualizado, página comercial ("Anuncie"), espaços do Meu Gado e integração preparada para GA4. A coleta centralizada está **desativada** até a definição do ID. Não há números verificados de audiência, contatos oficiais nem contratos publicitários nesta etapa. A automação editorial permanece independente.

## Ativar Google Analytics 4 (somente após autorização)
1. Acessar https://analytics.google.com/ e criar uma propriedade GA4 e um fluxo Web para https://luis9847.github.io/prosa-do-campo/.
2. Copiar apenas o ID público G-... e preencher `assets/metrics-config.js`. Não publicar credenciais, API secrets ou dados de leitores.
3. No fluxo, desativar a medição aprimorada automática (especialmente pesquisa no site, cliques de saída e coleta de formulários) para evitar duplicidades e envio de consultas digitadas. Desativar recursos de publicidade e sinais do Google na propriedade. Verificar se a coleta de eventos personalizados está conforme a política do portal.
4. Validar em ambiente de teste: sem escolha e após recusa, nenhuma requisição analítica; após permitir, conferir o page_view e eventos no DebugView/Tempo real; após revogar, ausência de novos eventos. Revisar privacidade, retenção, tratamento de dados e canal oficial antes da ativação em produção.
5. Registrar as dimensões personalizadas de escopo de evento `placement`, `page_type` e `channel` se necessárias. Conferir relatórios e excluir tráfego interno de teste de acordo com a configuração adotada.

| Evento | Significado |
| --- | --- |
| page_view | Página editorial consultada por visitante que permitiu métricas |
| meu_gado_anuncio_visualizacao | Pelo menos 50% do link publicitário entrou na área visível, uma vez por elemento/página (não equivale a impressão faturável ou audiência única) |
| meu_gado_anuncio_clique | Clique no anúncio do Meu Gado, por posição |
| materia_compartilhamento | Clique no atalho WhatsApp; não confirma envio |
| materia_copiar_link | Acionamento do botão copiar; não confirma divulgação |
| anuncie_interesse | Clique para conhecer a página comercial; não é lead |

O portal não envia o identificador aleatório de clique ao GA4. UTMs genéricas são mantidas mesmo sem consentimento analítico. A identificação de clique é criada apenas após escolha afirmativa e vai ao destino Meu Gado. Os relatórios representarão a parcela consentida, não toda a audiência.

## Conversão real do Meu Gado (etapa separada)
Conferir se a landing page do Meu Gado preserva utm_source=prosa-do-campo, utm_medium=anuncio, utm_campaign=meu-gado, utm_content e prosa_placement até o cadastro. Criar, com autorização específica no projeto Meu Gado, registro/medição de cadastro realmente concluído, deduplicado, usando parâmetros de campanha e somente dados necessários, sem enviar nome, telefone, e-mail ou CPF para Analytics. Não considerar o clique como cadastro nem como cliente pago. Confirmar assinatura pelo sistema de pagamento, se quiser medir conversão paga.

## Google Search Console
Criar propriedade do tipo Prefixo de URL com https://luis9847.github.io/prosa-do-campo/ em https://search.google.com/search-console/. Baixar o arquivo HTML de verificação fornecido pelo Google e incluí-lo na raiz do repositório (correspondente ao caminho do projeto); depois validar a propriedade. Enviar https://luis9847.github.io/prosa-do-campo/sitemap.xml. Conferir inspeção de URL e indexação das matérias. O sitemap não garante indexação/ranking. Não criar robots.txt pensando que um arquivo em subdiretório controla o domínio inteiro.

## Publicidade e comercial
Página pública: https://luis9847.github.io/prosa-do-campo/anuncie.html. Apresenta banner na capa, banner em editorias/matérias e conteúdo patrocinado sujeito a análise. Os formatos não estão à venda de forma automática.
Antes de negociar: definir contato comercial, segmentação, formatos, disponibilidade real, prazo, revisão, valores, forma de pagamento, direitos de material e regras de cancelamento. Não usar números de audiência estimados como métricas observadas. Relatório mensal: usuários e visualizações consentidas; páginas mais lidas; origens; impressões aproximadas e cliques por posição; CTR (cliques/visualizações, com a mesma metodologia); encaminhamentos e cadastros confirmados separadamente. Não cobrar por cliques até validar método e controles de fraude.

## Aquisição de leitores
- Publicar diariamente destaques diversos e conteúdo regional com fontes; compartilhar a URL da matéria correspondente.
- Priorizar Instagram, grupos autorizados de produtores e associações regionais, sem disparo de spam.
- Após 30 dias de coleta válida, estabelecer uma linha de base e revisar semanalmente temas de maior interesse e canais que geram visitas.
- Prospectar cooperativas, revendas, leilões e serviços agropecuários com mídia kit atualizado, sem prometer vendas.
- Considerar domínio próprio e hospedagem apropriada para atividade comercial. GitHub Pages não é destinado a operar negócio online ou site voltado principalmente a transações comerciais: https://docs.github.com/pt/pages/getting-started-with-github-pages/github-pages-limits. Manter portal editorial e evitar venda/checkout na hospedagem atual.

## Manutenção
Depois de alterações editoriais, executar node tools/gerar-materias.js e versionar matérias, índice, arquivo.html, feed.xml e sitemap.xml em um único commit. Conferir datas, conteúdo autorizado e URLs. A rotina diária não deve modificar configuração de métricas/publicidade sem autorização.

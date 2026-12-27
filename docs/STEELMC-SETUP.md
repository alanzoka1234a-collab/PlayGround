# STEELMC — pacote inicial de configuração

Este repositório não contém um servidor Minecraft nem os JARs dos plugins. O pacote abaixo é uma receita copiável para montar o servidor. Premissas: servidor Java em Paper 1.21.x, Java 21 e uma instalação de teste antes da produção. Use a mesma versão de Minecraft suportada por todos os plugins que baixar; fixe os JARs aprovados e faça backup antes de atualizar.

## 1. Plugins recomendados

Instale somente builds oficiais compatíveis com a versão escolhida:

| Plugin | Para quê | Observações |
|---|---|---|
| Paper | Servidor base | Escolha uma versão 1.21.x estável e Java 21; não misture builds de versões diferentes. |
| LuckPerms | Grupos e permissões | Configure `default` e `admin`; não dê OP aos jogadores. |
| EssentialsX + EssentialsXSpawn | `/bal`, `/pay`, `/baltop`, `/sell`, `/home`, `/spawn` | Spawn é módulo separado. O `/sell` depende da tabela `worth.yml`; defina os preços que podem ser vendidos. |
| Vault | API de economia/permissões | Ponte para a economia principal do EssentialsX e plugins compatíveis. |
| EconomyShopGUI | `/shop` | Use a edição/build compatível. Deixe a loja comum em Dinheiro (Vault). |
| AuctionHouse (William278) | `/ah` entre jogadores | A casa de leilões usa Dinheiro (Vault); configure taxas e limites no arquivo gerado pelo próprio plugin. |
| CoinsEngine | Carteiras secundárias | Crie as moedas com os IDs `gemas` e `fragmentos`; não use uma segunda economia Vault para elas. |
| PlaceholderAPI | Placeholders | Necessário para o scoreboard. |
| TAB | Scoreboard/tablist | A seção pronta está em `server-config/TAB-scoreboard.yml`. |

Não instale simultaneamente outro plugin que registre `/shop`, `/ah`, `/sell` ou substitua a economia Vault. Se usar um fork diferente de AuctionHouse ou EconomyShopGUI, confira os comandos e permission nodes na documentação dessa build.

## 2. Scoreboard

1. Inicie o servidor uma vez para gerar os arquivos e pare-o com `stop`.
2. Instale os plugins da tabela acima; inicie novamente para gerar as configurações.
3. Baixe as expansões PlaceholderAPI `Player`, `Vault` e `Statistic`, reinicie ou recarregue PAPI conforme indicado pelo plugin. Comandos comuns:
   ```text
   /papi ecloud download Player
   /papi ecloud download Vault
   /papi ecloud download Statistic
   /papi reload
   ```
4. Configure as moedas no CoinsEngine com os IDs exatos `gemas` e `fragmentos`.
5. Copie a seção `scoreboard:` de `server-config/TAB-scoreboard.yml` para o `plugins/TAB/config.yml` (mescle com o arquivo existente; não apague as outras opções do TAB), depois reinicie ou use `/tab reload`.
6. Verifique os valores no jogo. PAPI permite testar, por exemplo, `/papi parse me %vault_eco_balance_formatted%` e `/papi parse me %coinsengine_balance_formatted_gemas%`.

O bloco exibe, nessa ordem, STEELMC; nome e level; Dinheiro; Gemas; Fragmentos; Kills; Mortes; uma linha visual vazia; `steelmc.net`. Se a build do CoinsEngine instalada expuser o placeholder formatado com uma sintaxe diferente, use a sintaxe mostrada pela documentação dessa build e valide com `/papi parse` antes de publicar.

## 3. Economia e moedas

- **Dinheiro:** EssentialsX Economy como saldo principal via Vault. `/bal`, `/pay`, `/baltop`, loja e leilão usam esse saldo. Configure `worth.yml` para `/sell` e os preços do EconomyShopGUI; evite dar preço de venda a itens que não quer que gerem dinheiro.
- **Gemas e Fragmentos:** carteiras separadas do CoinsEngine, criadas como `gemas` e `fragmentos`. Distribua por missões, eventos ou recompensas controladas; use os comandos de administração documentados pela versão do CoinsEngine. Faça Gemas/Fragmentos comprarem recompensas específicas, mas não permita conversão automática para Dinheiro sem taxa/limite: conversões ilimitadas criam inflação e exploração de arbitragem.
- **Não são intercambiáveis por padrão:** shop, `/sell`, `/pay` e leilão permanecem em Dinheiro. Se quiser compras com moedas secundárias, use apenas um plugin de loja comprovadamente compatível com CoinsEngine ou implemente uma loja separada; teste saldo, reembolso e logs antes de abrir.

## 4. Alias `/leilao`

Copie o conteúdo de `server-config/commands.yml` para `commands.yml` na raiz do servidor (mescle a chave `aliases` sem apagar outros aliases) e reinicie. O AuctionHouse oferece `/ah`; a alias encaminha `/leilao` para `/ah` preservando argumentos.

## 5. Permissões iniciais (LuckPerms)

Execute no console do servidor ou como administrador LuckPerms. Troque `NICK_DO_DONO` pelo nick exato:

```text
lp group default permission set essentials.balance true
lp group default permission set essentials.pay true
lp group default permission set essentials.balancetop true
lp group default permission set essentials.sell true
lp group default permission set economyshopgui.shop true
lp group default permission set auctionhouse.use true
lp group default permission set essentials.spawn true
lp group default permission set essentials.home true
lp group default permission set essentials.sethome true
lp group default permission set essentials.delhome true
lp group default permission set essentials.tpa true
lp group default permission set essentials.tpaccept true
lp group default permission set essentials.tpdeny true
lp group default permission set essentials.msg true
lp group default permission set essentials.reply true
lp group default permission set essentials.warp true
lp group default permission set essentials.warps.* true
lp group default permission set essentials.rules true
lp group default permission set essentials.help true
lp group default permission set essentials.list true
lp group default permission set essentials.afk true
lp group default permission set essentials.kit true
lp group default permission set essentials.kits.starter true
lp group admin permission set * true
lp user NICK_DO_DONO parent set admin
```

Os nodes EssentialsX acima são os comandos padrão; a disponibilidade de homes/warps e o node geral da loja podem variar com a configuração/versão dos plugins. Para a build William278 listada, o exemplo concede `auctionhouse.use`; confirme esse node na build baixada antes de abrir (forks podem usar nomes diferentes). Faça o mesmo com permissões de categorias da loja se estiverem ativadas. **Não** conceda `essentials.*`, `*` ou permissões administrativas ao grupo default. Admin com `*` equivale a acesso total; proteja essa conta com whitelist durante a configuração e restrinja quem pode entrar nesse grupo.

Sugestão de privilégios de dono mais segura: admin só para a conta do dono, console protegido e sem OP distribuído. Se preferir OP, não use junto com um modelo de permissões permissivo sem entender a precedência do servidor.

## 6. Checklist antes de abrir

- Faça o primeiro teste em whitelist e valide `/bal`, `/pay`, `/baltop`, `/sell`, `/shop`, `/ah` e `/leilao` com duas contas.
- Confira `/papi parse me` para cada placeholder: se sair o próprio texto `%...%`, a expansão ou o identificador está ausente/incorreto.
- Teste saldo insuficiente, cancelamento/reembolso de leilão, taxa, limites de anúncios e vendas de itens permitidos.
- Faça backup de `world/`, `plugins/`, `server.properties` e `commands.yml`; não atualize Paper/plugins diretamente em produção sem cópia de teste.
- Configure `online-mode=true`, whitelist durante a preparação, backups agendados e acesso de console seguro. Não publique credenciais nem tokens.

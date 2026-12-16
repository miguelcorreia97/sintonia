# Sintonia — notas para o Claude

Site de música privado do Miguel e dos amigos (tipo Spotify, mais social). Publicado em GitHub Pages:
https://miguelcorreia97.github.io/sintonia/

## Como falar e escrever
- Responde sempre em **português de Portugal**. Todo o texto do site também ("ecrã", "telemóvel", "partilhar")
- **Nunca escrever a palavra "malta" em nenhum texto do site** (pedido do Miguel, 15/12/2026). Usar "grupo", "amigos", "toda a gente" ou o nome da pessoa..
- O Miguel não é programador: explica as mudanças pelo que ele vê no site, não pelo código.

## Estrutura
- `index.html` (esqueleto), `estilo.css`, `app.js` (tudo o resto, JavaScript sem bibliotecas), `config.js` (Firestore).
- `musicas/`: MP3 (+ `.lrc`/`.jpg` opcionais com o mesmo nome). `scripts/catalogo.mjs` lê as etiquetas e gera
  `musicas.json` e `capas/`. O workflow `.github/workflows/publicar.yml` faz isto e publica o site a cada push.
- Dados partilhados no Firestore do projeto `meualbum-ace50` (o mesmo do Meu Álbum), via API REST, em coleções com o
  prefixo `sintonia_`: `perfis`, `pedidos` (pedidos de músicas novas), `letras`, `salas` (+ subcoleções `gente` e `msgs`), `sistema`.
  Cada documento guarda só dois campos: `json` (texto com o objeto) e `ts` (número, para ordenar).
  Sem acesso ao Firestore, o site passa a guardar tudo em `localStorage` (modo "Só neste aparelho").

## Partes do app.js
- `DB` (base de dados, com `DB.agora()` = hora do servidor estimada pelos `updateTime`), catálogo (`MUS`, `POR_ID`,
  `ARTISTAS`, `ALBUNS`, `capa()`), perfil (`EU`, `guardarEu`), leitor (`PL`, `tocarLista`, `carregar`, `seguinte`),
  visualizador (`vizLoop`, modos órbita/barras/onda), letras (`LETRA`, `SINC`), salas (`SALA`, `salaCiclo`,
  `salaPublicar`, `aplicarSala`), quiz (`QZ`), Wrapped (`montarWrapped`), ecrãs (`ROTAS.*`), cliques (`A.*`).
- Salas: só o anfitrião (`doc.anf`) escreve o estado da sala; os outros leem a cada 1,5 s e acertam a posição
  se a diferença passar 1,5 s. Pedidos de músicas chegam como mensagens `tipo: 'pedido'`.

## Só duas pessoas (Miguel e Clara) e poupar a quota do Firebase
- Estatísticas, gostos e **playlists ficam dentro do perfil** na base de dados (`EU.playlists`, `EU.likes`, `EU.plays`, `EU.seg`),
  nunca só no aparelho. Cada pessoa só grava o seu perfil (sem conflitos); as playlists do outro veem-se e ouvem-se, não se editam.
- O Firestore gratuito dá 50 000 leituras e 20 000 gravações por dia, e cobra **por documento lido**. Por isso a sala só lê mensagens novas
  (`DB.novos`, consulta com `ts` maior que o último visto) e nunca a conversa inteira. Ritmo em `atrasoSala()`: 2 s a olhar, 6 s escondido a tocar,
  20 s escondido em pausa. Nunca tirar a pessoa da sala automaticamente (pedido do Miguel: quer continuar a ouvir). Fora da sala não há leituras em segundo plano.
- Não acrescentar `setInterval`/polling novo sem contar as leituras que gera.

## Pedidos de músicas (aba "Pedidos")
- Quem quer uma música que falta pede em `#/pedidos` (ou pelo botão que aparece numa pesquisa sem resultados). Fica em `pedidos` com
  `estado` 'pendente' | 'feito' | 'apagado'. Quando o MP3 entra no catálogo, `jaTemos()` reconhece-o pelo título/artista e o pedido passa a "Ouvir".
  Quem adiciona músicas ao repositório deve olhar para esta lista.

## Álbuns e início (pedido do Miguel)
- Só se mostram músicas soltas. Um álbum só existe em `ALBUNS` se estiverem todas as faixas 1..N (etiquetas "faixa n de N",
  campos `n`, `de`, `dk` do `musicas.json`; ver `montarAlbuns`). Não voltar a mostrar álbuns incompletos.
- O início tem de ser simples e arrumado: carrossel 3D de capas (continuar a ouvir / começar; `flowPos`, `flowIr`, classes `.flow`/`.fc`), 4 atalhos, amigos a ouvir, músicas do dia,
  artistas, e só depois o que depende de dados (mais ouvidas, playlists, álbuns completos).
- Animações: entrada ao fazer scroll (`animarEntrada`, classe `rev`), cartões a subir, coração com pulo, fundo com deriva lenta.
  Respeitar `prefers-reduced-motion`.

## Visual (pedido do Miguel: menos Spotify, mais "vidro")
- Estilo de vidro (como o visionOS): painéis translúcidos com `backdrop-filter`, bordas claras, cantos muito redondos, letra DM Sans em tudo.
- Fundo vivo `#ambiente` (2 camadas em `index.html`): `aplicarAmbiente(m)` mete a capa da música a tocar muito desfocada, com troca suave; `--cor` dá os brilhos.
- Leitor em pílula flutuante (`#barra`, fixo em baixo); no telemóvel o menu `#navb` também é uma pílula e o leitor fica por cima dele.
- Botões principais claros (creme) em vez de laranja; o laranja fica para "gosto"/ativo. Não voltar ao visual cheio de verde/preto do Spotify.
- Ecrã "A tocar": fundo com a capa desfocada e painel de controlos em vidro.
- Fundo que dança com a música (pedido do Miguel, sincronizado): `fundoLoop` (app.js) lê um 2.º analisador (`anFundo`, fftSize 1024) e põe `--g` (graves), `--m`, `--a` e `--b` (batida) no `#ambiente`;
  o CSS usa-os em `scale` das luzes e na opacidade dos brilhos. Só corre com música a tocar, separador visível e sem "reduzir movimento"; não faz pedidos à rede.
  No iPhone (sem analisador) `calcularEnv` descarrega o MP3 uma vez e calcula um mapa de graves/médios/agudos a 50 por segundo, seguido por `audio.currentTime` (NÃO testado num iPhone real).

## Cuidados com o iPhone
- Não ligar `createMediaElementSource` às músicas no iPhone (`IS_IOS`): a música desaparece. O visualizador
  usa então um espectro simulado.
- O iPhone não deixa mudar o volume por código.

## Testar
1. `npm install` (só da primeira vez) e `npm run catalogo` se mudaram músicas.
2. `npm run serve` → abre http://localhost:8765 (usa um Firestore falso em memória, não toca nos dados reais).
3. `npm test` com o servidor ligado: Chrome automático com duas pessoas na mesma sala; capturas em `tests/capturas/`.

## Publicar
Commit com o autor "Miguel Correia" e `git push` para `main`. O GitHub Actions publica em 1 a 2 minutos.

## Perfis que já vêm feitos (pedido do Miguel)
- `perfis-iniciais.json` tem o perfil da Clara (`_id: clara`) com as 3 playlists que ela tinha no Spotify (💛, ☀️, mc), sem fotos. `semearPerfis()` (app.js, antes do arranque)
  corre **uma vez por aparelho** (`sintonia_semente_v1`): cria o perfil se não existir (ou acrescenta as playlists que faltarem a um perfil chamado "Clara") e nunca repõe as que a pessoa apagou (`perfil.semeado`). Custa ~3 leituras e 1 gravação por aparelho.
- Cada playlist tem `musicas` (ids que já estão no site) e `faltam` (`{t, a}`: ainda sem MP3). A página da playlist mostra "Ainda por adicionar" e, quando o MP3 entra no catálogo (mesmo título e artista), a música passa sozinha para a lista de cima.
- O workflow copia `perfis-iniciais.json` para o site.

## Reposição das estatísticas (pedido do Miguel, 15/12/2026)
- `STATS_RESET` (app.js, antes de `normPerfil`): cada perfil, ao ser aberto pela 1.ª vez depois dessa data, fica com ouvidas, tempo, recentes, artistas ouvidos e pontos do quiz a zero (`perfil.statsReset`). Gostos e playlists não se mexem. Para repor outra vez, mudar a data.
- As regras do Firestore do projeto `meualbum-ace50` têm de ter a regra `match /{colecao}/{doc=**} { allow read, write: if colecao.matches('sintonia_.*'); }` (feita pelo Miguel na consola a 15/12/2026). Sem ela dá 403 e o site fica em modo "só neste aparelho".
- O fundo tem ainda uma camada `<canvas>` dentro de `#ambiente` (`fundoDesenhar`, app.js): DESLIGADA (`return` no início): o Miguel quer o fundo clean e calmo. Só as luzes se mexem devagar com graves/médios/agudos (CSS com transições longas). Não voltar a pôr partículas, ondas ou espectro.

## Sugestões nos Pedidos (pedido do Miguel)
- `pedidosSugestoes()` (app.js): ao escrever nome, artista ou álbum, mostra primeiro o que já está no site ("já no site · ouvir") e depois músicas da base pública MusicBrainz (`/ws/2/recording`, pesquisa Lucene com `palavra*`, sem chave, CORS aberto; ~1 pedido por segundo, por isso há espera de 550 ms). Filtra por quem **começa** pelas letras escritas em cada campo. Não gasta quota do Firestore.

## Modo leve no telemóvel (pedido do Miguel: "trava muito")
- `LEVE` (app.js) = ecrã ≤820 px ou tátil → `html.leve`. Nesse modo não corre o fundo a dançar (`fundoIniciar`), nem `calcularEnv`, e o CSS (fim do `estilo.css`) tira `backdrop-filter` dos cartões, desfoques grandes e animações do fundo. O vidro fica só no leitor e no menu. Não voltar a pôr desfoques/`backdrop-filter` em listas ou cartões no telemóvel.

## Letras automáticas (pedido do Miguel: letras enquanto se ouve)
- `carregarLetra(m)`: 1) Firestore `letras`, 2) `.lrc` ao lado do MP3, 3) `letraDaNet(m)` (LRCLIB, `lrclib.net/api/get` e `/search`, sem chave). Letra com tempos só se a duração bater (±4 s), senão só texto. O resultado vai para o Firestore (`nome: 'LRCLIB'`, 1 gravação por música, serve os dois); sem resultado fica registado 30 dias em `sintonia_sem_letra`.
- A frase que se está a cantar aparece no leitor no lugar do artista (`letraNaBarra`, `#b-art`). Ao abrir "A tocar" com letra sincronizada, abre logo no separador Letra (1.ª vez por música).

## Aba Amigos (pedido do Miguel; as salas estão aqui: a aba "Salas" foi retirada, `#/salas` redireciona para `#/amigos`, ver `salasHtml()`)
- `#/amigos` (`ROTAS.amigos`): um bloco por pessoa (sintonia em %, a ouvir agora, mistura, novidades, em comum) e as playlists dela com ▶ e ⋯ (`menuPlaylistAmiga`: ouvir, aleatório, a seguir, fila, guardar cópia, gostar de todas, juntar a uma minha, só as que ainda não tenho). As ações estão no fim do objeto `A` (`pl*`, `amigo*`).
- As playlists dos outros **nunca** aparecem na Biblioteca nem no Início do Miguel (ele pediu): só entram na biblioteca dele se ele carregar em "Guardar cópia". Veem-se na aba Amigos.

## Início com a música a tocar + fundo líquido (pedidos do Miguel)
- Início: com música carregada o carrossel dá lugar a `agoraHtml` (capa, título, 4 linhas de letra com a atual em destaque, controlos). Atualiza-se em `seguirLetra` (`agoraAtualizar`) e na mudança de música/play (`agoraRedesenhar`, que só chama `rota()` uma vez, ao passar do carrossel ao "a tocar").
- Fundo: SEM clarões de brilho. Os valores `--g/--m/--a/--b` passam por um filtro suave em `fundoLoop` (`AMB.sg…`, k = 3.2/s) e o CSS deforma o `border-radius`/escala/posição das 3 luzes (efeito líquido). O brilho (`opacity`) é fixo.
- Fundo líquido (atual): `fundoDesenhar` desenha 6 bolhas macias (metabolas, `LQ`) num canvas 160×90 esticado e desfocado pelo CSS; as batidas dão-lhes um empurrão e os graves fazem-nas inchar. As 3 luzes (`b`) ficam só como ambiente lento, sem seguir o som. Desligado no telemóvel (`html.leve`) e com "reduzir movimento".

## Música sugerida no Início + fundo líquido de ecrã inteiro (pedidos do Miguel, 15/12/2026)
- O carrossel do Início já não é "Continua a ouvir": é **Música sugerida** (`sugeridas()` em app.js): compara cada música com as últimas 8 ouvidas (`EU.recentes`, as mais recentes pesam mais) por energia, brilho do som, ritmo, artista/álbum; dá um pouco de bónus a gostos e a músicas nunca ouvidas; exclui as 6 últimas e limita 3 por artista. Sem histórico, mostra "Começa por aqui" (músicas do dia).
- Energia/brilho/ritmo vêm de `analise.json` (feito por `scripts/catalogo.mjs` com o ffmpeg; guarda por ficheiro+tamanho, só analisa o que é novo) e entram em `musicas.json` no campo `an` {r volume dB, x ataques/s, b bpm, h brilho}. Correr `npm run catalogo` localmente e **fazer commit do `analise.json`** quando entram músicas.
- Bug resolvido: faltava fechar a `<div class="agora">`, por isso o carrossel ficava dentro do bloco e desaparecia ao carregar em Esconder/Mostrar letra.
- Fundo: `fundoDesenhar` agora é um campo líquido que ocupa o ecrã todo (160×90 esticado e desfocado) pintado com a **paleta da capa** (`paletaDe`, k-médias, cada cor com a sua proporção; `lqPaleta` faz a transição entre músicas). Graves/batidas só aumentam ondulação e velocidade, devagar. Sem bolhas.
- Atualização forçada: o workflow acrescenta `?v=<commit>` a `estilo.css`, `app.js` e `config.js` no `index.html` publicado, para o navegador não mostrar versões antigas (o Miguel já teve "não está atualizado"). Não mudar as linhas `href="estilo.css"`/`src="app.js"` do `index.html` sem acertar o `sed` do workflow.
- `fundoDesenhar` está otimizado (~1 ms por imagem): termos por linha/coluna calculados uma vez e sigmoide em tabela.
- Logótipo (pedido do Miguel, 15/12/2026): dois círculos que se encontram (laranja e coral, com o centro creme) = duas pessoas em sintonia. Ícone da app em `icone.svg` (+ `icone-180.png`/`icone-512.png`, gerados a partir do SVG); na barra lateral e no ecrã de entrada é o `.marca i` com o mesmo desenho em SVG dentro do CSS (fim do `estilo.css`); `marca.svg` é só a cópia solta desse desenho.

## Painel lateral "A ouvir agora" (pedido do Miguel, 15/12/2026: ver o que a Clara ouve em tempo real)
- Item "A ouvir" no menu da esquerda (e no menu de baixo no telemóvel; classe `.malta-nav`; o botão flutuante `#malta-bt` está escondido) abre o painel `#malta` (código `maltaMontar/maltaDesenhar/maltaPoll`, antes do despachante de cliques em app.js). Mostra, por pessoa: a ouvir / em pausa / visto há X, capa, título, barra de progresso que anda sozinha e botão "Ouvir com …" (entra na mesma altura da música; se estiver numa sala, entra na sala). Fica aberto/fechado como o Miguel deixou (`sintonia_malta_aberto`).
- Cada pessoa grava no perfil `EU.agora = {id, ts, tocando, pos, sala}` (`marcarAgora`: ao tocar, pausar, mudar de música, saltar no tempo e de 90 s em 90 s a tocar). Gravação imediata (`guardarEu(true)`).
- **Leituras:** só com o painel aberto E o separador visível, lê o perfil dos outros (1 leitura cada): de 10 em 10 s se alguém está a ouvir, 20 s se está em pausa, 30 s se está desligado. Painel fechado ou separador escondido = 0 leituras. Com 2 pessoas e o painel aberto 10 h por dia dá ≤ 3 600 leituras (limite grátis: 50 000). Não encurtar estes intervalos sem refazer a conta.
- "Tocando" há mais de 4 min sem sinal conta como desligado; em pausa há mais de 30 min também.

## Playlists inteligentes no Início e ícones (pedido do Miguel, 15/12/2026)
- Sem emojis nos atalhos do Início: ícones de linha em `PATHS` (`brilho`, `fones`, `alvo`, `gota`, `lua`, `sol`, `raio`, `hoje`). Não voltar a pôr emojis na interface.
- "Para ouvir hoje" tem botões de estado de espírito (`HUMORES`, `humorIds`, `humorHtml`, ação `A.humor`): Para hoje, Para dançar, Saudade e tristeza, Românticas, Calma, Sol e verão. Cada uma junta a energia/brilho medidos (`SOM`, de `analise.json`) com temas escolhidos à mão em `TEMAS` (danca, triste, amor, sol; ids das músicas). **Quando entram músicas novas, acrescentar os ids a `TEMAS`** (sem tema, só contam pela energia). Não gasta leituras do Firestore.
- Cada playlist inteligente aparece com cabeçalho ("Playlist automática", descrição, nº de músicas e duração, Ouvir tudo / Aleatório) e lista numerada. O botão do altifalante riscado (`A.humorSalta`) silencia uma música nessa playlist: fica a cinzento e é saltada ao tocar; guarda-se só no aparelho (`sintonia_hum_salta`, sem Firestore).
- **Nível de energia à mão:** `NIVEL` (app.js, 1 calma … 5 para dançar) manda nas playlists: "Para dançar" só 4–5, "Calma" só 1–2, "Saudade" e "Românticas" nunca acima de 3. A energia medida só desempata. **Ao entrar música nova, acrescentar o id a `NIVEL` e a `TEMAS`** (sem nível conta como 3).
- `TAGS` (app.js) tem os temas de cada música, tirados da **leitura das letras** (15/12/2026, via LRCLIB no navegador, só para análise, nada copiado): saudade, dor, declaracao, desejo, casal, encanto, esperanca, pensar, praia, humor, festa, es. `HUMORES` tem 14 playlists (Para hoje, Para dançar, Saudade e ausência, Coração partido, Declarações de amor, Desejo e sedução, A dois, Primeiro olhar, Fé e esperança, Para pensar na vida, Sol mar e verão, Calma, Com sorriso, Em espanhol). Cada linha mostra os temas da música (`temasTxt`). **Música nova: acrescentar o id a `TAGS` e a `NIVEL`.** Nunca guardar letras no repositório.

## Armazéns de músicas (outros repositórios, pedido do Miguel, 15/12/2026)
- O GitHub Pages grátis dá 1 GB por site (~230 músicas). Mais músicas vão para repositórios só de música: `armazens.json` lista-os (hoje: `sintonia-musicas-2`, site https://miguelcorreia97.github.io/sintonia-musicas-2/, Pages ligado a main/root pelo Miguel). Cada um tem uma pasta `musicas/` (MP3 + `.jpg`/`.lrc` com o mesmo nome), como este.
- O workflow clona cada armazém para `armazens/<nome>/` e `scripts/catalogo.mjs` junta-o ao `musicas.json`: o MP3 fica no endereço do armazém (`f` com URL completo), as capas pequenas são copiadas para `capas/`. A análise de som é guardada em `analise.json` com a chave `<nome>/<ficheiro>`: correr `npm run catalogo` com o armazém clonado em `armazens/` e fazer commit do `analise.json`.
- Para o leitor, as músicas externas têm `audio.crossOrigin='anonymous'` (`fonteAudio`), senão o analisador do som deixa-as mudas. O github.io envia CORS aberto.
- Quando se juntam músicas a um armazém, o site principal só se refaz com um push ao `main` deste repositório (ex.: commit do `analise.json`). Músicas novas: pôr a 128 kbps. Quando o armazém ficar perto de 230 músicas, criar outro e acrescentá-lo a `armazens.json`.

## Músicas adicionadas a 15/12/2026
- O site tem 127 músicas: 67 em `musicas/` e 60 no armazém `sintonia-musicas-2` (ficheiros com o id no nome, 128 kbps, etiquetas só de título e artista, sem capas por agora). Cada música nova já tem entrada em `TAGS` (menos instrumentais) e `NIVEL`.
- As playlists da Clara juntam as músicas pelo título + 1.º artista (`idsDaPlaylist`, que agora ignora parênteses). Por isso o título e o artista do MP3 têm de coincidir com a lista dela. `perfis-iniciais.json` já tem as encontradas em `musicas`; restam 81 em `faltam`.

## Bingo musical (pedido do Miguel, 15/12/2026; substitui o Supertrunfo, que foi retirado)
- Jogos → "Bingo musical" (`#/bingo`, código `BG_*`/`bg*` em app.js). **Não toca música** (pedido do Miguel: nos jogos só efeitos sonoros, `sfx()`; a música que estava a tocar continua). Cartela 3x3 de capas; a cada 10 s é chamada uma música (título e artista em texto) e toca-se na capa dela. Acertar +2, enganar -1; linha e bingo contam pelo tempo. Capas repetidas só entram uma vez (`bgPool`).
- Tudo sai da semente (igual nos dois aparelhos). Contra o computador é local. A dois: docs `bingo/<CODE>` e `bingo/<CODE>-c` só para o código, o lobby (lê a cada 2,5 s até entrar) e o resultado final (lê a cada 3 s até aparecer, máx. 60 vezes). Sem leituras durante o jogo. Resultado em `EU.bingo {v,j}`.

## Foto de perfil = capa de música (pedido do Miguel, 15/12/2026)
- `avatar()` mostra a capa escolhida (`perfil.capaId`) num quadrado arredondado (`.av`, border-radius 24 %); sem capa mostra a inicial do nome (sem emojis). Escolha no ecrã de entrada/editar perfil (`.capas-av`, ação `entCapa`). `capaId` também vai nas mensagens/sala.
- Capas geradas (sem imagem no MP3): o nome do artista é reduzido para caber no quadrado no telemóvel (`capa()`).

## Guerra musical e cartela do outro no Bingo (pedidos do Miguel, 15/12/2026)
- Jogos → "Guerra musical" (`#/trunfo`, `TR_*`/`tr*`): como a Guerra das cartas, 12 cartas cada, os dois viram a carta de cima e a característica (energia, ritmo, brilho, impacto, duração) sai da semente; mais alto leva as cartas da mesa, quase iguais (4 %) = guerra (2 cartas viradas). Só efeitos sonoros, sem tocar músicas. Sem leituras durante o jogo (só lobby). Recuperado depois de o Miguel pedir "falta o jogo da guerra".
- Bingo: mostra a cartela do outro (`bgMini`): do computador (marca ao seu ritmo, `bgPcSim.t`) ou da outra pessoa (docs `bingo/<CODE>-hm` / `-cm` com as marcas; lê a cada 3 s, 8 s com o separador escondido, só durante o jogo: ~60 leituras por jogo).

## Guerra musical v2 e Bingo com roda (pedidos do Miguel, 15/12/2026)
- Guerra musical: cartas à vista. Cada música tem uma **nota 1-10 (empate = notas iguais, para haver guerras com frequência)** (`trNota`: energia, ritmo, brilho, impacto e duração normalizados, ordenados por percentil). Mão de 3 cartas, escolhes qual jogar, nota mais alta leva as duas; notas iguais = guerra (cada um joga outra carta, quem ganhar leva tudo). `trSim(A,B,ea,eb)` repete o jogo todo a partir da semente e das cartas jogadas. A dois: jogadas em `trunfo/<CODE>-hj`/`-cj`, só se lê o do outro enquanto se espera (2,5 s). Animações: mão em leque, carta que voa para a mesa, virar, varrer para o vencedor. Só efeitos sonoros.
- Bingo: nomes por baixo das capas; antes de cada música há a roda do sorteio (`bgRoda`, 2,4 s, `BG_SPIN`): só vale tocar na capa depois do sorteio. Cartela do outro ao lado no ecrã grande.

## Bingo: regras novas (pedido do Miguel, 15/12/2026)
- Cada jogo tem 30 músicas (`BG_N`) em ordem aleatória, uma a cada 5 s (`BG_SLOT`, roda do sorteio 1,3 s = `BG_SPIN`); só se pode marcar a capa da música que está a ser chamada (depois do sorteio). Se passar, só volta na 2.ª volta (as mesmas 30 voltam a passar, `BG_CH` = 60 chamadas). Acertar +2, enganar -1. Ganha quem fizer primeiro o bingo (9 capas); a linha e os pontos desempatam. O jogo acaba quando alguém faz bingo (o computador está simulado em `bgPcSim`, acerta ~65 %; a dois, quem vê o outro com 9 marcas também acaba) ou ao fim das 60.

## Introdução, suspense e Guerra com 15 cartas (pedidos do Miguel, 15/12/2026)
- Os dois jogos abrem numa **introdução** com as regras (`BG_REGRAS`, `TR_REGRAS`, `introHtml`) e o botão "Começar agora". A dois, `prontoEnviar` grava `<CODE>-hp`/`-cp` e só começa quando os dois carregaram (contagem 3,5 s a partir da hora do servidor, `G.T`). Leituras só enquanto se espera (1 por 1,2 s).
- **Bingo, suspense:** quando falta 1-2 músicas para o bingo (ou 1 para a linha) a alguém (`bgFalta`), a próxima chamada tem pausa com aviso (`BG_P`, 2,8 s) e roda lenta (`BG_SPS`, 8 s, abranda de forma gradual e os tics acompanham as capas); no máximo 1 em cada 3 chamadas. A roda mostra as capas que faltam logo antes da sorteada (quase saiu). O anfitrião/computador decide (`bgDecidir`) e grava a lista em `bingo/<CODE>-sp`; o convidado lê-a 2 vezes por música (`bgLerSp`). Linha do tempo: `BG.ini[i]` (segundos desde `BG.t0`, hora do servidor), por isso os dois veem a mesma música ao mesmo tempo. O computador joga em tempo real (`bgPcMarca`, acerta ~65 %).
- **Guerra:** 15 cartas cada (`TR_N`), todas à vista (ordenadas por nota). O que se ganha vai para o baralho virado (`ba`); só quando a mão acaba se apanha (`enche` em `trSim`). Sem limite de jogadas: acaba quando alguém fica sem cartas. Empate: sai uma carta aleatória do baralho de cada um (semente `emp`+jogada) para a mesa e quem ganhar a ronda seguinte leva tudo.
- **Notas da Guerra = as do Meu Álbum** (pedido do Miguel, 15/12/2026): `NOTAS_MA` (app.js) tem [legado, letra, som, vibe, energia] de cada música, copiado do `EVAL` do repositório meu.album, ligado por título+artista. A nota é a média das 4 primeiras com 1 casa decimal (`trNota`). Só 92 das músicas estão lá, e só essas entram na Guerra (`trPool`). **Música nova: se existir no Meu Álbum, acrescentar o id a `NOTAS_MA`.**

## Wrapped renovado (pedido do Miguel, 15/12/2026)
- `montarWrapped` (app.js) tem slides **individuais** (minutos e álbuns equivalentes, coleção com anel, música do ano em vinil, top 5, artista, tema/energia, gostos e jogos) e **do grupo** (totais, top 5, artista, quem ouve mais em barras, música de cada um, sintonia em anéis, música que vos une, ambiente do grupo, prémios, fim com confete). Cada slide tem `bg`, `dur` e `fx` (`HFX`: eq, ondas, pulsos, brilhos, coracoes, confete). Números com `data-contar` (+ `data-atraso`) sobem sozinhos; barras, anéis e medidor animam por CSS (fim do `estilo.css`). Sem leituras extra: usa só os perfis já carregados. Respeita `prefers-reduced-motion`.
- Wrapped: o fundo de cada slide é o **fundo líquido desfocado** (`lqNovo`/`lqPintar`, o mesmo desenho do `#ambiente`, num `<canvas id="h-liq">` próprio), com as cores do slide ou da capa (`hPaleta`, `paletaDe`) a passar devagar de um slide para o seguinte. Corre mesmo no telemóvel (é curto); pára com "reduzir movimento".

## Telemóvel igual ao computador (pedido do Miguel, 16/12/2026)
- O fundo líquido (`fundoDesenhar`, paleta da capa) corre também no telemóvel: já não há `LEVE` em `fundoIniciar`/`paletaDe` nem regras `html.leve #ambiente` a esconder o canvas. Se voltar a "travar", reduzir a resolução do canvas em vez de o desligar.
- Listas: `.hum-lista` usa `minmax(0,1fr)` e `.linha`/`.info` têm `min-width:0`, para o texto cortar com "…" e o coração/duração/⋯ ficarem sempre visíveis.

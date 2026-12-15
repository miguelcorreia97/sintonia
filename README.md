# Sintonia

O "Spotify" privado do Miguel e dos amigos: ouvir música, ouvir **juntos em tempo real** em salas com chat e reações,
playlists colaborativas, letras sincronizadas, quiz "adivinha a música" e um Wrapped do grupo.

Site: https://miguelcorreia97.github.io/sintonia/

## Como pôr músicas novas
1. No GitHub, abre a pasta `musicas/` → **Add file → Upload files** e arrasta os MP3.
2. Carrega em **Commit changes**. Em 1 a 2 minutos o site atualiza sozinho.

O título, o artista, o álbum e a capa vêm das etiquetas do próprio MP3 (as que aparecem no iTunes/Música).
Se um ficheiro não tiver etiquetas, o nome do ficheiro passa a ser o título.

Extras opcionais, com **o mesmo nome do MP3**:
- `nome-da-musica.lrc` → letra sincronizada (formato LRC, `[00:12.50]Uma linha`).
- `nome-da-musica.jpg` → capa (substitui a que vem dentro do MP3).

## Quando é que um álbum aparece
O site só mostra **músicas soltas**. Um álbum só aparece (no início, na Biblioteca e nas páginas dos artistas)
quando estão cá **todas as faixas**. Para isso, cada MP3 tem de ter nas etiquetas o número da faixa e o total
(por exemplo "faixa 3 de 12", que se preenche no Música/iTunes em Obter informações → Opções). Se tiveres as 12 faixas
numeradas de 1 a 12, o álbum aparece sozinho. Se faltar uma, não aparece.

Também dá para escrever e sincronizar letras dentro do site (ecrã "A tocar" → Letra → Escrever e sincronizar);
ficam guardadas para toda a gente.

## Ligar o GitHub Pages (só uma vez)
Settings → Pages → em **Source** escolhe **GitHub Actions**.

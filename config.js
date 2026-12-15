// Configuração da Sintonia.
// Os dados partilhados (perfis, playlists, salas, letras) ficam no Firestore do projeto do Meu Álbum,
// em coleções próprias que começam por "sintonia_", por isso não se misturam com o jogo.
window.SINTONIA_CONFIG = {
  firestore: {
    projeto: 'meualbum-ace50',
    chave: 'AIzaSyBrqsIqD9SF4QWkLrRb94TaWvvmMTkCgd4',
  },
  prefixo: 'sintonia_',
};

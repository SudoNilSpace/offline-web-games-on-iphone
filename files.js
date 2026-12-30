// Shared by the page and the service worker. Bump VERSION on every change,
// or phones that already saved the app will keep the old copy.
self.VERSION = '2';
self.CACHE = 'roadtrip-v' + self.VERSION;
self.FILES = ['./', 'index.html', 'style.css', 'files.js', 'app.js', 'manifest.webmanifest',
  'icon-180.png', 'icon-512.png',
  'games/2048.js', 'games/sudoku.js', 'games/minesweeper.js', 'games/solitaire.js',
  'games/blocks.js', 'games/snake.js', 'games/duel.js', 'games/chess.js',
  'games/checkers.js', 'games/four.js', 'games/reversi.js', 'games/dots.js',
  'games/mancala.js', 'games/seabattle.js', 'games/wordguess.js', 'games/wordsearch.js', 'games/colorsort.js'];

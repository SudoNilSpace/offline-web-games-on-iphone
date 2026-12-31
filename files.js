// Shared by the page and the service worker. Bump VERSION on every change,
// or phones that already saved the app will keep the old copy.
self.VERSION = '5';
self.CACHE = 'roadtrip-v' + self.VERSION;
self.FILES = ['./', 'index.html', 'style.css', 'files.js', 'app.js', 'sound.js', 'manifest.webmanifest',
  'icon-180.png', 'icon-512.png',
  'games/2048.js', 'games/sudoku.js', 'games/minesweeper.js', 'games/solitaire.js',
  'games/blocks.js', 'games/snake.js', 'games/duel.js', 'games/chess.js',
  'games/checkers.js', 'games/four.js', 'games/reversi.js', 'games/dots.js',
  'games/mancala.js', 'games/seabattle.js', 'games/wordguess.js', 'games/wordsearch.js', 'games/colorsort.js', 'games/simon.js',
  'games/dungeon-core.js', 'games/dungeon-art.js', 'games/dungeon.js',
  'piano/songs.json', ...[27, 33, 39, 42, 45, 48, 51, 54, 57, 60, 63, 66, 69, 72, 75, 78, 81, 84, 90, 96, 102].map(n => 'piano/' + n + '.mp3')];

# Шахматный двор

Шахматы в браузере: 12 соперников, партия с коучем, разбор каждого хода. Пробная версия.

Работает без сборки: `index.html` открывается через любой веб-сервер. Партии и прогресс хранятся только в браузере игрока.

## Чужие части и их лицензии

- `engine/`: [Stockfish.js 19](https://github.com/nmrugg/stockfish.js), лёгкая сборка из пакета `stockfish` 19.0.2 без изменений, GPL-3.0. Исходный код там же и в [Stockfish](https://github.com/official-stockfish/Stockfish). Текст лицензии: `engine/LICENSE-stockfish.txt`.
- `js/chess.js`: chess.js 1.4.0, BSD-2-Clause, обёрнут в обычный скрипт. Текст: `licenses/chess.js.txt`.
- `fonts/`: Unbounded и Golos Text, SIL Open Font License. Тексты лежат рядом со шрифтами.

- Звуки: записи CC0, список в `licenses/sounds.txt`.
- Наборы фигур: «Классика» (Colin M.L. Burnett, GPL-2.0 или новее), «Книжные» (Armando Hernandez Marroquin, GPL-2.0 или новее) и «Стальные» (Maurizio Monge, MIT), подробнее в `licenses/pieces.txt`.
- Список дебютов: lichess-org/chess-openings, CC0. Русские названия свои.

Остальные рисунки, фигуры и реплики сделаны для этой игры.

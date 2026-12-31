# Шахматный двор

Исходники версии 1.2 для Android. Игра лежит в `app`, оболочка для телефона в `android`, собирает `android/build.sh`. Сервер оплаты в ветке main, папка `server`. Ключа подписи и паролей здесь нет.


## Чужие части и их лицензии

- `app/engine/`: [Stockfish.js 19](https://github.com/nmrugg/stockfish.js), лёгкая сборка из пакета `stockfish` 19.0.2 без изменений, GPL-3.0. Исходный код там же и в [Stockfish](https://github.com/official-stockfish/Stockfish). Текст лицензии: `app/engine/LICENSE-stockfish.txt`.
- `app/js/chess.js`: chess.js 1.4.0, BSD-2-Clause, обёрнут в обычный скрипт. Текст: `tools/pub/chess.js.txt`.
- `app/fonts/`: Unbounded и Golos Text, SIL Open Font License. Тексты лежат рядом со шрифтами.

- Звуки: записи CC0, список в `tools/pub/sounds.txt`.
- Наборы фигур: «Классика» (Colin M.L. Burnett, GPL-2.0 или новее), «Книжные» (Armando Hernandez Marroquin, GPL-2.0 или новее) и «Стальные» (Maurizio Monge, MIT), подробнее в `tools/pub/pieces.txt`.
- Список дебютов: lichess-org/chess-openings, CC0. Русские названия свои.

Остальные рисунки, фигуры и реплики сделаны для этой игры.

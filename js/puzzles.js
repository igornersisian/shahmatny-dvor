/* Задачи: позиция до хода соперника | его ход и решение | сложность | темы | чем кончается. Найдены движком в партиях соседей, решение в каждой одно. */
(globalThis.D = globalThis.D || {}).PUZ = `2b3k1/3q2p1/6Pr/P4n2/2PR1n1p/R1b5/4PK1P/8 b -|d7b5 d4d8 b5e8 d8e8|200|m2|
2B2bn1/1p2kppN/p1p5/2q4p/5P1P/P2p2P1/2NP4/2R1K1R1 w -|a3a4 c5g1|200|m1|
r1b2b1r/ppq1kp1p/2np1n2/2pQ1pB1/3P4/N1P4B/PP2P2P/R3K1NR b KQ|e7e8 g5f6|200|free|
7k/1Pp3r1/6p1/1p5p/1P4pP/6P1/1N6/2K4b b -|g7d7 b7b8q|200|promo end|
8/3k4/1P6/6B1/2p2p2/2Pn1p2/8/5K2 b -|d7e6 b6b7|250|combo end|e6f5 b7b8q f5g5 b8b5
rnb1kb1r/pp1q1ppp/3p4/3Pp3/2p1P3/P1Q2PnP/1PP3P1/RNBK1BNR w kq|g1e2 g3h1|300|free|c3e3 b7b5 e3g1 f8e7 g1h1 e8g8
1r1qkbr1/2pnpppQ/p2p3n/1p1b2Bp/3PP3/P4N1P/1PP2PP1/R3KB1R w KQ|g5h6 d7f6|350|combo|e4d5 f6h7
r1bqkbnr/1p1p1ppp/p3p3/n1p5/2N5/2P3PN/PP1PPP1P/R1BQKB1R w KQkq|d2d4 a5c4|400|free|
n3k2r/8/2n5/1B1P1p1P/Qb2Ppp1/4N3/2p5/4K3 w -|e1e2 c2c1q b5c6 e8f7|400|promo sac|a4a7 b4e7 e3f5 f4f3
rnbqk1nr/ppppbppp/8/8/4pP1P/2N5/PPPPP1P1/R1BQKBNR w KQkq|h4h5 e7h4 h1h4 d8h4 g2g3 h4g3|450|m3|
3Q4/2p5/3kP2r/1r3p2/5N2/7p/2R5/2B1K2R b K|d6e5 c2e2|450|m1|
5k1r/5ppp/1pb1p2n/p3P2P/P5P1/2RrR3/4KP1N/1q3B2 w -|c3c6 b1d1|600|m1|
2b1k2r/4np2/6p1/N2pN2p/1P1n3P/5PP1/1r2B2R/2R1K3 b -|c8e6 e2b5 d4b5 h2b2|650|sac|
1r2k2r/1pq5/pP2P2b/4Pp2/P5b1/3Q2Pp/NBP1P2P/R3KB1R b K|c7b6 d3d7 e8f8 d7f7|650|m2|
r1bqkb1r/1pp2pp1/p1n2n2/3p2B1/4p1P1/P2P1N2/1PP1PP2/RN1QKBR1 w Qkq|e2e3 e4f3|650|free|d1f3 c8e6
rnbqk1nr/pp1pp2p/5p1b/6p1/2B1P3/2N5/PPP2PPP/R1BQK1NR b KQkq|b8c6 d1h5 e8f8 h5f7|650|m2|
6k1/4r3/5Q2/p6P/P1P5/4p1PK/5p2/8 b -|f2f1q f6f1 e3e2 f1e1|650|combo end|
1r1qbrk1/1p2n3/1N2p1p1/p3P1Pp/P1P2p1P/P4R2/4BBP1/2Q1K3 b -|e7d5 c4d5|650|free|e6d5 f3d3
r1b1k2r/1p1q1p2/1n1p1b1p/1NpP2p1/4Pp1P/2PQ4/PP2BPP1/R1B1K2R w KQk|b2b4 c5c4|700|combo|d3f3 d7b5 h4g5 h6g5 h1h8 f6h8
r1b1k2r/3p4/p1n5/1pb1p1pp/2P1BPP1/PP1p1N1q/3P3P/R1BQK2R w kq|f3g5 h3h4 e1f1 h4f2|700|m2|
rnb1kb1r/p2pq1pp/1p2pp2/2p2P1Q/2P1P3/PPNP3N/R5PP/2B1K2R b Kkq|e8d8 h3g5 f6g5 c1g5|800|sac|d7d6 g5e7 f8e7 e1g1
1r2k3/3q4/1BQPp1p1/pP2P1Pp/7P/P5p1/8/5K2 w -|a3a4 d7c6|800|combo end|b5c6 b8b6
r1bqkb1r/1p2pppp/n1p2n2/p3P3/8/5P2/PPP1N1PP/R1BQKBNR b KQkq|c8d7 e5f6|800|free|e7f6 e2c3
rnb2r2/pp3p1p/7p/1k1pp2R/4P3/R1PpQ3/1P3PN1/2B1KB2 b -|b8c6 f1d3|800|m1|
r3kbnr/5ppp/bpp2q2/8/pP3p2/2P1PP1P/1P1BB1P1/RN1QK2R w KQkq|d1a4 f6h4 e1f1 a6e2 f1e2 a8a4|900|combo|a1a4 h4d8
3qk1nr/p2bbp2/6p1/4Q3/4P2p/8/PPP2PPP/RNB1K2R w KQk|e1d1 d7g4 d1e1 d8d1|900|m2|
1nb1k1r1/r1ppq3/2n3p1/p1P2p1p/4p2P/P3P1PR/1BP1NP2/1R1QKB2 b -|e7c5 b2d4 c6d4 e3d4|900|combo|c5a3 b1b8
rq2kr2/1bpn2pp/1P6/N2np2P/Q2p4/1P1P4/P3PPP1/R1B1KBN1 w Qq|g1f3 c7b6|900|combo|c1d2 b6a5 a1c1 b8d6
r1bqk1nr/pppp1ppp/2n5/4b3/4PP2/8/PPP1N1PP/RNBQKB1R b KQkq|h7h5 f4e5|900|free|d8h4 e2g3
r1bqkb1r/pp1nnppp/2p5/3p2N1/2P1P3/6P1/PPQ1PP1P/RNB1KB1R b KQkq|f7f6 g5e6|950|combo|d8b6 c4c5 d7c5 e6c5
rn5r/1b1p1k2/1P1b4/p2N4/P1P5/4P3/1P1R2Bp/4K2R b K|f7e8 d5f6 e8e7 g2b7|950|combo|d6g3 e1e2
3rkr2/1b6/Pb1p2pP/6n1/4p3/3n1p1R/4Pq1K/8 w -|h2h1 f2g2|950|m1|
r3q2r/1ppb2b1/2np1kp1/p3p2p/P6P/1P2P3/1BPPQ1PR/1RNK1B2 w -|b1a1 d7g4|950|pin|h2h3 g4e2 c1e2 f6e7
1nb1k1nr/rppp3p/p4pp1/4p3/1bPP4/7N/PB2PPPP/RN2KB1R w KQk|b1c3 e5d4|1100|combo|a1c1 d4c3 b2c3 b4c3 c1c3 b7b5
8/2p2kr1/r1BP2pn/7p/P1PP3P/1Kp3P1/8/4R3 b -|c3c2 d6d7 g7g8 c6d5 f7f6 d5g8|1100|combo|a6d6 g8d5
5kn1/8/8/1Pq2pB1/2p1p3/2Pn3Q/3N4/4K3 w -|e1e2 c5f2 e2d1 f2e1 d1c2 e1c1|1100|m3|
r4r1k/1p1n3R/2q1b1n1/p1N1P2p/PP1p4/3B2Qp/2P3P1/3R2K1 b -|h8h7 g3g6 h7h8 g6h7|1250|m2|
1r2k3/8/p1p3pP/1p2p1P1/1Pn1b3/1KP5/8/r7 w -|h6h7 a1a3|1250|m1 end|
rnbqk1nr/p2pbppp/2p5/1p2p2P/N7/PP6/2PPPPP1/R1BQKBNR w KQkq|c1b2 b5a4|1300|free|b2e5 g8f6
8/5k2/7Q/1Pq2pB1/2p1p3/2Pn4/3NK3/8 w -|b5b6 c5f2 e2d1 f2e1 d1c2 e1c1|1450|m3|
rn2kb1r/pppqpp2/3p2pn/3P1b1p/5P2/N6P/PPPNP1P1/R1BQKB1R b KQkq|b8a6 e2e4|1450|combo|a6c5 e4f5 h6f5 d1f3
2r1k3/3rRpP1/1p6/p1pN4/B1P3PK/P2P4/1P6/R4n2 b -|e8d8 g7g8q|1500|m1 promo|
r1b1kr2/3p4/p7/npbB2q1/2P3Q1/PP3p1P/3P2K1/R1B4R w -|g2h2 g5e5 g4g3 e5e2 g3f2 e2f2|1650|m3|
r4rk1/1p1n1Rb1/4b1n1/p1NqP2p/PP1p4/3B2Qp/2P3P1/3R2K1 b -|d5c6 f7g7 g8h8 g7h7 h8h7 g3g6 h7h8 g6h7|2050|m3 sac|
B2k4/8/8/p7/P2n1q1p/1P3p1P/3P2rP/7K w -|a8e4 f4h2|2250|m1 end|`;

/* Задачи: позиция до хода соперника | его ход и решение | сложность | темы. Найдены движком в партиях соседей, решение в каждой одно. */
(globalThis.D = globalThis.D || {}).PUZ = `2b3k1/3q2p1/6Pr/P4n2/2PR1n1p/R1b5/4PK1P/8 b -|d7b5 d4d8 b5e8 d8e8|200|m2
2B2bn1/1p2kppN/p1p5/2q4p/5P1P/P2p2P1/2NP4/2R1K1R1 w -|a3a4 c5g1|200|m1
7k/1Pp3r1/6p1/1p5p/1P4pP/6P1/1N6/2K4b b -|g7d7 b7b8q|200|promo end
8/3k4/1P6/6B1/2p2p2/2Pn1p2/8/5K2 b -|d7e6 b6b7|250|combo end
3rk3/1p3pr1/p1n5/4p2R/4P3/1BPP1P2/QR2KPq1/8 b -|c6d4 c3d4|250|free
1r1qkbr1/2pnpppQ/p2p3n/1p1b2Bp/3PP3/P4N1P/1PP2PP1/R3KB1R w KQ|g5h6 d7f6|350|combo
1r1qkbnr/ppp1ppp1/3p4/6Bp/2Pn1Nb1/3P1PP1/PP2P2P/RN1QKB1R b KQk|b7b5 f3g4|350|free
r1bqkbnr/1p1p1ppp/p3p3/n1p5/2N5/2P3PN/PP1PPP1P/R1BQKB1R w KQkq|d2d4 a5c4|400|free
n3k2r/8/2n5/1B1P1p1P/Qb2Ppp1/4N3/2p5/4K3 w -|e1e2 c2c1q b5c6 e8f7|400|promo sac
r2qkbnr/pp1nppp1/2p5/7p/3p1PbP/BP6/P1PPPNP1/RN1QKB1R w KQkq|e2e4 g4d1|450|free
rnbqk1nr/ppppbppp/8/8/4pP1P/2N5/PPPPP1P1/R1BQKBNR w KQkq|h4h5 e7h4 h1h4 d8h4 g2g3 h4g3|450|m3
5b2/kb2N1r1/2p5/2p5/p5rP/P3p3/1P1R1pnK/8 w -|b2b3 g4h4|500|m1
3r4/1b5q/r5k1/3p1pp1/p6p/Pp1P1P1P/1B1Q2PR/NN1K1B2 w -|a1c2 b3c2|500|free
5k1r/5ppp/1pb1p2n/p3P2P/P5P1/2RrR3/4KP1N/1q3B2 w -|c3c6 b1d1|600|m1
2b1k2r/4np2/6p1/N2pN2p/1P1n3P/5PP1/1r2B2R/2R1K3 b -|c8e6 e2b5 d4b5 h2b2|650|sac
1r2k2r/1pq5/pP2P2b/4Pp2/P5b1/3Q2Pp/NBP1P2P/R3KB1R b K|c7b6 d3d7 e8f8 d7f7|650|m2
6k1/4r3/5Q2/p6P/P1P5/4p1PK/5p2/8 b -|f2f1q f6f1 e3e2 f1e1|650|combo end
r1b1k2r/1p1q1p2/1n1p1b1p/1NpP2p1/4Pp1P/2PQ4/PP2BPP1/R1B1K2R w KQk|b2b4 c5c4|700|combo
r1b1k2r/3p4/p1n5/1pb1p1pp/2P1BPP1/PP1p1N1q/3P3P/R1BQK2R w kq|f3g5 h3h4 e1f1 h4f2|700|m2
3rk1r1/pp3p2/2n3q1/4p2p/4P3/1B1P1P2/1RP2P2/Q4K1R w -|f1e2 c6d4|700|combo
r1b1kb1r/pppnq1p1/6np/3p1p2/1P2p3/P1PP1NP1/4PPBP/RNBQK1R1 w Qkq|c1e3 e4f3|800|free
rnb1kb1r/p2pq1pp/1p2pp2/2p2P1Q/2P1P3/PPNP3N/R5PP/2B1K2R b Kkq|e8d8 h3g5 f6g5 c1g5|800|sac
3k1b2/3r4/bpp2p2/p5p1/P3P2B/1P2KP1P/N3R3/7n w -|a2b4 f8c5|800|m1
1r2k3/3q4/1BQPp1p1/pP2P1Pp/7P/P5p1/8/5K2 w -|a3a4 d7c6|800|free end
1nb1k1r1/r1ppq3/2n3p1/p1P2p1p/4p2P/P3P1PR/1BP1NP2/1R1QKB2 b -|e7c5 b2d4 c6d4 e3d4|900|combo
rq2kr2/1bpn2pp/1P6/N2np2P/Q2p4/1P1P4/P3PPP1/R1B1KBN1 w Qq|g1f3 c7b6|900|combo
rn5r/1b1p1k2/1P1b4/p2N4/P1P5/4P3/1P1R2Bp/4K2R b K|f7e8 d5f6 e8e7 g2b7|950|combo
3B4/1pQ3kB/8/1P1p4/1nP2pP1/3PpK2/8/4RR2 b -|g7f8 c7e7|1050|m1
1nb1k1nr/rppp3p/p4pp1/4p3/1bPP4/7N/PB2PPPP/RN2KB1R w KQk|b1c3 e5d4|1100|combo
5kn1/8/8/1Pq2pB1/2p1p3/2Pn3Q/3N4/4K3 w -|e1e2 c5f2 e2d1 f2e1 d1c2 e1c1|1100|m3
r4r1k/1p1n3R/2q1b1n1/p1N1P2p/PP1p4/3B2Qp/2P3P1/3R2K1 b -|h8h7 g3g6 h7h8 g6h7|1250|m2
8/p3R3/8/k2Q1p1p/8/P1b2P1b/5P2/2R3K1 b -|a5a6 e7e6|1250|m1
rnbqk1nr/p2pbppp/2p5/1p2p2P/N7/PP6/2PPPPP1/R1BQKBNR w KQkq|c1b2 b5a4|1300|free
8/5k2/7Q/1Pq2pB1/2p1p3/2Pn4/3NK3/8 w -|b5b6 c5f2 e2d1 f2e1 d1c2 e1c1|1450|m3
rn2kb1r/pppqpp2/3p2pn/3P1b1p/5P2/N6P/PPPNP1P1/R1BQKB1R b KQkq|b8a6 e2e4|1450|combo
r1b1kr2/3p4/p7/npbB2q1/2P3Q1/PP3p1P/3P2K1/R1B4R w -|g2h2 g5e5 g4g3 e5e2 g3f2 e2f2|1650|m3
1R1Q1B2/8/pN2k3/P3p2Q/5p1p/2K2B2/1P4P1/R7 b -|e5e4 d8e7|1700|m1
r4rk1/1p1n1Rb1/4b1n1/p1NqP2p/PP1p4/3B2Qp/2P3P1/3R2K1 b -|d5c6 f7g7 g8h8 g7h7 h8h7 g3g6 h7h8 g6h7|2050|m3 sac
8/2k5/8/P7/P2P1q1p/n4p1P/2r4P/6K1 w -|g1h1 f4h2|2350|m1 end`;

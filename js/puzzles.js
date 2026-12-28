/* Задачи: позиция до хода соперника | его ход и решение | сложность | темы | чем кончается. Найдены движком в партиях соседей, решение в каждой одно. */
(globalThis.D = globalThis.D || {}).PUZ = `2b3k1/3q2p1/6Pr/P4n2/2PR1n1p/R1b5/4PK1P/8 b -|d7b5 d4d8 b5e8 d8e8|200|m2|
2B2bn1/1p2kppN/p1p5/2q4p/5P1P/P2p2P1/2NP4/2R1K1R1 w -|a3a4 c5g1|200|m1|
r1b2b1r/ppq1kp1p/2np1n2/2pQ1pB1/3P4/N1P4B/PP2P2P/R3K1NR b KQ|e7e8 g5f6|200|free|
7k/1Pp3r1/6p1/1p5p/1P4pP/6P1/1N6/2K4b b -|g7d7 b7b8q|200|promo end|
5k2/3q4/3p4/p2Q1P2/P1N3P1/1rb5/4KP2/1N6 w -|c4e5 b3b2 b1d2 c3e5|250|combo|d5a8 d7e8
8/3k4/1P6/6B1/2p2p2/2Pn1p2/8/5K2 b -|d7e6 b6b7|250|combo end|e6f5 b7b8q f5g5 b8b5
3rk3/1p3pr1/p1n5/4p2R/4P3/1BPP1P2/QR2KPq1/8 b -|c6d4 c3d4|250|free|e8f8 a2a5
rnq4r/1p2bp1p/5np1/pP1p1bN1/P1p2P1k/2P1P3/RQ2B1PP/2B1K1NR b K|f5e4 g2g3|300|m1|
1r1qkbr1/2pnpppQ/p2p3n/1p1b2Bp/3PP3/P4N1P/1PP2PP1/R3KB1R w KQ|g5h6 d7f6|350|combo|e4d5 f6h7
1r1qkbnr/ppp1ppp1/3p4/6Bp/2Pn1Nb1/3P1PP1/PP2P2P/RN1QKB1R b KQk|b7b5 f3g4|350|free|h5g4 f1g2
n3k2r/8/2n5/1B1P1p1P/Qb2Ppp1/4N3/2p5/4K3 w -|e1e2 c2c1q b5c6 e8f7|400|promo sac|a4a7 b4e7 e3f5 f4f3
8/1p6/2nn2q1/5bk1/1pPB1R1p/7P/P7/3KQ3 b -|f5c2 d1c1 g5f4 e1f2 f4e4 f2c2 e4d4 c2g6|450|sac|d6c4 g6h7
3rn3/4rppk/1p4bp/pNpp1q2/P4P1P/1PPPP3/R2Q1PR1/4KB2 w -|b5d4 c5d4|450|free|c3d4 f5f4
4rb2/2rk4/3n4/5P2/1p5R/5NPB/1Bb2n2/2R3K1 w -|h4b4 f2h3|450|free|g1g2 d6c4 c1c2 f8b4 g2h3 e8e3
rnbqkb1r/2pp1ppp/p6n/1B2p3/8/P3PP2/1PPP2PP/RNBQK1NR w KQkq|b5c4 d8h4 g2g3 h4c4|450|fork|
rnbqk1nr/ppppbppp/8/8/4pP1P/2N5/PPPPP1P1/R1BQKBNR w KQkq|h4h5 e7h4 h1h4 d8h4 g2g3 h4g3|450|m3|
2qr4/k6p/1p1P2nr/p1pP2p1/P1PP2p1/1NQ5/R5B1/1R3K2 w -|a2d2 c8f5 f1g1 f5b1|450|fork|
3Q4/P1n2r1p/2p4k/4p1pP/4P1P1/4P1K1/8/2r5 b -|c1a1 d8d6|500|combo end|h6g7 h5h6 g7g8 d6d8 f7f8 d8c7
5b2/kb2N1r1/2p5/2p5/p5rP/P3p3/1P1R1pnK/8 w -|b2b3 g4h4|500|m1|
3r4/1b5q/r5k1/3p1pp1/p6p/Pp1P1P1P/1B1Q2PR/NN1K1B2 w -|a1c2 b3c2|500|free|d2c2 d8c8
2b3k1/8/8/4p3/4Pp2/5P2/2r1K3/1Rq5 w -|e2d3 c1d2|600|m1 end|
2b1k2r/4np2/6p1/N2pN2p/1P1n3P/5PP1/1r2B2R/2R1K3 b -|c8e6 e2b5 d4b5 h2b2|650|sac|
1r2k2r/1pq5/pP2P2b/4Pp2/P5b1/3Q2Pp/NBP1P2P/R3KB1R b K|c7b6 d3d7 e8f8 d7f7|650|m2|
rnbqk1nr/pp1pp2p/5p1b/6p1/2B1P3/2N5/PPP2PPP/R1BQK1NR b KQkq|b8c6 d1h5 e8f8 h5f7|650|m2|
6k1/4r3/5Q2/p6P/P1P5/4p1PK/5p2/8 b -|f2f1q f6f1 e3e2 f1e1|650|combo end|
3k4/5pQ1/r1p5/p2pn3/P7/1P5R/1R1BB1K1/8 b -|f7f6 h3h8|650|m1|
r1b1k2r/1p1q1p2/1n1p1b1p/1NpP2p1/4Pp1P/2PQ4/PP2BPP1/R1B1K2R w KQk|b2b4 c5c4|700|combo|d3f3 d7b5 h4g5 h6g5 h1h8 f6h8
r1b1k2r/3p4/p1n5/1pb1p1pp/2P1BPP1/PP1p1N1q/3P3P/R1BQK2R w kq|f3g5 h3h4 e1f1 h4f2|700|m2|
r1bqkbnr/1pp2p2/2n1p1p1/pN1P3p/3P1P1P/1P6/P3P1P1/R1BQKBNR b KQkq|f8g7 d5c6|700|free|b7c6 b5c3
r2qk2r/p3n1pp/n1p1Qp2/1p2p3/8/3b3N/3P2PP/RNB1KB1R w kq|f1d3 a6c5|700|combo|e6g4 c5d3
8/p6p/5kp1/4b3/2P1n2P/P5P1/1r3PK1/3R3R w -|g2f3 e4f2 h1f1 f2d1|700|fork|f1d1 b2b3
rnb1kb1r/p2pq1pp/1p2pp2/2p2P1Q/2P1P3/PPNP3N/R5PP/2B1K2R b Kkq|e8d8 h3g5 f6g5 c1g5|800|sac|d7d6 g5e7 f8e7 e1g1
r1q1k1nr/pp4pp/4np2/2b1pN2/4P1b1/P2QB1P1/1P3P1P/RN2KB1R b KQkq|c5e3 f5d6 e8f8 d6c8|800|fork|a8c8 d3e3
rnbqkb1r/ppppnpp1/7p/4p3/7P/4PQ2/PPPP1PP1/RNB1KBNR b KQkq|b8a6 f1a6 b7a6 f3a8|800|combo|
1n1qkbnr/r1p1p3/p2p2pp/1p6/3P1pbP/PPP1K3/2Q1PPP1/RNB2BNR w k|e3d3 g4f5 d3d2 f5c2|800|combo|d2c2 e7e5
1r2k3/3q4/1BQPp1p1/pP2P1Pp/7P/P5p1/8/5K2 w -|a3a4 d7c6|800|combo end|b5c6 b8b6
r2qk1nr/p2n1p2/1pppp1pb/4PbNp/3P3P/2N1Q3/PPP2PP1/R1B1KBR1 b Qkq|d7f6 e5f6|800|free|g8f6 e3f3
r1b5/1p3p1k/n2Rq1p1/pNp4n/P1P1PP1p/1P2p3/1Q4PP/4KB1R b -|h7g8 d6d8 e6e8 d8e8 g8h7 b2h8|800|m3|
r1bq1rk1/1ppp2bp/6pn/pN2p3/1nP5/1P2P1PP/P1BP4/1RBQK1NR w K|g3g4 d8h4 e1e2 h4f2|800|m2|
8/1p1N1p2/n2pk3/2p5/4PP2/3QKB1r/3R3R/8 b -|a6b4 d3d6|850|m1|
rnb4r/1p2kp2/p3pnp1/1B1P3p/P7/2P1PN2/1P4PP/RN2K2R w KQ|e1g1 a6b5|850|free|b1a3 b5a4
r3kbnr/5ppp/bpp2q2/8/pP3p2/2P1PP1P/1P1BB1P1/RN1QK2R w KQkq|d1a4 f6h4 e1f1 a6e2 f1e2 a8a4|900|combo|a1a4 h4d8
3qk1nr/p2bbp2/6p1/4Q3/4P2p/8/PPP2PPP/RNB1K2R w KQk|e1d1 d7g4 d1e1 d8d1|900|m2|
1nb1k1r1/r1ppq3/2n3p1/p1P2p1p/4p2P/P3P1PR/1BP1NP2/1R1QKB2 b -|e7c5 b2d4 c6d4 e3d4|900|combo|c5a3 b1b8
rq2kr2/1bpn2pp/1P6/N2np2P/Q2p4/1P1P4/P3PPP1/R1B1KBN1 w Qq|g1f3 c7b6|900|combo|c1d2 b6a5 a1c1 b8d6
1n2kb2/r5pr/p2qpn1p/5b2/PpQ4P/1P4RN/NBP2P2/R1K2B2 b -|d6b6 b2d4 b6d8 d4a7|900|combo|
1R6/p2P1k1Q/1N3r2/P1B1p2p/5p1p/2K2B2/1P4P1/R7 b -|f7e6 b8e8|950|m1|
r1bqkb1r/pp1nnppp/2p5/3p2N1/2P1P3/6P1/PPQ1PP1P/RNB1KB1R b KQkq|f7f6 g5e6|950|combo|d8b6 c4c5 d7c5 e6c5
rn5r/1b1p1k2/1P1b4/p2N4/P1P5/4P3/1P1R2Bp/4K2R b K|f7e8 d5f6 e8e7 g2b7|950|combo|d6g3 e1e2
r3q2r/1ppb2b1/2np1kp1/p3p2p/P6P/1P2P3/1BPPQ1PR/1RNK1B2 w -|b1a1 d7g4|950|pin|h2h3 g4e2 c1e2 f6e7
r1bqkb1r/p1p1pppp/2np3n/8/P3P3/1p1P1Q2/1PP2PPP/RNB1KBNR w KQkq|c2c4 c6d4|1100|combo|f3d1 d4c2 d1c2 b3c2
1kR5/8/pp6/4K2p/7P/P1R5/1Pn2P2/8 b -|b8a7 c3c7|1100|m1 end|
1nb1k1nr/rppp3p/p4pp1/4p3/1bPP4/7N/PB2PPPP/RN2KB1R w KQk|b1c3 e5d4|1100|combo|a1c1 d4c3 b2c3 b4c3 c1c3 b7b5
8/2p2kr1/r1BP2pn/7p/P1PP3P/1Kp3P1/8/4R3 b -|c3c2 d6d7 g7g8 c6d5 f7f6 d5g8|1100|combo|a6d6 g8d5
5kn1/8/8/1Pq2pB1/2p1p3/2Pn3Q/3N4/4K3 w -|e1e2 c5f2 e2d1 f2e1 d1c2 e1c1|1100|m3|
r2qkb1r/1p1b1ppp/n1p1pn2/p3P3/8/5P2/PPPBN1PP/RQ2KBNR b KQkq|d8e7 e5f6|1100|free|g7f6 e2c3
6k1/1r4p1/2p1N3/pp1p3p/PP1P2bq/Q1P5/3R1RP1/4K3 w -|d2e2 g4e2 e1e2 b7e7|1100|combo|
r4r1k/1p1n3R/2q1b1n1/p1N1P2p/PP1p4/3B2Qp/2P3P1/3R2K1 b -|h8h7 g3g6 h7h8 g6h7|1250|m2|
3r4/2p2p2/2P3k1/p4pn1/PPP2P2/8/2P1K2r/8 w -|e2f1 d8d1|1250|m1 end|
2bqkbnr/r1pp1pp1/1p2p2p/1Q6/p1P5/P6P/1P1PPPP1/R1B1KBNR w KQk|d2d4 a7a5 b5a5 b6a5|1250|combo|
1n2kbr1/r3qp1p/3p3n/2pb2p1/p7/N1PB1N2/PP3PPP/RRBQ2K1 w -|d3f5 d5f3 g2f3 h6f5|1300|combo|
2q1k1r1/1p2ppb1/r6p/p1p1BbpP/P1N2Pn1/1N1P1Q2/1PP3P1/R3K2R w KQ|e1d1 g4e5 f4e5 f5g4|1450|combo|h1e1 g4f3 g2f3 c8h3
8/5k2/7Q/1Pq2pB1/2p1p3/2Pn4/3NK3/8 w -|b5b6 c5f2 e2d1 f2e1 d1c2 e1c1|1450|m3|
rn2kb1r/pppqpp2/3p2pn/3P1b1p/5P2/N6P/PPPNP1P1/R1BQKB1R b KQkq|b8a6 e2e4|1450|combo|a6c5 e4f5 h6f5 d1f3
2r1k3/3rRpP1/1p6/p1pN4/B1P3PK/P2P4/1P6/R4n2 b -|e8d8 g7g8q|1500|m1 promo|
3k1br1/pB1N4/7p/2P2p2/P5n1/B3P2P/Q5K1/RN2q3 w -|b7f3 g4e3 g2h2 e1g1|1600|m2|
r1b1kr2/3p4/p7/npbB2q1/2P3Q1/PP3p1P/3P2K1/R1B4R w -|g2h2 g5e5 g4g3 e5e2 g3f2 e2f2|1650|m3|
2Q5/4k1b1/8/1B1pN3/1P1P3p/4pPP1/R7/2B2K2 b -|e7d6 c8d7|1750|m1|
r4rk1/1p1n1Rb1/4b1n1/p1NqP2p/PP1p4/3B2Qp/2P3P1/3R2K1 b -|d5c6 f7g7 g8h8 g7h7 h8h7 g3g6 h7h8 g6h7|2050|m3 sac|
2b1k2r/rp1p3p/2p1pQ2/p1P2pB1/4P3/7N/PPP3PP/R3KB1R b KQk|f5f4 f6e7|2350|m1|`;

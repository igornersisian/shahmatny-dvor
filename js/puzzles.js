/* Задачи: позиция до хода соперника | его ход и решение | сложность | темы | чем кончается. Найдены движком в партиях соседей, решение в каждой одно. */
(globalThis.D = globalThis.D || {}).PUZ = `2b3k1/3q2p1/6Pr/P4n2/2PR1n1p/R1b5/4PK1P/8 b -|d7b5 d4d8 b5e8 d8e8|200|m2|
2B2bn1/1p2kppN/p1p5/2q4p/5P1P/P2p2P1/2NP4/2R1K1R1 w -|a3a4 c5g1|200|m1|
r1b2b1r/ppq1kp1p/2np1n2/2pQ1pB1/3P4/N1P4B/PP2P2P/R3K1NR b KQ|e7e8 g5f6|200|free|
4k1nb/p7/4p3/1p3p1p/3p3P/5PPp/1N6/2R1K1N1 w -|e1d1 h3h2|200|combo|d1e2 h2h1q
7k/1Pp3r1/6p1/1p5p/1P4pP/6P1/1N6/2K4b b -|g7d7 b7b8q|200|promo end|
rr4k1/p2p1p2/1Pb4p/6p1/2P2pn1/1Nq4B/P3P2P/R1K3NR w -|c1b1 c6e4|200|m1|
rnq1kb2/pp3p1p/1pbppn2/6p1/8/PQP3P1/3PPP1P/RN2KBNR w KQq|b3d1 c6h1|250|free|
r2q1bnr/1ppnk2p/6p1/pB1ppp2/bP6/N1P1P3/3P1PPP/RQB1K1NR b KQ|e5e4 b5a4|250|free|a5b4 a4d7 b4a3 d7b5
rnbqkbnr/ppp1pppp/3p4/8/P3PP2/8/1PPP2PP/RNBQKBNR b KQkq|c8g4 d1g4|250|free|
8/r1k5/p1p2Q2/8/3R1P2/2P2P2/1b4B1/5K2 b -|a7b7 f6d8|250|m1|
rnbqkbnr/ppppp1p1/7p/5p2/4P3/3P4/PPPN1PPP/R1BQKBNR b KQkq|f5e4 d1h5 g7g6 h5g6|250|m2|
r6r/1p3q1k/1R1Q3p/p2b4/3N4/N2pP3/3P1PP1/4K3 b -|h8f8 d6h6|250|combo|h7g8 b6g6 f7g6 h6g6
r2q2kr/p1p1bp2/np1p4/1P1PpP2/2P1P1p1/P1N1B1Pp/2K5/3Q2NR b -|e7g5 d1g4|250|pin|f7f6 e3g5 f6g5 b5a6
6k1/4rppb/1p6/p2p4/Pn1P4/1P2P2P/RK2q3/7N w -|b2c3 b4a2|250|m1|
5k2/3q4/3p4/p2Q1P2/P1N3P1/1rb5/4KP2/1N6 w -|c4e5 b3b2 b1d2 c3e5|250|combo|d5a8 d7e8
8/3k4/1P6/6B1/2p2p2/2Pn1p2/8/5K2 b -|d7e6 b6b7|250|combo end|e6f5 b7b8q f5g5 b8b5
3rk3/1p3pr1/p1n5/4p2R/4P3/1BPP1P2/QR2KPq1/8 b -|c6d4 c3d4|250|free|e8f8 a2a5
rnb1kb1r/pp1q1ppp/3p4/3Pp3/2p1P3/P1Q2PnP/1PP3P1/RNBK1BNR w kq|g1e2 g3h1|300|free|c3e3 b7b5 e3g1 f8e7 g1h1 e8g8
3k1b2/5p1p/7P/4p1QP/1ppr1n2/pqB5/2R5/R1K1N3 b -|f7f6 g5f6|350|combo|f8e7 f6b6 d8c8 c3d4 e5d4 b6d4 c4c3 d4f4
1r1qkbr1/2pnpppQ/p2p3n/1p1b2Bp/3PP3/P4N1P/1PP2PP1/R3KB1R w KQ|g5h6 d7f6|350|combo|e4d5 f6h7
rn1k3Q/p1p1n3/3Pq1B1/8/p4B2/8/1PP2PbP/RN3RK1 b -|d8d7 h8e8|350|m1|
r2qkbnr/p2n1ppp/1pP1p3/8/1p1P1B2/7P/P1P2PP1/RN1QK1NR b KQkq|d7b8 c6c7|350|combo|d8c8 c7b8q a8b8 f4b8 c8b8 c2c4
1r1qkbnr/ppp1ppp1/3p4/6Bp/2Pn1Nb1/3P1PP1/PP2P2P/RN1QKB1R b KQk|b7b5 f3g4|350|free|h5g4 f1g2
r1bqkbnr/1p1p1ppp/p3p3/n1p5/2N5/2P3PN/PP1PPP1P/R1BQKB1R w KQkq|d2d4 a5c4|400|free|
n3k2r/8/2n5/1B1P1p1P/Qb2Ppp1/4N3/2p5/4K3 w -|e1e2 c2c1q b5c6 e8f7|400|promo sac|a4a7 b4e7 e3f5 f4f3
r2qkbnr/pp1nppp1/2p5/7p/3p1PbP/BP6/P1PPPNP1/RN1QKB1R w KQkq|e2e4 g4d1|450|free|e1d1 e7e5
1r3k1r/1p1Q4/p3P3/q3Ppb1/P5b1/6Pp/N1P1PK1P/1RB2B1R b -|f5f4 d7f7|450|m1|
8/1p6/2nn2q1/5bk1/1pPB1R1p/7P/P7/3KQ3 b -|f5c2 d1c1 g5f4 e1f2 f4e4 f2c2 e4d4 c2g6|450|sac|d6c4 g6h7
r3k2r/pb2bpp1/1ppB4/3P3p/N3nP2/1P1pP2P/P1QP1KP1/2R3NR w q|f2e1 e7h4 g2g3 h4g3 e1f1 d3c2|450|combo|d6e5 f7f6
rnbqkbnr/3pppp1/1p5p/p1p5/4PP2/2PB4/PP1P2PP/RNBQK1NR b KQkq|f7f5 d1h5 g7g6 h5g6|450|m2|
2b1kbnr/3n1ppp/4p3/1Q6/1pp1pP2/6NN/1PPPK1PP/2r2BR1 w k|g3f5 e6f5|450|free|b5c6 g8e7 c6c4 c8b7
1rbqkb1r/p3p1pp/1pnp1p1n/1P6/4PP1P/8/PQP3P1/RNB1KBNR b KQk|c8g4 b5c6|450|free|
r2qk3/5p2/n1p3n1/p2pBb1p/1bN3p1/1P2P1PP/P3KP1R/1R1Q1BN1 w q|b1b2 d5c4 d1d8 a8d8 e3e4 f5e4|450|combo|
4kb2/4pp2/p4n2/P1rP2p1/1P2P3/8/3B1KBP/6R1 w -|d2f4 c5c2 f2e3 g5f4|450|combo|e3d3 c2a2
3rn3/4rppk/1p4bp/pNpp1q2/P4P1P/1PPPP3/R2Q1PR1/4KB2 w -|b5d4 c5d4|450|free|c3d4 f5f4
1nbqk1nr/6bp/2p2pp1/1p1pp2P/rpP1P2N/P5P1/3PBP2/RNBQK2R b KQk|b5c4 d1a4|450|free|f6f5 a3b4
4rb2/2rk4/3n4/5P2/1p5R/5NPB/1Bb2n2/2R3K1 w -|h4b4 f2h3|450|free|g1g2 d6c4 c1c2 f8b4 g2h3 e8e3
8/k1p5/1r6/pP2B3/1r4p1/2N1P3/3p2KR/8 b -|b6a6 b5a6|450|free|a7a6 h2h1
rnbqkb1r/2pp1ppp/p6n/1B2p3/8/P3PP2/1PPP2PP/RNBQK1NR w KQkq|b5c4 d8h4 g2g3 h4c4|450|fork|
8/8/8/5k2/6p1/1Qp2pn1/8/4K3 w -|b3c3 f3f2|450|combo end|e1d1 f2f1q
rnbqk1nr/ppppbppp/8/8/4pP1P/2N5/PPPPP1P1/R1BQKBNR w KQkq|h4h5 e7h4 h1h4 d8h4 g2g3 h4g3|450|m3|
2qr4/k6p/1p1P2nr/p1pP2p1/P1PP2p1/1NQ5/R5B1/1R3K2 w -|a2d2 c8f5 f1g1 f5b1|450|fork|
rnbqkb2/1pp2p2/p3pnp1/4B2r/3PQ3/2N3pP/PPP2P2/R3KBNR w KQq|f2g3 f6e4|450|free|c3e4 b8d7
rnbqkbnr/ppp1p1p1/3p3p/5p2/5N2/1P2P3/P1PP1PPP/RNBQKB1R b KQkq|e7e5 d1h5|450|combo|g7g6 h5g6 e8d7 g6f5
r1bk1b1r/ppp1pp2/n2pq2p/6pN/2P3n1/P3P2P/1P1PB1P1/RNBQKR2 b -|g4h2 f1h1|450|combo|g5g4 h1h2 e6e5 h5f4 g4h3 e1f1
3Q4/P1n2r1p/2p4k/4p1pP/4P1P1/4P1K1/8/2r5 b -|c1a1 d8d6|500|combo end|h6g7 h5h6 g7g8 d6d8 f7f8 d8c7
rn2k2r/3b1p1n/ppq1p3/3p2b1/P2P1pP1/1P3P1P/3NPR2/R3KB2 w q|d2b1 c6c1|500|m1|
3r4/1b5q/r5k1/3p1pp1/p6p/Pp1P1P1P/1B1Q2PR/NN1K1B2 w -|a1c2 b3c2|500|free|d2c2 d8c8
1r1k3r/R4pp1/8/3Q4/B1pP3p/2N1P3/1P1B1PPP/4K2R b K|d8c8 d5d7|500|m1|
2r4r/4Pqkp/p2p2pn/1ppP1p1P/8/P2BQP2/3K1P2/6RR b -|c8a8 e3h6 g7h6 h5g6 h6g7 g6f7|500|sac disc|g7f7 h1h6
3k4/8/r1n2P2/p2P4/PP2P1Nb/1R2K3/8/5q1r w -|b4a5 h4g5|600|m1|
rnbqk1nr/p1ppppbp/1p4p1/8/1P2P2P/3P1N2/P1P2PP1/RNBQKB1R w KQkq|b4b5 g7a1|600|free|
1r3r1k/1R1B4/3pP1pp/3P4/6pb/1n2P2P/6P1/q6K w -|h1h2 g4g3|600|m1|
1r2k1nr/pb3p2/3ppb2/1Pp4p/Pq1nPPp1/2NPN1P1/1P1BB2P/R2QK2R b KQk|b4b2 a1b1|600|combo|b2b4 b1b4 c5b4 e1f2
2b1k2r/4np2/6p1/N2pN2p/1P1n3P/5PP1/1r2B2R/2R1K3 b -|c8e6 e2b5 d4b5 h2b2|650|sac|
1r2k2r/1pq5/pP2P2b/4Pp2/P5b1/3Q2Pp/NBP1P2P/R3KB1R b K|c7b6 d3d7 e8f8 d7f7|650|m2|
r1bqkb1r/1pp2pp1/p1n2n2/3p2B1/4p1P1/P2P1N2/1PP1PP2/RN1QKBR1 w Qkq|e2e3 e4f3|650|free|d1f3 c8e6
rnbqk1nr/pp1pp2p/5p1b/6p1/2B1P3/2N5/PPP2PPP/R1BQK1NR b KQkq|b8c6 d1h5 e8f8 h5f7|650|m2|
r1bqkb1r/ppp2ppp/2np1n2/3Pp2P/Q1P5/8/P3PPP1/RNB1KBNR w KQkq|c4c5 f6d5|650|combo|e2e4 d5f6 h5h6 d6c5
1nb1kbnr/r4ppp/1q2p3/p1p5/1P2pP2/6NN/1PPPQ1PP/R1B1KBR1 b Qk|a5b4 e2b5 b6b5 f1b5|650|combo|a7d7 a1a8 e8d8 a8b8
r1bqkbnr/pp1pp1p1/n4p1p/2pP4/4P2N/8/PPP2PPP/RNBQKB1R b KQkq|a8b8 d1h5 g7g6 h5g6|650|m2|
rnbqkbnr/2ppp3/p5p1/1N3pBp/8/P2P4/1PP1PPPP/R2QKBNR w KQkq|d1d2 a6b5|650|free|
6k1/4r3/5Q2/p6P/P1P5/4p1PK/5p2/8 b -|f2f1q f6f1 e3e2 f1e1|650|combo end|
1r1qbrk1/1p2n3/1N2p1p1/p3P1Pp/P1P2p1P/P4R2/4BBP1/2Q1K3 b -|e7d5 c4d5|650|free|e6d5 f3d3
2k1n3/3pb3/3P4/p1p1p1P1/2P1Q3/3QpN1p/r3N2P/3R3K b -|e7d8 e4a8|650|m1|
3qk1nr/2rn1p1p/4p3/pN4b1/4Q1P1/5N1P/PPP1KP2/R6R b k|d7c5 e4e5|650|combo|c7d7 e5c5
1r2n1k1/7n/5p2/R7/6Bp/1P5P/5P2/4K3 b -|b8b3 g4e6 g8f8 e6b3|650|fork|
rnb1kbnr/1p2pp1p/p1p3p1/3p4/2Pq4/PP1P1P1P/3QP1P1/RNB1KBNR w KQkq|d2a2 f8g7|650|combo|f3f4 d4a1
r1b5/4rk2/3P2pp/pp3p2/2p2N1P/P1P2p2/5K1P/3R2R1 b -|e7e4 d6d7 c8d7 d1d7|650|combo|
r1b1k2r/1p1q1p2/1n1p1b1p/1NpP2p1/4Pp1P/2PQ4/PP2BPP1/R1B1K2R w KQk|b2b4 c5c4|700|combo|d3f3 d7b5 h4g5 h6g5 h1h8 f6h8
r1b1k2r/3p4/p1n5/1pb1p1pp/2P1BPP1/PP1p1N1q/3P3P/R1BQK2R w kq|f3g5 h3h4 e1f1 h4f2|700|m2|
r1bqkbnr/1pp2p2/2n1p1p1/pN1P3p/3P1P1P/1P6/P3P1P1/R1BQKBNR b KQkq|f8g7 d5c6|700|free|b7c6 b5c3
r2qk2r/p3n1pp/n1p1Qp2/1p2p3/8/3b3N/3P2PP/RNB1KB1R w kq|f1d3 a6c5|700|combo|e6g4 c5d3
rn1qkb1r/p1pp1ppp/4p2n/1P5Q/4bP2/2N5/PP1P2PP/R1B1KBNR b KQkq|g7g6 h5e5 e4b7 e5h8|700|fork|
rn2k1nr/pp3p2/2p2qp1/2b4p/P1P1P1b1/N4Np1/1P1BB2P/R2QK2R w KQkq|a3b5 c5f2 e1f1 g4h3|700|m2|
8/p6p/5kp1/4b3/2P1n2P/P5P1/1r3PK1/3R3R w -|g2f3 e4f2 h1f1 f2d1|700|fork|f1d1 b2b3
1rbqkbr1/pp2pp1p/2p1n1pn/3p4/1P5P/4PN2/PBPPBPP1/RNQ1K2R b KQ|d8c7 b2e5 c7d8 e5b8|700|combo|
5n1N/4k3/8/4P1R1/7q/8/b7/R1B2K2 w -|a1a2 h4c4 f1g2 c4a2|700|fork|
1Q3b2/1p6/kr2B3/p2P4/P1p1R3/1PP1B3/6K1/1Rn5 b -|f8c5 b8a8|700|m1|
4r1k1/8/pP3Q1P/4pBp1/1P2P3/3p1p2/1P6/1R2K3 b -|a6a5 f6g7|700|m1 end|
r1b1kb1r/pppnq1p1/6np/3p1p2/1P2p3/P1PP1NP1/4PPBP/RNBQK1R1 w Qkq|c1e3 e4f3|800|free|g2f3 d7f6
rnb1kb1r/p2pq1pp/1p2pp2/2p2P1Q/2P1P3/PPNP3N/R5PP/2B1K2R b Kkq|e8d8 h3g5 f6g5 c1g5|800|sac|d7d6 g5e7 f8e7 e1g1
r1q1k1nr/pp4pp/4np2/2b1pN2/4P1b1/P2QB1P1/1P3P1P/RN2KB1R b KQkq|c5e3 f5d6 e8f8 d6c8|800|fork|a8c8 d3e3
rnbqkb1r/ppppnpp1/7p/4p3/7P/4PQ2/PPPP1PP1/RNB1KBNR b KQkq|b8a6 f1a6 b7a6 f3a8|800|combo|
1r1qk1nr/pbp5/p2b1pp1/8/3Pp2N/1Q2B2P/PP1N1P1P/R3K1R1 b Qk|d8c8 h4g6|800|combo|g8e7 g6h8 b7d5 b3a4
rn2kbnr/2p2p2/p1bq2pp/R2pp3/3P4/3BPQ2/1PP1NPPP/1NB1K2R w Kkq|f3g4 e5e4|800|combo|d3e4 d5e4
3k1b2/3r4/bpp2p2/p5p1/P3P2B/1P2KP1P/N3R3/7n w -|a2b4 f8c5|800|m1|
1n1qkbnr/r1p1p3/p2p2pp/1p6/3P1pbP/PPP1K3/2Q1PPP1/RNB2BNR w k|e3d3 g4f5 d3d2 f5c2|800|combo|d2c2 e7e5
1k5r/2pq4/1rnb2Qn/p3p2N/P2P3P/2PP2N1/5PP1/2B2RK1 b -|h6f7 h5f6 d7c8 g6f7|800|combo|b8a8 f6d7
2b1r1k1/r1N2pb1/np4p1/2p1p2p/PpP2P1P/6Pq/R1BP4/2B1K2n w -|e1d1 h3f1|800|m1|
1r2k3/3q4/1BQPp1p1/pP2P1Pp/7P/P5p1/8/5K2 w -|a3a4 d7c6|800|combo end|b5c6 b8b6
r2qk1nr/p2n1p2/1pppp1pb/4PbNp/3P3P/2N1Q3/PPP2PP1/R1B1KBR1 b Qkq|d7f6 e5f6|800|free|g8f6 e3f3
rnb1kb1r/1p1p1pp1/p6p/2ppP3/5q2/PPBP1N1P/2P2PP1/RN1QK2R b KQkq|f8e7 g2g4|800|combo|d7d6 c3d2 f4g4 h3g4 c8g4 d1e2
r1bqkb1r/1p2pppp/n1p2n2/p3P3/8/5P2/PPP1N1PP/R1BQKBNR b KQkq|c8d7 e5f6|800|free|e7f6 e2c3
r1b5/1p3p1k/n2Rq1p1/pNp4n/P1P1PP1p/1P2p3/1Q4PP/4KB1R b -|h7g8 d6d8 e6e8 d8e8 g8h7 b2h8|800|m3|
r1bq1rk1/1ppp2bp/6pn/pN2p3/1nP5/1P2P1PP/P1BP4/1RBQK1NR w K|g3g4 d8h4 e1e2 h4f2|800|m2|
1r4nr/1bkn3p/pp3p1b/3p2p1/PP1Pp3/4P1PN/3B1P1P/RN1K1BR1 w -|h3f4 g5f4|800|free|g3f4 g8e7
r3k1r1/1p3p1p/2n1p1p1/p1bpN3/P6q/3P3P/1BPQ1P2/RN2KB2 w -|a1a2 c5b4 c2c3 c6e5|800|pin|d2e3 b4d6 b1a3 d5d4 c3d4 e5c6
r1bqkb1r/2ppppp1/p1n2n2/1N6/1PP4p/PQ6/3PPPPP/R1B1KBNR w KQq|d2d3 a6b5|800|free|c4b5 c6d4
6k1/5ppp/1p6/4r3/B6P/2bK1P2/P7/2R3NR b -|c3a5 c1c8 e5e8 c8e8|800|m2|
8/1p1N1p2/n2pk3/2p5/4PP2/3QKB1r/3R3R/8 b -|a6b4 d3d6|850|m1|
rnb4r/1p2kp2/p3pnp1/1B1P3p/P7/2P1PN2/1P4PP/RN2K2R w KQ|e1g1 a6b5|850|free|b1a3 b5a4
r3kbnr/5ppp/bpp2q2/8/pP3p2/2P1PP1P/1P1BB1P1/RN1QK2R w KQkq|d1a4 f6h4 e1f1 a6e2 f1e2 a8a4|900|combo|a1a4 h4d8
3qk1nr/p2bbp2/6p1/4Q3/4P2p/8/PPP2PPP/RNB1K2R w KQk|e1d1 d7g4 d1e1 d8d1|900|m2|
1nb1k1r1/r1ppq3/2n3p1/p1P2p1p/4p2P/P3P1PR/1BP1NP2/1R1QKB2 b -|e7c5 b2d4 c6d4 e3d4|900|combo|c5a3 b1b8
rq2kr2/1bpn2pp/1P6/N2np2P/Q2p4/1P1P4/P3PPP1/R1B1KBN1 w Qq|g1f3 c7b6|900|combo|c1d2 b6a5 a1c1 b8d6
rnk1qr2/1p2b2Q/p7/2Ppp3/6p1/BPN5/P2P4/R3K2R b KQ|e8d7 c3a4|900|combo|c8d8 a4b6 d7e6 h1h6 e6g8 b6a8
3k2rr/1Q1np2p/2Bp1p2/5qP1/1pP5/6P1/PK6/R1BR4 b -|f5f1 b7d7|900|m1|
r1bqk1nr/pppp1ppp/2n5/4b3/4PP2/8/PPP1N1PP/RNBQKB1R b KQkq|h7h5 f4e5|900|free|d8h4 e2g3
1n2kb2/r5pr/p2qpn1p/5b2/PpQ4P/1P4RN/NBP2P2/R1K2B2 b -|d6b6 b2d4 b6d8 d4a7|900|combo|
1R6/p2P1k1Q/1N3r2/P1B1p2p/5p1p/2K2B2/1P4P1/R7 b -|f7e6 b8e8|950|m1|
r1bqkb1r/pp1nnppp/2p5/3p2N1/2P1P3/6P1/PPQ1PP1P/RNB1KB1R b KQkq|f7f6 g5e6|950|combo|d8b6 c4c5 d7c5 e6c5
rn5r/1b1p1k2/1P1b4/p2N4/P1P5/4P3/1P1R2Bp/4K2R b K|f7e8 d5f6 e8e7 g2b7|950|combo|d6g3 e1e2
r4k1r/3nq3/p7/3p3p/p2P1pbP/1Np1B3/2Q2PP1/R3KB1R w Q|c2c3 a4b3|950|free|c3b3 f4e3 f1d3 f8g7
r3q2r/1ppb2b1/2np1kp1/p3p2p/P6P/1P2P3/1BPPQ1PR/1RNK1B2 w -|b1a1 d7g4|950|pin|h2h3 g4e2 c1e2 f6e7
rnbqkbnr/p2pppp1/1pp4p/8/2BP1N2/2N1P3/PPP2PPP/R1BQK2R b KQkq|g7g5 c4f7 e8f7 d1h5 f7g7 h5g6|950|m3 sac|
3B4/1pQ3kB/8/1P1p4/1nP2pP1/3PpK2/8/4RR2 b -|g7f8 c7e7|1050|m1|
r1bqkb1r/p1p1pppp/2np3n/8/P3P3/1p1P1Q2/1PP2PPP/RNB1KBNR w KQkq|c2c4 c6d4|1100|combo|f3d1 d4c2 d1c2 b3c2
Q7/1p1k4/5pn1/1Np5/p1P4p/P1N1br2/8/1B2R2K w -|c3e4 f3h3 h1g2 g6f4 g2f1 h3h1|1100|m3|
R1b1kr2/2q5/2r5/4P1p1/1P1pP3/5Pp1/4Q3/4K1NR w K|e2f1 c6c1 e1e2 c7c2|1100|m2|
1nb1k1nr/rppp3p/p4pp1/4p3/1bPP4/7N/PB2PPPP/RN2KB1R w KQk|b1c3 e5d4|1100|combo|a1c1 d4c3 b2c3 b4c3 c1c3 b7b5
1rb1kbnR/1p3pp1/8/pR4P1/P3P3/8/3Q2P1/q2BK3 b -|g8e7 h8f8 e8f8 d2d8|1100|m2 sac|
rn3k1r/2q1n3/p7/p2p3p/3P1pbP/1NpQ4/5PP1/R1B1KB1R b Q|e7g6 f2f3 f8g7 f3g4|1100|combo|b8d7 g4h5
8/2p2kr1/r1BP2pn/7p/P1PP3P/1Kp3P1/8/4R3 b -|c3c2 d6d7 g7g8 c6d5 f7f6 d5g8|1100|combo|a6d6 g8d5
rn2kb1r/1bqp1ppn/1pp1p3/p3P2p/3P3P/N4N2/PPPQ1PP1/R1B1KB1R w KQkq|d2c3 f8b4|1100|pin|a3c4 b4c3 b2c3 e8g8
4qr1r/2N3RP/bp3k2/p1p1p3/P3P3/R2p2Q1/1P1B1PP1/4K3 b -|h8h7 g3g5|1100|m1|
r1q1k2r/1pp2ppp/8/p2pn3/4P3/6P1/PPPNNP1P/R2Q1K1b w kq|d2b3 c8h3 f1e1 e5f3|1100|m2|
r7/1p2Nkp1/p2pb2p/2pp4/8/PPN4P/3B1PP1/n2KR3 b -|f7e7 c3d5 e7f7 e1e6 f7e6 d5c7 e6d7 c7a8|1100|sac fork|a1b3 d2c3
5kn1/8/8/1Pq2pB1/2p1p3/2Pn3Q/3N4/4K3 w -|e1e2 c5f2 e2d1 f2e1 d1c2 e1c1|1100|m3|
r2qkb1r/1p1b1ppp/n1p1pn2/p3P3/8/5P2/PPPBN1PP/RQ2KBNR b KQkq|d8e7 e5f6|1100|free|g7f6 e2c3
6k1/1r4p1/2p1N3/pp1p3p/PP1P2bq/Q1P5/3R1RP1/4K3 w -|d2e2 g4e2 e1e2 b7e7|1100|combo|
R1b2r2/2q1k3/2r5/1Q2P3/1P1pP1p1/5Pp1/8/4K1NR w K|h1h5 c6c1 e1e2 c7c2|1200|m2|
r4r1k/1p1n3R/2q1b1n1/p1N1P2p/PP1p4/3B2Qp/2P3P1/3R2K1 b -|h8h7 g3g6 h7h8 g6h7|1250|m2|
5br1/2N1pkp1/1p5p/pB2B3/6PP/3P2PN/PP1K4/R6R b -|g7g6 a1f1|1250|m1|
3r4/2p2p2/2P3k1/p4pn1/PPP2P2/8/2P1K2r/8 w -|e2f1 d8d1|1250|m1 end|
2bqkbnr/r1pp1pp1/1p2p2p/1Q6/p1P5/P6P/1P1PPPP1/R1B1KBNR w KQk|d2d4 a7a5 b5a5 b6a5|1250|combo|
1n2kbr1/r3qp1p/3p3n/2pb2p1/p7/N1PB1N2/PP3PPP/RRBQ2K1 w -|d3f5 d5f3 g2f3 h6f5|1300|combo|
8/p4p2/1p5R/4qkP1/1PP4Q/P5P1/8/1N1K4 b -|e5c5 h4f4|1300|m1 end|
rnbqk1nr/p2pbppp/2p5/1p2p2P/N7/PP6/2PPPPP1/R1BQKBNR w KQkq|c1b2 b5a4|1300|free|b2e5 g8f6
2kr4/2p3q1/1pn5/p1n2pp1/PPP2P2/K3p2r/5b2/1bB2N2 w -|f1e3 a5b4|1400|m1|
2q1k1r1/1p2ppb1/r6p/p1p1BbpP/P1N2Pn1/1N1P1Q2/1PP3P1/R3K2R w KQ|e1d1 g4e5 f4e5 f5g4|1450|combo|h1e1 g4f3 g2f3 c8h3
r5qr/1p3k1p/pR3b2/3b3Q/3p4/N2pP3/3P1PP1/B3K1N1 b -|f7g7 h5g4 g7f8 b6f6 f8e7 g4h4|1450|combo|
1n1k3r/2pp4/1rb4p/p4B2/5P2/P1P1R3/KP3qP1/8 w -|f5d7 f2b2|1450|m1|
8/5k2/7Q/1Pq2pB1/2p1p3/2Pn4/3NK3/8 w -|b5b6 c5f2 e2d1 f2e1 d1c2 e1c1|1450|m3|
rn2kb1r/pppqpp2/3p2pn/3P1b1p/5P2/N6P/PPPNP1P1/R1BQKB1R b KQkq|b8a6 e2e4|1450|combo|a6c5 e4f5 h6f5 d1f3
1k6/1Pp1bp2/8/1P1p1p2/4n3/3q2r1/1R2K1pR/2Q3N1 w -|e2e1 d3f1|1550|m1|
3k1br1/pB1N4/7p/2P2p2/P5n1/B3P2P/Q5K1/RN2q3 w -|b7f3 g4e3 g2h2 e1g1|1600|m2|
r1b1kr2/3p4/p7/npbB2q1/2P3Q1/PP3p1P/3P2K1/R1B4R w -|g2h2 g5e5 g4g3 e5e2 g3f2 e2f2|1650|m3|
1R1Q1B2/8/pN2k3/P3p2Q/5p1p/2K2B2/1P4P1/R7 b -|e5e4 d8e7|1700|m1|
7r/4Rkr1/2Bp4/5PQp/1p1p4/pP4B1/P1PN2K1/2R5 b -|f7f8 g5g7|1700|m1|
2Q5/4k1b1/8/1B1pN3/1P1P3p/4pPP1/R7/2B2K2 b -|e7d6 c8d7|1750|m1|
r4rk1/1p1n1Rb1/4b1n1/p1NqP2p/PP1p4/3B2Qp/2P3P1/3R2K1 b -|d5c6 f7g7 g8h8 g7h7 h8h7 g3g6 h7h8 g6h7|2050|m3 sac|
3R4/4pQ2/8/4k1p1/4p1P1/6K1/1p1B3P/1R6 b -|e7e6 f7g7|2050|m1 end|
2Q5/k7/8/Pp5p/5N1P/2R2n2/5KP1/8 b -|f3g1 c3c7|2100|m1 end|
8/2k5/8/P7/P2P1q1p/n4p1P/2r4P/6K1 w -|g1h1 f4h2|2350|m1 end|
5b1k/6qp/3p4/1P2rp2/1P1p1n2/4RP2/3P3K/2B5 w -|e3d3 g7g2|2350|m1|
2r5/6k1/p4Q1R/2P5/2p5/P7/7p/4R2K b -|g7g8 h6h8|2350|m1 end|
5r1k/1p2p1b1/2Q1B1pp/r7/P3P1P1/P4q1P/6K1/R6R w -|g2h2 f3f2|2600|m1|`;

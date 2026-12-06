# rubiks-cube-solver-01

A Rubik's Cube solver for make.fun's [rubiks-cube-solver-01](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206) bounty.

`main.ts` reads every `/input/<id>/cube.txt`, solves the cube with Kociemba's two-phase algorithm and writes
`/output/<id>/solution.txt`. One pass answers the whole set cheaply, then each cube gets a share of the 60 s wall,
measured from this run's own node throughput, and any shorter solution the deeper search finds replaces the first.

`cube.mjs` and `twophase.mjs` are Herbert Kociemba's two-phase algorithm as cubejs 1.3.2 implements it, MIT,
taken from the bounty kit's house baseline (see `NOTICE`).

Run locally: `MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts`

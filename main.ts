// Rubik's Cube solver entry: Kociemba's two-phase search (the kit's MIT baseline modules) over one wall.
// Pass one answers every instance with a cheap search, so the set is always complete whatever the wall allows.
// Pass two gives each cube a fixed node budget, longer than pass one, and keeps any shorter solution it finds.
// The budget is counted in search nodes, never the clock, so two executions of this entry answer the same set
// with the same moves.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
// 25M nodes a cube measured 20 s of the grader's 60 s wall for the whole set here, and a deeper search found
// nothing shorter on the practice set (25M, 30M, 35M and 40M all answer the same moves), so the wall is spent
// where it still buys a solution and the rest is left as margin.
const NODES = Number(process.env.MAKEFUN_NODES ?? 25_000_000);
const FIRST_PASS_NODES = 2_000_000;

const t0 = Date.now();
initTables();
const ids = readdirSync(I).sort();

const cubes = new Map();
const best = new Map(); // id -> move indices
for (const id of ids) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  cubes.set(id, cube);
  const r = solve(cube, { maxLength: 21, nodes: FIRST_PASS_NODES });
  if (r.moves) best.set(id, r.moves);
}

for (const id of ids) {
  const r = solve(cubes.get(id), { maxLength: 22, nodes: NODES });
  const cur = best.get(id);
  if (r.moves && (!cur || r.moves.length < cur.length)) best.set(id, r.moves);
}

for (const id of ids) {
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best.get(id) ?? []).map(moveName).join(' ') + '\n');
}
console.error(`lens=${ids.map((id) => best.get(id)?.length ?? 0).join(',')} ms=${Date.now() - t0}`);

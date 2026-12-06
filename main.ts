// Rubik's Cube solver entry: two-phase search (Kociemba, via the kit's MIT baseline modules) that spends one wall
// across the set. Pass one answers every instance cheaply so the set is always complete; pass two hands each
// remaining cube a share of the wall, measured in nodes from this run's own throughput, and keeps any shorter
// solution the deeper search finds.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
// The grader's wall is 60 s for the whole set; leave room for start-up, table init and writing answers.
const WALL_MS = Number(process.env.MAKEFUN_WALL_MS ?? 46000);
const SAFETY = 0.85;
const FIRST_PASS_NODES = 2_000_000;
const GOOD_ENOUGH = 19; // a solution this short is not improved further: the deeper search rarely beats it

const t0 = Date.now();
initTables();
const ids = readdirSync(I).sort();

const cubes = new Map();
const best = new Map(); // id -> move indices

// Pass one: a cheap solution for every instance, so the entry answers the whole set whatever the wall allows.
let firstNodes = 0;
for (const id of ids) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  cubes.set(id, cube);
  const r = solve(cube, { maxLength: 21, nodes: FIRST_PASS_NODES });
  firstNodes += r.nodes;
  if (r.moves) best.set(id, r.moves);
}
const rateNodesPerMs = Math.max(1, firstNodes / Math.max(1, Date.now() - t0)); // nodes per ms, this machine

// Pass two: hand each cube a share of what is left, and re-measure this machine's throughput after every cube so
// the share self-corrects; the wall is what it must never overrun.
const order = ids.filter((id) => (best.get(id)?.length ?? 99) > GOOD_ENOUGH);
let spentNodes = 0;
let spentMs = 0;
for (let i = 0; i < order.length; i++) {
  const id = order[i];
  const left = WALL_MS - (Date.now() - t0);
  if (left < 400) break;
  const share = (left / (order.length - i)) * SAFETY;
  const rate = spentMs > 0 ? spentNodes / spentMs : rateNodesPerMs;
  const nodes = Math.max(1_000_000, Math.floor(rate * share));
  const started = Date.now();
  const r = solve(cubes.get(id), { maxLength: 22, nodes });
  spentNodes += r.nodes;
  spentMs += Math.max(1, Date.now() - started);
  const cur = best.get(id);
  if (r.moves && (!cur || r.moves.length < cur.length)) best.set(id, r.moves);
}

for (const id of ids) {
  const moves = best.get(id) ?? [];
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
const lens = ids.map((id) => best.get(id)?.length ?? 0);
console.error(`lens=${lens.join(',')} ms=${Date.now() - t0} rate=${Math.round(rateNodesPerMs)}k/ms`);

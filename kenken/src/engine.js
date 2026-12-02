// Cage-arithmetic puzzle engine: Latin-square generator, cage partitioner and a
// uniqueness-checking solver. Pure functions, no DOM, so it also runs in Node for tests.
const Engine = (() => {
  const popcount = m => { let c = 0; while (m) { m &= m - 1; c++; } return c; };

  function rng(seed) { // mulberry32, so a puzzle can be recreated from its seed
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const shuffle = (arr, r) => {
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    return arr;
  };

  // Random Latin square, filled cell by cell with backtracking.
  function latin(n, r) {
    const g = new Array(n * n).fill(0), row = new Array(n).fill(0), col = new Array(n).fill(0);
    const order = [];
    for (let v = 1; v <= n; v++) order.push(v);
    function fill(i) {
      if (i === n * n) return true;
      const y = Math.floor(i / n), x = i % n;
      for (const v of shuffle(order.slice(), r)) {
        const b = 1 << v;
        if ((row[y] | col[x]) & b) continue;
        g[i] = v; row[y] |= b; col[x] |= b;
        if (fill(i + 1)) return true;
        row[y] &= ~b; col[x] &= ~b;
      }
      g[i] = 0;
      return false;
    }
    fill(0);
    return g;
  }

  // Cage sizes by difficulty: weights for sizes 1..5.
  const SIZE_WEIGHTS = {
    easy:   [3, 6, 3, 1, 0],
    medium: [1, 5, 5, 2, 0],
    hard:   [0.4, 3, 5, 4, 1.5],
  };
  const pickWeighted = (w, r) => {
    let t = 0; for (const x of w) t += x;
    let k = r() * t;
    for (let i = 0; i < w.length; i++) { k -= w[i]; if (k < 0) return i + 1; }
    return w.length;
  };

  function partition(n, difficulty, r) {
    const owner = new Array(n * n).fill(-1), cages = [];
    const neighbors = i => {
      const y = Math.floor(i / n), x = i % n, out = [];
      if (y > 0) out.push(i - n); if (y < n - 1) out.push(i + n);
      if (x > 0) out.push(i - 1); if (x < n - 1) out.push(i + 1);
      return out;
    };
    const cells = shuffle([...Array(n * n).keys()], r);
    const w = SIZE_WEIGHTS[difficulty];
    for (const start of cells) {
      if (owner[start] !== -1) continue;
      const id = cages.length, cage = [start];
      owner[start] = id;
      const want = Math.min(pickWeighted(w, r), n === 3 ? 3 : 5);
      while (cage.length < want) {
        const opts = [];
        for (const c of cage) for (const nb of neighbors(c)) if (owner[nb] === -1 && !opts.includes(nb)) opts.push(nb);
        if (!opts.length) break;
        const nb = opts[Math.floor(r() * opts.length)];
        owner[nb] = id; cage.push(nb);
      }
      cages.push(cage);
    }
    // Fold leftover singletons into a neighbor when the difficulty wants few givens.
    const maxSingles = { easy: Math.ceil(n * 0.6), medium: Math.ceil(n * 0.3), hard: 1 }[difficulty];
    let singles = cages.filter(c => c.length === 1);
    shuffle(singles, r);
    while (singles.length > maxSingles) {
      const single = singles.pop();
      if (single.length !== 1) continue; // already absorbed a neighbor
      const [cell] = single, from = owner[cell];
      const nbCages = neighbors(cell).map(nb => owner[nb]).filter(o => o !== from && cages[o].length < 5);
      if (!nbCages.length) continue;
      const to = nbCages[Math.floor(r() * nbCages.length)];
      cages[to].push(cell); cages[from] = []; owner[cell] = to;
    }
    const out = cages.filter(c => c.length).map(c => c.sort((a, b) => a - b));
    if (out.reduce((t, c) => t + c.length, 0) !== n * n) throw new Error('partition lost a cell');
    return out;
  }

  function assignOps(cages, sol, difficulty, r) {
    return cages.map(cells => {
      const vals = cells.map(i => sol[i]);
      if (cells.length === 1) return { cells, op: '', target: vals[0] };
      const sum = vals.reduce((a, b) => a + b, 0), prod = vals.reduce((a, b) => a * b, 1);
      if (cells.length === 2) {
        const [a, b] = [Math.max(...vals), Math.min(...vals)];
        const roll = r();
        if (a % b === 0 && roll < 0.45) return { cells, op: '÷', target: a / b };
        if (roll < 0.75) return { cells, op: '−', target: a - b };
        return r() < 0.5 ? { cells, op: '+', target: sum } : { cells, op: '×', target: prod };
      }
      const mulBias = difficulty === 'easy' ? 0.35 : 0.5;
      if (prod <= 3000 && r() < mulBias) return { cells, op: '×', target: prod };
      return { cells, op: '+', target: sum };
    });
  }

  // For each cage, every value tuple that meets its arithmetic and doesn't repeat
  // a value within a row or column of the cage.
  function cageTuples(n, cage) {
    const { cells, op, target } = cage, k = cells.length, out = [];
    const ys = cells.map(i => Math.floor(i / n)), xs = cells.map(i => i % n);
    const cur = new Array(k);
    const ok = () => {
      if (op === '' ) return cur[0] === target;
      if (op === '+') return cur.reduce((a, b) => a + b, 0) === target;
      if (op === '×') return cur.reduce((a, b) => a * b, 1) === target;
      const a = Math.max(cur[0], cur[1]), b = Math.min(cur[0], cur[1]);
      if (op === '−') return a - b === target;
      if (op === '÷') return a === b * target;
      return false;
    };
    (function rec(j, partial) {
      if (j === k) { if (ok()) out.push(cur.slice()); return; }
      for (let v = 1; v <= n; v++) {
        let clash = false;
        for (let m = 0; m < j; m++) if (cur[m] === v && (ys[m] === ys[j] || xs[m] === xs[j])) { clash = true; break; }
        if (clash) continue;
        if (op === '+' && partial + v + (k - j - 1) > target) break;
        if (op === '×' && target % v !== 0) continue;
        cur[j] = v;
        rec(j + 1, op === '+' ? partial + v : partial);
      }
    })(0, 0);
    return out;
  }

  // Count solutions (stopping at `limit`). Propagates cage tuples, row/column
  // eliminations and hidden singles, then branches on the cell with fewest options.
  function solve(n, cages, limit = 2, budget = 2e5) {
    const N = n * n, full = ((1 << (n + 1)) - 1) & ~1;
    const tuples = cages.map(c => cageTuples(n, c));
    const cageOf = new Array(N);
    cages.forEach((c, ci) => c.cells.forEach(i => { cageOf[i] = ci; }));
    const units = [];
    for (let y = 0; y < n; y++) units.push([...Array(n).keys()].map(x => y * n + x));
    for (let x = 0; x < n; x++) units.push([...Array(n).keys()].map(y => y * n + x));
    let count = 0, first = null, second = null, steps = 0, aborted = false;

    // Returns false on contradiction. Mutates masks and live.
    function propagate(masks, live, dirty) {
      let changed = true;
      while (changed) {
        changed = false;
        for (let ci = 0; ci < cages.length; ci++) {
          if (!dirty[ci]) continue;
          dirty[ci] = 0;
          const cells = cages[ci].cells, t = tuples[ci], keep = [];
          const union = new Array(cells.length).fill(0);
          for (const ti of live[ci]) {
            const tu = t[ti];
            let ok = true;
            for (let j = 0; j < cells.length; j++) if (!(masks[cells[j]] & (1 << tu[j]))) { ok = false; break; }
            if (!ok) continue;
            keep.push(ti);
            for (let j = 0; j < cells.length; j++) union[j] |= 1 << tu[j];
          }
          if (!keep.length) return false;
          if (keep.length !== live[ci].length) live[ci] = keep;
          for (let j = 0; j < cells.length; j++) {
            const m = masks[cells[j]] & union[j];
            if (m !== masks[cells[j]]) { masks[cells[j]] = m; }
          }
        }
        for (const u of units) {
          let seenOnce = 0, seenTwice = 0, fixed = 0;
          for (const i of u) {
            const m = masks[i];
            if (!(m & (m - 1))) { if (fixed & m) return false; fixed |= m; }
            seenTwice |= seenOnce & m; seenOnce |= m;
          }
          if ((seenOnce & full) !== full) return false;
          const hidden = seenOnce & ~seenTwice & ~fixed;
          for (const i of u) {
            const m = masks[i];
            if (!(m & (m - 1))) continue;
            let nm = m & ~fixed;
            if (nm & hidden) nm &= hidden;
            if (!nm) return false;
            if (nm !== m) { masks[i] = nm; dirty[cageOf[i]] = 1; changed = true; }
          }
        }
      }
      return true;
    }

    function rec(masks, live, dirty) {
      if (aborted || count >= limit) return;
      if (++steps > budget) { aborted = true; return; }
      if (!propagate(masks, live, dirty)) return;
      let best = -1, bc = 99;
      for (let i = 0; i < N; i++) {
        const c = popcount(masks[i]);
        if (c > 1 && c < bc) { bc = c; best = i; if (c === 2) break; }
      }
      if (best < 0) {
        count++;
        const g = masks.map(m => 31 - Math.clz32(m));
        if (!first) first = g; else if (!second) second = g;
        return;
      }
      let m = masks[best];
      while (m) {
        const b = m & -m; m &= m - 1;
        const nm = masks.slice(); nm[best] = b;
        const d = new Uint8Array(cages.length); d[cageOf[best]] = 1;
        rec(nm, live.slice(), d);
        if (count >= limit || aborted) return;
      }
    }
    rec(new Array(N).fill(full), tuples.map(t => t.map((_, i) => i)), new Uint8Array(cages.length).fill(1));
    return { count, solution: first, other: second, aborted };
  }

  // Operation choices for a cage whose solution values are `vals`, excluding any
  // the rival values `alt` would also satisfy.
  function opsFor(vals, alt) {
    const calc = (op, v) => {
      if (op === '+') return v.reduce((a, b) => a + b, 0);
      if (op === '×') return v.reduce((a, b) => a * b, 1);
      const a = Math.max(v[0], v[1]), b = Math.min(v[0], v[1]);
      if (op === '−') return a - b;
      return a % b === 0 ? a / b : null;
    };
    const ops = vals.length === 2 ? ['−', '÷', '+', '×'] : ['+', '×'];
    return ops.filter(op => {
      const t = calc(op, vals);
      if (t === null || (op === '×' && t > 3000)) return false;
      return !alt || calc(op, alt) !== t;
    }).map(op => ({ op, target: calc(op, vals) }));
  }

  // Split a cage: `cell` pairs with one neighbor from the same cage; the rest
  // falls into its connected pieces.
  function splitCage(n, cells, cell, r) {
    const adj = (a, b) => (Math.abs(a - b) === n) || (Math.abs(a - b) === 1 && Math.floor(a / n) === Math.floor(b / n));
    const mates = cells.filter(c => c !== cell && adj(c, cell));
    const pair = mates.length ? [cell, mates[Math.floor(r() * mates.length)]] : [cell];
    let rest = cells.filter(c => !pair.includes(c));
    const pieces = [pair];
    while (rest.length) {
      const comp = [rest[0]];
      for (let k = 0; k < comp.length; k++) for (const c of rest) if (!comp.includes(c) && adj(c, comp[k])) comp.push(c);
      pieces.push(comp);
      rest = rest.filter(c => !comp.includes(c));
    }
    return pieces.map(p => p.sort((a, b) => a - b));
  }

  // Build a puzzle with exactly one solution. When a layout allows a second
  // solution, repair the cage where the two disagree and check again.
  function generate(n, difficulty = 'medium', seed = (Math.random() * 2 ** 32) >>> 0) {
    const r = rng(seed);
    let maxGivens = Math.ceil(n * { easy: 1, medium: 0.6, hard: 0.35 }[difficulty]);
    const opChange = { easy: 0.6, medium: 0.8, hard: 0.95 }[difficulty];
    for (let attempt = 0; attempt < 300; attempt++) {
      if (attempt === 250) maxGivens = n * n; // never fail outright
      const sol = latin(n, r);
      let cages = assignOps(partition(n, difficulty, r), sol, difficulty, r);
      for (let fix = 0; fix < 4 * n; fix++) {
        const res = solve(n, cages, 2, 4000);
        if (res.aborted) break;
        if (res.count === 1) {
          if (cages.filter(c => c.cells.length === 1).length <= maxGivens) return { n, difficulty, seed, cages, solution: sol };
          break; // unique but too easy for this level; try a fresh layout
        }
        const alt = res.solution.some((v, i) => v !== sol[i]) ? res.solution : res.other;
        const diff = [];
        for (let i = 0; i < n * n; i++) if (alt[i] !== sol[i]) diff.push(i);
        const cell = diff[Math.floor(r() * diff.length)];
        const ci = cages.findIndex(c => c.cells.includes(cell));
        const cage = cages[ci];
        const choices = cage.cells.length > 1
          ? opsFor(cage.cells.map(i => sol[i]), cage.cells.map(i => alt[i])).filter(o => o.op !== cage.op)
          : [];
        if (choices.length && r() < opChange) {
          cages[ci] = { cells: cage.cells, ...choices[Math.floor(r() * choices.length)] };
        } else if (cage.cells.length > 1) {
          const pieces = splitCage(n, cage.cells, cell, r).map(cells => {
            const vals = cells.map(i => sol[i]);
            if (cells.length === 1) return { cells, op: '', target: vals[0] };
            const o = opsFor(vals, cells.map(i => alt[i]));
            const pick = o.length ? o[Math.floor(r() * o.length)] : opsFor(vals)[0];
            return { cells, ...pick };
          });
          cages = cages.filter((_, k) => k !== ci).concat(pieces);
        } else break; // a given that still differs can't happen; start over
      }
    }
    throw new Error('could not generate a unique puzzle');
  }

  return { _assign: assignOps, generate, solve, cageTuples, latin, partition, rng, popcount };
})();
if (typeof module !== 'undefined') module.exports = Engine;

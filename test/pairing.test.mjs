import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync(new URL('../src/app/regroup.js',import.meta.url),'utf8')
const regroup=Function('"use strict";\n'+source+';return regroupRows')()
const pic=(sig,name='photo')=>Object.freeze({sig,name})
const score = (x, y) => Math.abs(x - y)
const run = (rows, side, extra = [], measure = score) => regroup(rows, side, extra, measure)
const freeze = rows => Object.freeze(rows.map(row => Object.freeze(row)))
const sides = ['a', 'mid', 'b']
const seq = (n, f) => Array.from({length: n}, (_, i) => f(i))
function random(seed) {
  return n => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return Math.floor(seed / 4294967296 * n)
  }
}
function protectedRow(r) {
  return !!(r.reviewed || r.name || r.note || r.mid || r.manual)
}
function conservation(rows, side, extra, out) {
  assert.ok(out.length <= 30)
  assert.notEqual(out, rows)
  for (const row of out) {
    assert.ok(row.a || row.b)
    assert.ok(!rows.includes(row))
    if (!row.a || !row.b) assert.ok(!row.reviewed)
  }
  for (const k of sides) {
    const inPhotos = rows.map(r => r[k]).filter(Boolean).concat(side === k ? extra : [])
    const remaining = new Set(inPhotos)
    assert.equal(inPhotos.length, remaining.size)
    for (const r of out) if (r[k]) {
      assert.ok(remaining.delete(r[k]), 'Repeated, moved to a different stage, or unknown photo')
    }
    assert.equal(remaining.size, 0, 'Missing photo from stage ' + k)
  }
  const marked = rows.filter(protectedRow)
  assert.equal(out.filter(protectedRow).length, marked.length)
  let last = -1
  for (const original of marked) {
    const index = out.findIndex(r => original.a ? r.a === original.a : r.b === original.b)
    assert.ok(index > last, 'Marked rows must retain their relative order')
    last = index
    const next = out[index]
    for (const k of sides) if (original[k]) assert.equal(next[k], original[k])
    for (const k of ['name', 'note', 'manual', 'mid']) assert.equal(next[k], original[k])
    assert.equal(!!next.reviewed, !!original.reviewed)
  }
}
const flags = {
  name: () => ({name: '车道 🌱'}),
  note: () => ({note: '已冲洗第二遍'}),
  mid: () => ({mid: pic(9)}),
  manual: () => ({manual: true}),
  all: () => ({name: '门口', note: '台阶', mid: pic(8), manual: true})
}
for (const [flag, fields] of Object.entries(flags)) {
  test('after-only ' + flag + ' survives pairing with an existing before', () => {
    const a = pic(3), old = pic(10), b = pic(3)
    const rows = freeze([{a, b: old}, {b, ...fields()}])
    const out = run(rows)
    conservation(rows, undefined, [], out)
    assert.equal(out.length, 2)
    assert.equal(out.find(r => r.b === b).a, a)
    assert.ok(!out.find(r => r.b === old).a)
  })
  test('before-only ' + flag + ' survives pairing with an existing after', () => {
    const a = pic(1), old = pic(20), b = pic(1)
    const rows = freeze([{a: old, b}, {a, ...fields()}])
    const out = run(rows)
    conservation(rows, undefined, [], out)
    assert.equal(out.find(r => r.b === b).a, a)
    assert.ok(!out.find(r => r.a === old).b)
  })
  test('complete ' + flag + ' pair stays together even at high cost', () => {
    const rows = freeze([{a: pic(1), b: pic(9), ...fields()}, {a: pic(9), b: pic(1)}])
    const out = run(rows)
    conservation(rows, undefined, [], out)
    assert.equal(out[0].a, rows[0].a)
    assert.equal(out[0].b, rows[0].b)
  })
}

test('reviewed rows and protected pairs bypass scoring and return isolated row objects', () => {
  const rows = freeze([{a: pic(5), b: pic(1), reviewed: true}, {a: pic(1), b: pic(5), manual: true}])
  const out = run(rows, undefined, [], () => assert.fail('Scored a fixed pair'))
  conservation(rows, undefined, [], out)
  assert.deepEqual(out, rows)
  out[0].b = pic(99)
  assert.equal(rows[0].b.sig, 1)
})
test('two protected singles can only be completed by independent donations', () => {
  const rows = freeze([{b: pic(5), note: '外墙', mid: pic(7)}, {a: pic(5), name: '地面', mid: pic(9)}])
  const first = run(rows, undefined, [], () => assert.fail('Scored a forbidden edge'))
  conservation(rows, undefined, [], first)
  assert.equal(first.length, 2)
  const extraA = [pic(30)]
  const second = run(first, 'a', extraA)
  conservation(first, 'a', extraA, second)
  assert.equal(second[0].a, extraA[0])
  assert.ok(!second[1].b)
  const extraB = [pic(70)]
  const third = run(second, 'b', extraB)
  conservation(second, 'b', extraB, third)
  assert.equal(third[1].b, extraB[0])
  assert.ok(third.every(r => r.a && r.b && !r.reviewed))
})
test('unmarked rows are still globally rematched with locked rows interleaved', () => {
  const rows = freeze([
    {a: pic(1), b: pic(2), name: '', note: '', manual: false},
    {a: pic(1), b: pic(3), reviewed: true},
    {a: pic(2), b: pic(1)}, {a: pic(3), b: pic(2), manual: true}
  ])
  const out = run(rows)
  conservation(rows, undefined, [], out)
  assert.equal(out[0].b, rows[2].b)
  assert.equal(out[2].b, rows[0].b)
  assert.equal(out[1].reviewed, true)
})
test('global assignment avoids the cheaper first edge if the second would be costly', () => {
  const matrix = [[1, 2], [3, 99]]
  const rows = [{a: pic(0)}, {a: pic(1)}]
  const extra = [pic(0), pic(1)]
  const out = run(rows, 'b', extra, (x, y) => matrix[x][y])
  conservation(rows, 'b', extra, out)
  assert.equal(out[0].b, extra[1])
  assert.equal(out[1].b, extra[0])
})
test('empty job, one-sided inputs, null slots and ragged batches', () => {
  assert.deepEqual(run([]), [])
  for (const k of ['a', 'b']) {
    const photos = [pic(5), pic(3), pic(7)]
    const single = run([], k, photos)
    conservation([], k, photos, single)
    const other = k === 'a' ? 'b' : 'a'
    const rows = single.map(r => ({...r, [other]: null, mid: null}))
    const batch = [pic(7), pic(3)]
    const out = run(rows, other, batch)
    conservation(rows, other, batch, out)
    assert.equal(out.length, 3)
    assert.equal(out.find(r => !r[other])[k], photos[0])
  }
})
test('equal-looking photos are distinct imports and identical cost ties are deterministic', () => {
  const before = [pic(5), pic(5), pic(5)]
  const after = [pic(5), pic(5)]
  const rows = run([], 'a', before)
  const out = run(rows, 'b', after)
  conservation(rows, 'b', after, out)
  const again = run(rows, 'b', after)
  for (const [i, r] of out.entries()) for (const k of sides) assert.equal(r[k], again[i][k])
})
for (const k of ['a', 'b']) {
  test('30 reversed photos on each side, ' + k + ' imported first, no 31st accepted', () => {
    const first = seq(30, i => pic(i))
    const second = seq(30, i => pic(29 - i))
    const other = k === 'a' ? 'b' : 'a'
    const rows = run([], k, first)
    const out = run(rows, other, second)
    conservation(rows, other, second, out)
    assert.equal(out.length, 30)
    assert.ok(out.every(r => r.a.sig === r.b.sig))
    assert.throws(() => run(out, k, [pic(31)]), {code: 'LIMIT'})
    assert.throws(() => run([], k, first.concat(pic(31))), {code: 'LIMIT'})
  })
}
test('30 independent annotated singles fill to 30 triplets in two batches', () => {
  const rows = freeze(seq(30, i => ({
    [i < 15 ? 'a' : 'b']: pic(i), name: String(i), mid: pic(50 + i)
  })))
  const addA = seq(15, i => pic(29 - i)), addB = seq(15, i => pic(14 - i))
  const first = run(rows, 'a', addA)
  conservation(rows, 'a', addA, first)
  const out = run(first, 'b', addB)
  conservation(first, 'b', addB, out)
  assert.equal(out.length, 30)
  assert.ok(out.every(r => r.a.sig === r.b.sig && r.mid.sig === r.a.sig + 50))
})
test('invalid input, a repeated object, and invalid scoring fail atomically', () => {
  const a = pic(1), b = pic(2), rows = freeze([{a, b}])
  for (const invalid of [null, {}, [{}], [null], [{mid: pic(4)}], [{a, reviewed: true}],
    [{a: false}], [{a: 'x'}], [{b: []}], Array(2)]) {
    assert.throws(() => run(invalid), {code: 'INVALID'})
  }
  for (const invalid of [[undefined, [pic(4)]], ['mid', [pic(9)]], ['a', null], ['b', [null]]]) {
    assert.throws(() => run(rows, ...invalid), {code: 'INVALID'})
  }
  for (const invalid of [[{a, b: a}], [{a, mid: a}], [{a}, {b: a}], [{b}, {b}]]) {
    assert.throws(() => run(invalid), {code: 'REUSED'})
  }
  assert.throws(() => run(rows, 'b', [a]), {code: 'REUSED'})
  assert.throws(() => run([], 'a', [a, a]), {code: 'REUSED'})
  assert.throws(() => run(seq(31, i => ({a: pic(i)}))), {code: 'LIMIT'})
  for (const d of [NaN, Infinity, -Infinity, -1, null, undefined, '0']) {
    assert.throws(() => run(rows, undefined, [], () => d), {code: 'COST'})
  }
  assert.throws(() => run(rows, undefined, [], () => { throw Error('boom') }), /boom/)
  assert.deepEqual(rows, [{a, b}])
})

// Independent oracle enumerating every legal partial assignment with no padding,
// no cost penalties, and no calls to the app's or candidate's assignment code.
function optimum(rows, side, extra, measure) {
  const locked = rows.filter(r => protectedRow(r) && r.a && r.b)
  const open = rows.filter(r => !locked.includes(r))
  const protectedShots = new Set(open.filter(protectedRow).map(r => r.a || r.b))
  const photos = k => open.map(r => r[k]).filter(Boolean).concat(k === side ? extra : [])
  const left = photos('a'), right = photos('b')
  const used = new Set()
  let best = {pairs: -1, cost: Infinity}
  function search(i, pairs, cost) {
    if (i === left.length) {
      if (pairs > best.pairs || (pairs === best.pairs && cost < best.cost)) {
        best = {pairs, cost}
      }
      return
    }
    search(i + 1, pairs, cost)
    const a = left[i]
    for (const b of right) {
      if (used.has(b) || (protectedShots.has(a) && protectedShots.has(b))) continue
      used.add(b)
      search(i + 1, pairs + 1, cost + measure(a.sig, b.sig))
      used.delete(b)
    }
  }
  search(0, locked.length, locked.reduce((sum, r) => sum + measure(r.a.sig, r.b.sig), 0))
  return best
}
function compareToOracle(rows, side, extra, measure) {
  const out = run(freeze(rows), side, Object.freeze(extra), measure)
  conservation(rows, side, extra, out)
  const pairs = out.filter(r => r.a && r.b)
  const cost = pairs.reduce((sum, r) => sum + measure(r.a.sig, r.b.sig), 0)
  assert.deepEqual({pairs: pairs.length, cost}, optimum(rows, side, extra, measure))
}
function rowKind(kind, left, right) {
  const a = pic(left), b = pic(right)
  return [
    {a}, {b}, {a, b}, {a, name: 'A'}, {b, mid: pic(13)},
    {a, b, manual: true}, {a, b, reviewed: true}
  ][kind]
}
test('all 0..3-row layouts, five import patterns and two cost tables match exhaustive search', t => {
  let count = 0
  for (let n = 0; n <= 3; n++) for (let mask = 0; mask < 7 ** n; mask++) {
    const rows = seq(n, i => rowKind(Math.floor(mask / (7 ** i)) % 7, i, 4 - i))
    for (const [side, added] of [[undefined, 0], ['a', 1], ['b', 1], ['a', 2], ['b', 2]]) {
      const extra = seq(added, i => pic(8 + i))
      for (const measure of [() => 0, (a, b) => (a * 5 + b * 3 + a * b) % 11]) {
        compareToOracle(rows, side, extra, measure)
        count++
      }
    }
  }
  assert.equal(count, 4000)
  t.diagnostic(count + ' exhaustive layout comparisons')
})
test('2,000 seeded irregular layouts match exhaustive search with asymmetric costs', () => {
  const rand = random(20261216)
  for (let round = 0; round < 2000; round++) {
    const table = seq(8, () => seq(8, () => rand(20)))
    const rows = seq(rand(6), () => rowKind(rand(7), rand(8), rand(8)))
    const extra = seq(rand(3), () => pic(rand(8)))
    const side = rand(2) ? 'a' : 'b'
    compareToOracle(rows, side, extra, (a, b) => table[a][b])
  }
})
test('10,000 jobs with ties do not move any photo on an immediate second rematch', () => {
  const rand = random(131359181)
  for (let job = 0; job < 10000; job++) {
    const rows = seq(rand(8) + 1, () => {
      const a = rand(5), b = rand(5)
      return rowKind(rand(7), a, b)
    })
    const first = run(freeze(rows)), second = run(freeze(first))
    conservation(first, undefined, [], second)
    assert.equal(first.length, second.length)
    for (const [i, row] of first.entries()) {
      for (const k of sides) assert.equal(second[i][k], row[k])
    }
  }
})
test('500 full-size shuffled jobs keep all marked metadata through repeated imports', () => {
  const rand = random(673)
  for (let job = 0; job < 500; job++) {
    let rows = freeze(seq(30, i => rowKind(rand(7), i, rand(30))))
    for (const side of ['a', 'b']) {
      const extra = seq(30 - rows.filter(r => r[side]).length, () => pic(rand(30)))
      const out = run(rows, side, Object.freeze(extra))
      conservation(rows, side, extra, out)
      rows = freeze(out)
    }
    const out = run(rows)
    conservation(rows, undefined, [], out)
    assert.equal(out.length, 30)
    assert.ok(out.every(r => r.a && r.b))
  }
})

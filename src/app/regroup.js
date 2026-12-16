// Load after core.js. Pass a pure score(sigA, sigB) in tests.
// Returns fresh rows sharing immutable photos. Recompute review hints in refresh().
function regroupRows(rows, side, extra = [], measure = distance) {
  const check = (ok, code = 'INVALID') => {
    if (!ok) throw Object.assign(new Error('RinsePair ' + code), {code})
  }
  const object = x => x !== null && typeof x === 'object' && !Array.isArray(x)
  check(Array.isArray(rows) && Array.isArray(extra) && typeof measure === 'function')
  check(side === 'a' || side === 'b' || (side === undefined && !extra.length))
  check(rows.length <= 30 && extra.length <= 30, 'LIMIT')

  const seen = new Set(), a = [], b = [], slots = Array(rows.length), tail = []
  let fixed = 0, marked = 0
  function record(photo) {
    check(object(photo))
    check(!seen.has(photo), 'REUSED')
    seen.add(photo)
  }
  for (const [i, row] of rows.entries()) {
    check(object(row) && (row.a != null || row.b != null))
    check(!row.reviewed || (row.a && row.b))
    for (const k of ['a', 'mid', 'b']) if (row[k] != null) record(row[k])
    const keep = !!(row.reviewed || row.manual || row.name || row.note || row.mid)
    if (keep && row.a && row.b) {
      slots[i] = {...row}
      fixed++
      continue
    }
    if (keep) marked++
    // A flexible complete row owns only one position, associated with its before.
    if (row.a) a.push({photo: row.a, index: i, keep, previous: row.b ? b.length : -1})
    if (row.b) b.push({photo: row.b, index: row.a ? -1 : i, keep})
  }
  for (const photo of extra) {
    record(photo)
    const batch = side === 'a' ? a : b
    batch.push({photo, index: -1, keep: false})
  }

  // Each marked single needs its own row. All other cross-side edges are legal,
  // so this is also the minimum possible number of rows under those constraints.
  const n = Math.max(a.length, b.length, marked)
  check(fixed + n <= 30, 'LIMIT')
  const cost = a.map(x => b.map(y => {
    if (x.keep && y.keep) return Infinity
    const d = measure(x.photo.sig, y.photo.sig)
    check(Number.isFinite(d) && d >= 0, 'COST')
    return d
  }))
  // Minimum-cost assignment with forbidden edges and zero-cost missing shots.
  const zeros = () => Array(n + 1).fill(0)
  const u = zeros(), v = zeros(), p = zeros(), prev = zeros()
  for (let i = 1; i <= n; i++) {
    p[0] = i
    let j = 0
    const used = zeros(), min = zeros().fill(Infinity)
    do {
      used[j] = 1
      let next = 0, delta = Infinity
      for (let k = 1; k <= n; k++) if (!used[k]) {
        const c = (cost[p[j] - 1]?.[k - 1] ?? 0) - u[p[j]] - v[k]
        if (c < min[k]) { min[k] = c; prev[k] = j }
        if (min[k] < delta) { delta = min[k]; next = k }
      }
      check(Number.isFinite(delta), 'COST')
      for (let k = 0; k <= n; k++) {
        if (used[k]) { u[p[k]] += delta; v[k] -= delta }
        else min[k] -= delta
      }
      j = next
    } while (p[j])
    do { const k = prev[j]; p[j] = p[k]; j = k } while (j)
  }
  const partner = []
  for (let k = 1; k <= n; k++) partner[p[k] - 1] = k - 1
  // Equal scores are common for duplicate images. If the existing grouping
  // already has maximum cardinality and minimum cost, preserve it on rematch.
  if (!extra.length && rows.length === fixed + n) {
    let oldCost = 0, bestCost = 0
    for (let i = 0; i < a.length; i++) {
      oldCost += cost[i][a[i].previous] ?? 0
      bestCost += cost[i][partner[i]] ?? 0
    }
    if (Number.isFinite(oldCost) && oldCost === bestCost) return rows.map(r => ({...r}))
  }
  for (let i = 0; i < n; i++) {
    const x = a[i], y = b[partner[i]]
    check((x || y) && !(x?.keep && y?.keep))
    const owner = y?.keep ? y : x?.index >= 0 ? x : y
    const index = owner?.index ?? -1
    const row = {...rows[index], a: x?.photo, b: y?.photo, reviewed: false}
    delete row.review
    if (index < 0) tail.push(row)
    else {
      check(!slots[index])
      slots[index] = row
    }
  }
  const result = slots.filter(Boolean).concat(tail)
  check(result.length === fixed + n)
  return result
}

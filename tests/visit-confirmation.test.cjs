// From repository root: node --test tests/visit-confirmation.test.cjs
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')
const jsx = require('react/jsx-runtime')
const { renderToStaticMarkup } = require('react-dom/server')
const read = path => fs.readFileSync(path, 'utf8')
function compile(source) {
  const result = ts.transpileModule(source, {
    fileName: 'screen.tsx', reportDiagnostics: true,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  })
  assert.equal(result.diagnostics.length, 0)
  return result.outputText
}
const source = read('features/storefront/screens/index.tsx')
const start = source.indexOf('const VISIT_TEXT:')
const end = source.indexOf('\n}', source.indexOf('export async function VisitScreen(', start))
assert.ok(start >= 0 && end > start)
const js = compile(source.slice(start, end + 2))
const now = Date.parse('2026-12-16T12:00Z')
function arrival(delta) {
  const startsAt = new Date(now + delta)
  return { date: startsAt, startsAt, endsAt: new Date(now + delta + 3600000), label: 'Morning' }
}
async function screen(status, visitStatus, window = arrival(60000), booked = true) {
  const exports = {}
  const visits = Array.isArray(visitStatus) ? visitStatus : visitStatus ? [visitStatus] : []
  const job = { status, publicCode: 'J-TEST-1234', visits: visits.map(status => ({ status, assignments: [], window })) }
  vm.runInNewContext(js, {
    exports, require(name) { assert.equal(name, 'react/jsx-runtime'); return jsx },
    Date: { now: () => now }, db: () => ({ job: { findUnique: async ({ select }) => ({ ...job, visits: job.visits.slice(0, select.visits.take) }) } }),
    getCompany: async () => ({ timeZone: 'UTC' }), zoneLabel: () => 'UTC',
    container: '', dayText: () => 'Wednesday', timeText: () => 'Noon',
    PageTitle: ({ title, lead }) => jsx.jsx('h1', { children: [title, lead] }),
  })
  return renderToStaticMarkup(await exports.VisitScreen({ code: job.publicCode, booked }))
}
for (const [status, visit] of [['completed', 'done'], ['closed', 'done'], ['on_hold', 'scheduled'], ['awaiting_inspection', 'done'], ['in_progress', 'working'], ['booked', null], ['cancelled', 'cancelled']]) {
  test('a saved link cannot confirm ' + status + '/' + visit, async () => {
    assert.doesNotMatch(await screen(status, visit), /You’re booked|Keep this code/)
  })
}
test('hold replaces the scheduled status and obsolete arrival instructions', async () => {
  const html = await screen('on_hold', 'scheduled')
  assert.match(html, /On hold/)
  assert.doesNotMatch(html, /Before we arrive|Window opens|Scheduled/)
})
test('a newer scheduled row does not hide work underway', async () => {
  const html = await screen('in_progress', ['scheduled', 'working'])
  assert.match(html, /Work under way/)
  assert.doesNotMatch(html, /You’re booked/)
})
test('ambiguous or truncated history does not guess a confirmation', async () => {
  for (const statuses of [['working', 'paused'], Array(9).fill('scheduled')]) {
    const html = await screen('scheduled', statuses)
    assert.match(html, /Check with the office/)
    assert.doesNotMatch(html, /You’re booked/)
  }
})
test('past or missing windows do not confirm', async () => {
  for (const window of [arrival(-7200000), null]) assert.doesNotMatch(await screen('booked', 'unassigned', window), /You’re booked/)
})
test('new future appointment still confirms only with the booking flag', async () => {
  assert.match(await screen('booked', 'unassigned'), /You’re booked/)
  assert.doesNotMatch(await screen('booked', 'unassigned', arrival(60000), false), /You’re booked/)
})

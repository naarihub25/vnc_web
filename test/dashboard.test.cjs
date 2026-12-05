/* eslint-disable @typescript-eslint/no-require-imports -- Node 20 test harness registers TS compilation before loading source modules. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
// Run the actual TS modules on the project's Node 20 runtime without a new test dependency.
for (const extension of ['.ts', '.tsx']) require.extensions[extension] = (module, filename) => {
  const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  module._compile(output, filename);
};
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...args) {
  return resolve.call(this, request.startsWith('@/') ? path.join(__dirname, '../src', request.slice(2)) : request, ...args);
};
const { fetchDashboardSummary, parseDashboardSummary } = require('../src/lib/dashboard.ts');
const { DashboardSummaryView } = require('../src/components/admin/DashboardSummary.tsx');
const { renderToStaticMarkup } = require('react-dom/server');
const React = require('react');
const populated = () => ({ categories: { total: 1234 }, products: { total: 184 }, users: { total: 12, roleCount: 3, byRole: { admin: 2, retailUser: 5, wholesaleUser: 0, guestUser: 4 }, other: 1 }, orders: { total: 42 }, generatedAt: '2026-12-05T06:00:00.000Z' });
const empty = () => ({ categories: { total: 0 }, products: { total: 0 }, users: { total: 0, roleCount: 0, byRole: { admin: 0, retailUser: 0, wholesaleUser: 0, guestUser: 0 }, other: 0 }, orders: { total: 0 }, generatedAt: '2026-12-05T06:00:00.000Z' });
function render(state) { return renderToStaticMarkup(React.createElement(DashboardSummaryView, { state, onRefresh() {} })).replace(/<style[^>]*>[\s\S]*?<\/style>/g, ''); }
test('populated dashboard maps counts, user role breakdown and navigation', () => {
  const html = render({ loading: false, data: parseDashboardSummary(populated()), error: '' });
  for (const count of ['1,234', '184', '3 roles', '42']) assert.ok(html.includes(count));
  assert.match(html, /12.*users.*total/);
  for (const page of ['categories', 'products', 'users', 'orders']) assert.ok(html.includes(`href="/admin/${page}"`));
  for (const value of ['Admins: 2', 'Retail users: 5', 'Wholesale users: 0', 'Guests: 4', 'Other / legacy users: 1']) assert.ok(html.includes(value));
  assert.match(html, /Last updated:/);
});
test('empty database preserves zero counts and singular role grammar', () => {
  const html = render({ loading: false, data: empty(), error: '' });
  assert.match(html, /0 roles/); assert.doesNotMatch(html, /Unavailable/);
  const one = empty(); one.users = { ...one.users, total: 1, roleCount: 1, byRole: { ...one.users.byRole, admin: 1 } };
  assert.match(render({ loading: false, data: one, error: '' }), /1 role</);
});
test('loading uses skeletons; errors expose retry without fabricated zeros or stale totals', () => {
  const loading = render({ loading: true, data: null, error: '' });
  assert.match(loading, /MuiSkeleton/); assert.match(loading, /aria-busy="true"/);
  assert.doesNotMatch(loading, /0 roles/);
  const failed = render({ loading: false, data: populated(), error: 'Service unavailable' });
  assert.match(failed, /Service unavailable/); assert.match(failed, /Retry/); assert.match(failed, /Refresh/);
  assert.equal((failed.match(/>Unavailable</g) || []).length, 4);
  assert.doesNotMatch(failed, /3 roles|1,234|0 roles/);
});
test('API client requests summary without query, handles failures and succeeds on retry', async t => {
  const original = global.fetch; t.after(() => { global.fetch = original; });
  let attempts = 0;
  global.fetch = async (url, options) => {
    assert.equal(new URL(url).pathname, '/api/admin/dashboard'); assert.equal(new URL(url).search, ''); assert.equal(options.cache, 'no-store');
    attempts++;
    return attempts === 1 ? { ok: false, json: async () => ({ error: 'Database unavailable' }) } : { ok: true, json: async () => populated() };
  };
  await assert.rejects(fetchDashboardSummary(), /Database unavailable/);
  assert.deepEqual(await fetchDashboardSummary(), populated()); assert.equal(attempts, 2);
  for (const invalid of [null, {}, { ...populated(), categories: { total: -1 } }, { ...populated(), generatedAt: 'bad' }, { ...populated(), users: { total: 0 } }]) assert.throws(() => parseDashboardSummary(invalid), /invalid summary/);
});

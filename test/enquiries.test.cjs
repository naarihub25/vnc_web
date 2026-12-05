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
const { enquiryPayload, emptyEnquiry, statusPayload, transitions, enquiryApi, ApiError } = require('../src/lib/enquiries.ts');
const { EnquiryForm } = require('../src/components/enquiries/EnquiryForm.tsx');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const base = () => ({ ...emptyEnquiry(), name: ' Customer ', email: ' CUSTOMER@example.com ', subject: ' Help ', message: ' Please help ' });
const id = '507f1f77bcf86cd799439011';
test('submission types, required links, trimming and omission of unused fields', () => {
  const complaint = enquiryPayload({ ...base(), order: id, product: id });
  assert.equal(complaint.name, 'Customer'); assert.equal(complaint.email, 'customer@example.com');
  assert.equal(Object.hasOwn(complaint, 'order'), false); assert.equal(Object.hasOwn(complaint, 'product'), false);
  assert.deepEqual(enquiryPayload({ ...base(), type: 'order', order: id, product: id }), { ...complaint, type: 'order', order: id });
  assert.deepEqual(enquiryPayload({ ...base(), type: 'product', product: id, order: id }), { ...complaint, type: 'product', product: id });
  for (const type of ['order', 'product']) assert.throws(() => enquiryPayload({ ...base(), type }), /required/);
  for (const patch of [{ name: '' }, { email: 'bad' }, { subject: '' }, { message: '' }, { phone: '123' }, { type: 'order', order: 'bad' }, { type: 'product', product: 'bad' }, { message: 'a'.repeat(5001) }, { subject: 'a'.repeat(201) }, { name: 'a'.repeat(101) }]) assert.throws(() => enquiryPayload({ ...base(), ...patch }));
  assert.equal(enquiryPayload({ ...base(), phone: '+91 98765 43210' }).phone, '+91 98765 43210');
  const edit = enquiryPayload({ ...base(), _id: id, status: 'open', adminResponse: 'existing', statusHistory: [] }, true);
  assert.equal(Object.hasOwn(edit, '_id'), false); assert.equal(Object.hasOwn(edit, 'status'), false);
  assert.equal(edit.order, null); assert.equal(edit.product, null);
});
test('public form renders only relevant IDs and no management controls', () => {
  for (const type of ['complaint', 'order', 'product']) {
    const html = renderToStaticMarkup(React.createElement(EnquiryForm, { initial: { ...base(), type, product: id }, busy: false, onSave: async () => {} }));
    assert.equal(html.includes('Order ID'), type === 'order');
    assert.equal(html.includes('Product ID'), type === 'product');
    assert.match(html, /Message \/ Reason for enquiry/);
    assert.doesNotMatch(html, /Status history|Customer-visible response|Delete enquiry/);
    if (type === 'product') assert.match(html, new RegExp(id));
  }
  const loading = renderToStaticMarkup(React.createElement(EnquiryForm, { initial: base(), busy: true, onSave: async () => {} }));
  assert.match(loading, /Saving/); assert.match(loading, /disabled/);
});
test('admin transitions, resolution, same-status response updates and reopening', () => {
  for (const current of Object.keys(transitions)) for (const next of Object.keys(transitions)) {
    const allowed = current === next || transitions[current].includes(next);
    if (allowed) assert.equal(statusPayload(current, next, 'Response', 'Note').status, next);
    else assert.throws(() => statusPayload(current, next, 'Response', 'Note'));
  }
  assert.throws(() => statusPayload('in_progress', 'resolved', ' ', ''), /response is required/);
  assert.deepEqual(statusPayload('open', 'open', ' Updated ', 'not recorded'), { status: 'open', adminResponse: 'Updated' });
  assert.equal(statusPayload('closed', 'in_progress', '', 'Reopened').note, 'Reopened');
});
test('API client preserves errors and handles empty 204 without parsing JSON', async t => {
  const original = global.fetch; t.after(() => { global.fetch = original; });
  global.fetch = async (url, options) => { assert.match(url, /api\/enquiries/); assert.equal(options.headers.get('Authorization'), 'Bearer test'); return { status: 204, json() { throw new Error('must not parse'); } }; };
  assert.equal(await enquiryApi('/enquiries/' + id, 'test', { method: 'DELETE' }), undefined);
  for (const status of [400, 401, 403, 404, 409, 429]) {
    global.fetch = async () => ({ status, ok: false, json: async () => ({ error: 'API message', details: ['Helpful detail'] }) });
    await assert.rejects(enquiryApi('/enquiries', ''), error => error instanceof ApiError && error.status === status && error.message === 'API message Helpful detail');
  }
  global.fetch = async (url, options) => { assert.equal(options.headers.has('Authorization'), false); return { status: 201, ok: true, json: async () => ({ enquiry: { _id: id } }) }; };
  assert.equal((await enquiryApi('/enquiries', '', { method: 'POST', body: JSON.stringify(enquiryPayload(base())) })).enquiry._id, id);
});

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
const { effectivePrice, productPriceDisplay } = require('../src/lib/productPricing.ts');
const { productFieldsForm, productFieldsPayload } = require('../src/lib/productFields.ts');
const { calculateCartTotals } = require('../src/lib/cartTotals.ts');
const { addToCart, getCartItems } = require('../src/hooks/useCart.ts');
const { renderToStaticMarkup } = require('react-dom/server');
const React = require('react');
const { ProductPrice } = require('../src/components/site/ProductPrice.tsx');
const { ProductCard } = require('../src/components/site/home/ProductCard.tsx');

test('admin create/edit defaults, validation and optional-price payload semantics', () => {
  const defaults = productFieldsForm();
  assert.deepEqual(defaults, { igst: '0', shortDescription: '', sellingPrice: '' });
  assert.deepEqual(productFieldsPayload(defaults), { igst: 0, shortDescription: '' });
  const updated = productFieldsPayload({ igst: '18.25', shortDescription: ' Brief summary ', sellingPrice: '99.99' });
  assert.deepEqual(updated, { igst: 18.25, shortDescription: 'Brief summary', sellingPrice: 99.99 });
  assert.deepEqual(productFieldsPayload(productFieldsForm(updated)), updated);
  assert.equal(productFieldsPayload({ ...defaults, sellingPrice: '0' }).sellingPrice, 0);
  assert.equal(productFieldsForm({ sellingPrice: 0 }).sellingPrice, '0');
  assert.equal(Object.hasOwn(productFieldsPayload({ ...defaults, sellingPrice: '   ' }), 'sellingPrice'), false);
  for (const igst of ['-1', '100.01', '1.234', '', 'NaN']) assert.throws(() => productFieldsPayload({ ...defaults, igst }));
  for (const sellingPrice of ['-1', '1000000000.01', '1.234', 'Infinity']) assert.throws(() => productFieldsPayload({ ...defaults, sellingPrice }));
  assert.throws(() => productFieldsPayload({ ...defaults, shortDescription: 'a'.repeat(501) }));
  assert.equal(productFieldsPayload({ ...defaults, igst: '100', sellingPrice: '1000000000', shortDescription: 'a'.repeat(500) }).sellingPrice, 1000000000);
});

test('retail fallback, zero, discounts and wholesale prices', () => {
  const product = { retailPrice: 100, wholesalePrice: 60, currency: 'INR' };
  assert.equal(effectivePrice(product), 100);
  assert.equal(effectivePrice({ ...product, sellingPrice: 0 }), 0);
  assert.equal(effectivePrice({ ...product, sellingPrice: 80 }), 80);
  assert.equal(effectivePrice({ ...product, sellingPrice: 0 }, true), 60);
  assert.equal(productPriceDisplay(product).originalPrice, '');
  assert.equal(productPriceDisplay({ ...product, sellingPrice: 80 }).discount, '20% off');
  assert.equal(productPriceDisplay({ ...product, sellingPrice: 0 }).discount, '100% off');
  for (const sellingPrice of [100, 110]) assert.equal(productPriceDisplay({ ...product, sellingPrice }).originalPrice, '');
  assert.equal(productPriceDisplay({ ...product, sellingPrice: 80 }, true).discount, '');
});

test('rendered cards and shared detail/search/cart prices show discount only when appropriate', () => {
  const discounted = { retailPrice: 100, sellingPrice: 80, currency: 'INR' };
  const price = renderToStaticMarkup(React.createElement(ProductPrice, { product: discounted }));
  assert.match(price, /<del[^>]*>₹100.00<\/del>/);
  assert.match(price, /₹80.00/);
  assert.match(price, /20% off/);
  const legacy = renderToStaticMarkup(React.createElement(ProductPrice, { product: { retailPrice: 100, currency: 'INR' } }));
  assert.doesNotMatch(legacy, /<del/);
  const card = renderToStaticMarkup(React.createElement(ProductCard, { product: { title: 'Toy', images: [], imageColor: '#fff', ...productPriceDisplay(discounted) } }));
  assert.match(card, /₹80.00/); assert.match(card, /₹100.00/); assert.match(card, /20% off/);
});

test('cart and buy-now storage preserve effective prices, legacy items and wholesale', () => {
  const storage = new Map();
  global.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
  global.window = new EventTarget();
  const base = { id: 'toy', name: 'Toy', image: '', currency: 'INR', price: 100, quantity: 3, minimum: 1, stock: 20, wholesale: false, cgst: 0, sgst: 0 };
  addToCart({ ...base, retailPrice: 100, sellingPrice: 79.99 });
  assert.equal(getCartItems()[0].price, 79.99);
  assert.equal(calculateCartTotals(getCartItems()).INR.total, 23997);
  localStorage.removeItem('vnuCart');
  addToCart({ ...base, retailPrice: 100, sellingPrice: 0 });
  assert.equal(getCartItems()[0].price, 0);
  assert.equal(calculateCartTotals(getCartItems()).INR.total, 0);
  localStorage.removeItem('vnuCart');
  addToCart(base);
  assert.equal(getCartItems()[0].price, 100);
  localStorage.removeItem('vnuCart');
  addToCart({ ...base, wholesale: true, price: 60, retailPrice: 100, sellingPrice: 0 });
  assert.equal(getCartItems()[0].price, 60);
  assert.equal(calculateCartTotals(getCartItems()).INR.total, 18000);
});

test('cart taxes use discounted line amounts and ignore IGST metadata', () => {
  const item = { price: 125.5, retailPrice: 125.5, sellingPrice: 99.99, currency: 'INR', quantity: 3, wholesale: false, cgst: 9, sgst: 9, igst: 18 };
  assert.deepEqual(calculateCartTotals([item]).INR, { subtotal: 29997, cgst: 2700, sgst: 2700, total: 35397 });
  assert.deepEqual(calculateCartTotals([{ ...item, sellingPrice: 0 }]).INR, { subtotal: 0, cgst: 0, sgst: 0, total: 0 });
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ComplaintAndFooter } from '@/components/public/ComplaintAndFooter';

test('complaint and footer render the required identity and keep the phone number only in links', () => {
  const html = renderToStaticMarkup(createElement(ComplaintAndFooter));
  const visibleText = html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ');

  assert.doesNotMatch(visibleText, /0821\s?7425\s?6677|6282174256677/);
  assert.match(html, /href="https:\/\/wa\.me\/6282174256677\?text=/);
  assert.match(html, /target="_blank" rel="noopener noreferrer"/);
  assert.match(visibleText, /HomeQ by Times Property/);
  assert.match(visibleText, /Layanan Pengaduan Konsumen/);
});

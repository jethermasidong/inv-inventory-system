import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from './app.js';

describe('GET /api/health', () => {
  it('returns ok status', async () => {
    const app = await buildApp();
    const res = await app.inject({
      method: 'GET',
      url: '/api/health',
    });

    assert.equal(res.statusCode, 200);
    assert.equal(res.json().status, 'ok');
    await app.close();
  });
});
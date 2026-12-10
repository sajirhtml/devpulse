import { afterEach, describe, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { authLookup, mockDb, sampleIssue, tokenFor, users } from './helpers';
import app from '../src/app';

afterEach(() => mock.restoreAll());

describe('app', () => {
  test('GET / reports the API is running', async () => {
    const res = await request(app).get('/');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });

  test('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  test('GET /openapi.json serves the API spec', async () => {
    const res = await request(app).get('/openapi.json');
    assert.equal(res.status, 200);
    assert.equal(res.body.openapi, '3.0.3');
    assert.ok(res.body.paths['/api/issues/{id}']);
  });

  test('unknown routes return a JSON 404', async () => {
    const res = await request(app).get('/nope');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  test('malformed JSON returns 400', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');
    assert.equal(res.status, 400);
  });

  test('database errors return a generic 500 without leaking details', async () => {
    mockDb(() => {
      throw new Error('relation "issues" does not exist');
    });
    mock.method(console, 'error', () => {});

    const res = await request(app).get('/api/issues');
    assert.equal(res.status, 500);
    assert.equal(res.body.message, 'Internal server error');
    assert.doesNotMatch(JSON.stringify(res.body), /relation/);
  });
});

describe('auth', () => {
  test('signup rejects invalid input', async () => {
    const res = await request(app).post('/api/auth/signup').send({ name: 'A', email: 'bad', password: '1' });
    assert.equal(res.status, 400);
    assert.match(res.body.errors, /email/);
  });

  test('signup returns 409 for an existing email', async () => {
    mockDb(() => ({ rows: [{ id: 1 }] }));
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Casey', email: 'casey@example.com', password: 'secret123' });
    assert.equal(res.status, 409);
  });

  test('signup creates a contributor by default and hashes the password', async () => {
    const calls = mockDb((sql, params) => {
      if (sql.startsWith('SELECT id FROM users')) return { rows: [] };
      return { rows: [{ id: 7, name: params[0], email: params[1], role: params[3] }] };
    });

    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Casey', email: 'casey@example.com', password: 'secret123' });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.role, 'contributor');
    const insertParams = calls[1].params;
    assert.notEqual(insertParams[2], 'secret123');
    assert.ok(await bcrypt.compare('secret123', insertParams[2] as string));
  });

  test('login returns a token and never the password', async () => {
    const hash = await bcrypt.hash('secret123', 4);
    mockDb(() => ({ rows: [{ ...users.contributor, password: hash }] }));

    const res = await request(app).post('/api/auth/login').send({ email: 'casey@example.com', password: 'secret123' });

    assert.equal(res.status, 200);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.password, undefined);
  });

  test('login rejects a wrong password', async () => {
    const hash = await bcrypt.hash('secret123', 4);
    mockDb(() => ({ rows: [{ ...users.contributor, password: hash }] }));

    const res = await request(app).post('/api/auth/login').send({ email: 'casey@example.com', password: 'wrong' });
    assert.equal(res.status, 401);
  });
});

describe('authentication middleware', () => {
  const validBody = {
    title: 'Crash on save',
    description: 'The editor crashes every time I save a file.',
    type: 'bug',
  };

  test('rejects requests without a token', async () => {
    const res = await request(app).post('/api/issues').send(validBody);
    assert.equal(res.status, 401);
  });

  test('rejects an invalid token', async () => {
    const res = await request(app).post('/api/issues').set('Authorization', 'Bearer not-a-jwt').send(validBody);
    assert.equal(res.status, 401);
  });

  for (const [label, header] of [
    ['Bearer token', `Bearer ${tokenFor(users.contributor)}`],
    ['bare token', tokenFor(users.contributor)],
  ]) {
    test(`accepts a ${label}`, async () => {
      mockDb((sql, params) => authLookup(sql, params) ?? { rows: [{ ...sampleIssue, ...validBody }] });
      const res = await request(app).post('/api/issues').set('Authorization', header).send(validBody);
      assert.equal(res.status, 201);
      assert.equal(res.body.data.status, 'open');
    });
  }
});

describe('issues', () => {
  test('lists issues with their reporter in a single query', async () => {
    const calls = mockDb(() => ({
      rows: [{ ...sampleIssue, reporter_name: 'Casey Contributor', reporter_role: 'contributor' }],
    }));

    const res = await request(app).get('/api/issues?type=bug&status=open&sort=oldest');

    assert.equal(res.status, 200);
    assert.equal(calls.length, 1, 'expected exactly one database query (no N+1)');
    assert.match(calls[0].sql, /LEFT JOIN users/);
    assert.match(calls[0].sql, /ORDER BY i\.created_at ASC/);
    assert.deepEqual(calls[0].params, ['bug', 'open']);
    assert.deepEqual(res.body.data[0].reporter, { id: 1, name: 'Casey Contributor', role: 'contributor' });
  });

  test('rejects unknown filter values without touching the database', async () => {
    const calls = mockDb(() => ({ rows: [] }));
    const res = await request(app).get('/api/issues?type=question');
    assert.equal(res.status, 400);
    assert.equal(calls.length, 0);
  });

  test('rejects a non-numeric issue id with 400', async () => {
    const res = await request(app).get('/api/issues/abc');
    assert.equal(res.status, 400);
  });

  test('returns 404 for a missing issue', async () => {
    mockDb(() => ({ rows: [] }));
    const res = await request(app).get('/api/issues/999');
    assert.equal(res.status, 404);
  });

  test('contributors cannot edit issues reported by someone else', async () => {
    mockDb((sql, params) => authLookup(sql, params) ?? { rows: [sampleIssue] });
    const res = await request(app)
      .patch('/api/issues/10')
      .set('Authorization', `Bearer ${tokenFor(users.otherContributor)}`)
      .send({ title: 'Hijacked' });
    assert.equal(res.status, 403);
  });

  test('contributors cannot edit their own issue once it is no longer open', async () => {
    mockDb((sql, params) => authLookup(sql, params) ?? { rows: [{ ...sampleIssue, status: 'in_progress' }] });
    const res = await request(app)
      .patch('/api/issues/10')
      .set('Authorization', `Bearer ${tokenFor(users.contributor)}`)
      .send({ title: 'Edited' });
    assert.equal(res.status, 403);
  });

  test('updating an issue refreshes updated_at', async () => {
    const calls = mockDb(
      (sql, params) => authLookup(sql, params) ?? { rows: [{ ...sampleIssue, status: 'in_progress' }] },
    );
    const res = await request(app)
      .patch('/api/issues/10')
      .set('Authorization', `Bearer ${tokenFor(users.maintainer)}`)
      .send({ status: 'in_progress' });

    assert.equal(res.status, 200);
    const update = calls.find((c) => c.sql.startsWith('UPDATE issues'));
    assert.ok(update);
    assert.match(update.sql, /updated_at = CURRENT_TIMESTAMP/);
    assert.deepEqual(update.params, ['in_progress', 10]);
  });

  test('only maintainers can delete issues', async () => {
    mockDb((sql, params) => authLookup(sql, params) ?? { rows: [] });
    const res = await request(app)
      .delete('/api/issues/10')
      .set('Authorization', `Bearer ${tokenFor(users.contributor)}`);
    assert.equal(res.status, 403);
  });

  test('maintainers can delete issues', async () => {
    mockDb((sql, params) => authLookup(sql, params) ?? { rows: [], rowCount: 1 });
    const res = await request(app)
      .delete('/api/issues/10')
      .set('Authorization', `Bearer ${tokenFor(users.maintainer)}`);
    assert.equal(res.status, 200);
  });

  test('deleting a missing issue returns 404', async () => {
    mockDb((sql, params) => authLookup(sql, params) ?? { rows: [], rowCount: 0 });
    const res = await request(app)
      .delete('/api/issues/999')
      .set('Authorization', `Bearer ${tokenFor(users.maintainer)}`);
    assert.equal(res.status, 404);
  });
});

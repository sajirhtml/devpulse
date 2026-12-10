import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseId,
  validateCreateIssueInput,
  validateSignupInput,
  validateUpdateIssueInput,
} from '../src/utils/validation';

describe('validateSignupInput', () => {
  test('accepts a valid payload', () => {
    const result = validateSignupInput({
      name: 'John Doe',
      email: 'john@example.com',
      password: 'secure123',
      role: 'contributor',
    });
    assert.deepEqual(result, { isValid: true, errors: [] });
  });

  test('rejects an unknown role', () => {
    const result = validateSignupInput({
      name: 'John',
      email: 'john@example.com',
      password: 'secure123',
      role: 'admin',
    });
    assert.equal(result.isValid, false);
    assert.ok(result.errors.some((e) => e.includes('role')));
  });

  test('handles a missing body', () => {
    assert.equal(validateSignupInput(undefined).errors.length, 3);
  });
});

describe('validateCreateIssueInput', () => {
  test('rejects a short description', () => {
    const result = validateCreateIssueInput({ title: 'Bug', description: 'Too short', type: 'bug' });
    assert.equal(result.isValid, false);
    assert.ok(result.errors.some((e) => e.includes('description')));
  });

  test('rejects a title over 150 characters', () => {
    const result = validateCreateIssueInput({
      title: 'x'.repeat(151),
      description: 'A long enough description here.',
      type: 'bug',
    });
    assert.ok(result.errors.some((e) => e.includes('title')));
  });
});

describe('validateUpdateIssueInput', () => {
  test('accepts a partial update', () => {
    assert.equal(validateUpdateIssueInput({ status: 'resolved' }).isValid, true);
  });

  test('rejects an unknown status', () => {
    assert.equal(validateUpdateIssueInput({ status: 'closed' }).isValid, false);
  });
});

describe('parseId', () => {
  test('parses positive integers', () => assert.equal(parseId('42'), 42));
  test('rejects zero, negatives, decimals and text', () => {
    for (const value of ['0', '-1', '1.5', 'abc', '', '1e3', undefined]) {
      assert.equal(parseId(value), null, `expected ${value} to be rejected`);
    }
  });
});

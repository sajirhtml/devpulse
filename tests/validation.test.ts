const test = require('node:test');
const assert = require('node:assert/strict');
const { validateSignupInput, validateCreateIssueInput } = require('../src/utils/validation');

test('validateSignupInput accepts a valid payload', () => {
  const result = validateSignupInput({
    name: 'John Doe',
    email: 'john@example.com',
    password: 'secure123',
    role: 'contributor'
  });

  assert.equal(result.isValid, true);
  assert.equal(result.errors.length, 0);
});

test('validateCreateIssueInput rejects a short description', () => {
  const result = validateCreateIssueInput({
    title: 'Bug',
    description: 'Too short',
    type: 'bug'
  });

  assert.equal(result.isValid, false);
  assert.ok(result.errors.some((error: string) => error.includes('description')));
});

const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { DEMO_EMAIL } = require('../config/demo');
const { demoLogin } = require('../controllers/authController');
const demoReadOnly = require('../middleware/demoReadOnly');

function runReadOnly(req) {
  let statusCode = 200;
  let body;
  let nextCalled = false;
  const res = {
    status(code) { statusCode = code; return this; },
    json(value) { body = value; return this; },
  };
  demoReadOnly(req, res, () => { nextCalled = true; });
  return { statusCode, body, nextCalled };
}

function makeResponse() {
  return {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

test('demo sessions can read but cannot change protected resources', () => {
  assert.equal(runReadOnly({ method: 'GET', user: { isDemo: true } }).nextCalled, true);
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    const result = runReadOnly({ method, user: { isDemo: true } });
    assert.equal(result.statusCode, 403);
    assert.equal(result.body.message, 'The demo account is read-only');
    assert.equal(result.nextCalled, false);
  }
  assert.equal(runReadOnly({ method: 'POST', user: { isDemo: false } }).nextCalled, true);
});

test('demo login signs in only the configured demo account without a password', async (t) => {
  const originalFindOne = User.findOne;
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'demo-test-secret';
  User.findOne = async (filter) => {
    assert.deepEqual(filter, { email: DEMO_EMAIL, isDemo: true });
    return {
      _id: 'demo-user-id',
      toSafeObject: () => ({ _id: 'demo-user-id', name: 'WarrantyVault Demo', isDemo: true }),
    };
  };
  t.after(() => {
    User.findOne = originalFindOne;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });

  const res = makeResponse();
  await demoLogin({}, res, (error) => { throw error; });

  assert.equal(res.statusCode, 200);
  assert.equal(jwt.verify(res.body.token, process.env.JWT_SECRET).id, 'demo-user-id');
  assert.equal(res.body.user.isDemo, true);
});

test('demo login reports an unavailable demo account explicitly', async (t) => {
  const originalFindOne = User.findOne;
  User.findOne = async () => null;
  t.after(() => { User.findOne = originalFindOne; });

  const res = makeResponse();
  await demoLogin({}, res, (error) => { throw error; });

  assert.equal(res.statusCode, 503);
  assert.match(res.body.message, /demo account is not available/i);
});

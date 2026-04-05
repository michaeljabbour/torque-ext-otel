import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';

// We import from handlers directly for isolated unit testing
import { spanOnInterfaceCall } from '../handlers/span-on-interface-call.js';
import structuredAccessLog from '../handlers/structured-access-log.js';
import requestTracing from '../handlers/request-tracing.js';

// ---------------------------------------------------------------------------
// Mock tracer factory
// ---------------------------------------------------------------------------
function createMockSpan() {
  const calls = { setAttribute: [], setStatus: [], end: 0 };
  return {
    _calls: calls,
    setAttribute(key, value) { calls.setAttribute.push({ key, value }); },
    setStatus(status) { calls.setStatus.push(status); },
    end() { calls.end++; },
  };
}

function createMockTracer() {
  let lastSpan = null;
  return {
    getLastSpan() { return lastSpan; },
    startSpan(name, opts) {
      lastSpan = createMockSpan();
      lastSpan._name = name;
      lastSpan._opts = opts;
      return lastSpan;
    },
  };
}

// ---------------------------------------------------------------------------
// spanOnInterfaceCall
// ---------------------------------------------------------------------------
describe('spanOnInterfaceCall', () => {
  it('exports beforeCall and afterCall as static no-ops', () => {
    assert.equal(typeof spanOnInterfaceCall.beforeCall, 'function', 'static beforeCall should be a function');
    assert.equal(typeof spanOnInterfaceCall.afterCall, 'function', 'static afterCall should be a function');
    // Should not throw when called
    assert.doesNotThrow(() => spanOnInterfaceCall.beforeCall({}));
    assert.doesNotThrow(() => spanOnInterfaceCall.afterCall({}));
  });

  it('create() returns object with beforeCall, afterCall, errorCall methods', () => {
    const tracer = createMockTracer();
    const handler = spanOnInterfaceCall.create({ tracer });
    assert.equal(typeof handler.beforeCall, 'function', 'handler.beforeCall should be a function');
    assert.equal(typeof handler.afterCall, 'function', 'handler.afterCall should be a function');
    assert.equal(typeof handler.errorCall, 'function', 'handler.errorCall should be a function');
  });

  it('beforeCall starts a span with correct name and attributes', () => {
    const tracer = createMockTracer();
    const handler = spanOnInterfaceCall.create({ tracer });

    const ctx = { bundle: 'auth', method: 'login', requestId: 'req-1' };
    handler.beforeCall(ctx);

    const span = tracer.getLastSpan();
    assert.ok(span, 'span should be created');
    assert.equal(span._name, 'interface:auth.login', 'span name should match interface:bundle.method');

    const attrKeys = span._calls.setAttribute.map(c => c.key);
    assert.ok(attrKeys.includes('torque.bundle'), 'should set torque.bundle attribute');
    assert.ok(attrKeys.includes('torque.interface'), 'should set torque.interface attribute');

    const bundleAttr = span._calls.setAttribute.find(c => c.key === 'torque.bundle');
    assert.equal(bundleAttr.value, 'auth', 'torque.bundle should be bundle name');

    const ifaceAttr = span._calls.setAttribute.find(c => c.key === 'torque.interface');
    assert.equal(ifaceAttr.value, 'login', 'torque.interface should be method name');
  });

  it('afterCall ends span with duration and OK status', () => {
    const tracer = createMockTracer();
    const handler = spanOnInterfaceCall.create({ tracer });

    const ctx = { bundle: 'auth', method: 'login', requestId: 'req-1' };
    handler.beforeCall(ctx);
    handler.afterCall({ ...ctx, durationMs: 42 });

    const span = tracer.getLastSpan();
    const durationAttr = span._calls.setAttribute.find(c => c.key === 'torque.duration_ms');
    assert.ok(durationAttr, 'should set torque.duration_ms attribute');

    const statusCall = span._calls.setStatus[0];
    assert.ok(statusCall, 'setStatus should be called');
    assert.equal(statusCall.code, 1, 'status code should be 1 (OK)');

    assert.equal(span._calls.end, 1, 'span.end() should be called once');
  });

  it('errorCall ends span with error status', () => {
    const tracer = createMockTracer();
    const handler = spanOnInterfaceCall.create({ tracer });

    const ctx = { bundle: 'auth', method: 'login', requestId: 'req-1' };
    handler.beforeCall(ctx);
    handler.errorCall({ ...ctx, error: new Error('fail') });

    const span = tracer.getLastSpan();
    const statusCall = span._calls.setStatus[0];
    assert.ok(statusCall, 'setStatus should be called');
    assert.equal(statusCall.code, 2, 'status code should be 2 (ERROR)');

    assert.equal(span._calls.end, 1, 'span.end() should be called once');
  });
});

// ---------------------------------------------------------------------------
// structuredAccessLog
// ---------------------------------------------------------------------------
describe('structuredAccessLog', () => {
  it('exports a function', () => {
    assert.equal(typeof structuredAccessLog, 'function', 'structuredAccessLog should be a function');
  });

  it('returns a handler function', () => {
    const handler = structuredAccessLog({ logger: { info: () => {} } });
    assert.equal(typeof handler, 'function', 'structuredAccessLog() should return a function');
  });

  it('produces structured JSON log entries', () => {
    const entries = [];
    const logger = { info: (entry) => entries.push(entry) };
    const handler = structuredAccessLog({ logger });

    const ctx = {
      method: 'GET',
      path: '/api/users',
      statusCode: 200,
      durationMs: 12,
      requestId: 'req-abc',
      userId: 'user-123',
    };
    handler(ctx);

    assert.equal(entries.length, 1, 'logger.info should be called once');
    const parsed = JSON.parse(entries[0]);
    assert.equal(parsed.method, 'GET');
    assert.equal(parsed.path, '/api/users');
    assert.equal(parsed.status, 200);
    assert.equal(parsed.duration_ms, 12);
    assert.equal(parsed.request_id, 'req-abc');
    assert.equal(parsed.user_id, 'user-123');
    assert.ok(parsed.ts, 'should include ts timestamp');
  });

  it('defaults logger to console.log when not provided', () => {
    // Just ensure it does not throw with no args
    assert.doesNotThrow(() => {
      const handler = structuredAccessLog({});
      // We can't easily test console.log output, just ensure no throw
      handler({ method: 'GET', path: '/', statusCode: 200, durationMs: 1, requestId: 'r', userId: 'u' });
    });
  });
});

// ---------------------------------------------------------------------------
// requestTracing
// ---------------------------------------------------------------------------
describe('requestTracing', () => {
  it('exports a function', () => {
    assert.equal(typeof requestTracing, 'function', 'requestTracing should be a function');
  });

  it('returns a handler function', () => {
    const handler = requestTracing();
    assert.equal(typeof handler, 'function', 'requestTracing() should return a function');
  });

  it('handler does not throw', () => {
    const handler = requestTracing();
    const req = { headers: {} };
    const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; } };
    const ctx = { req, res };
    assert.doesNotThrow(() => handler(ctx));
  });

  it('sets X-Request-Id and X-Trace-Id response headers', () => {
    const handler = requestTracing();
    const req = { headers: {} };
    const resHeaders = {};
    const res = { setHeader(k, v) { resHeaders[k] = v; } };
    const ctx = { req, res };
    handler(ctx);

    assert.ok(resHeaders['X-Request-Id'], 'X-Request-Id header should be set');
    assert.ok(resHeaders['X-Trace-Id'], 'X-Trace-Id header should be set');
  });

  it('uses x-request-id from request headers if present', () => {
    const handler = requestTracing();
    const req = { headers: { 'x-request-id': 'existing-id-123' } };
    const resHeaders = {};
    const res = { setHeader(k, v) { resHeaders[k] = v; } };
    const ctx = { req, res };
    handler(ctx);

    assert.equal(resHeaders['X-Request-Id'], 'existing-id-123', 'should reuse existing request ID');
  });
});

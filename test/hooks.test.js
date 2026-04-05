import { strict as assert } from 'node:assert';
import { describe, it, before, after, mock } from 'node:test';

// These imports will fail until the hook handler files are created — RED phase
import beforeCallHandler from '../hooks/before-call.js';
import afterCallHandler from '../hooks/after-call.js';
import routeAfterHandler from '../hooks/route-after.js';

// ---------------------------------------------------------------------------
// Helper: capture console.log output during a callback
// ---------------------------------------------------------------------------
function captureConsoleLog(fn) {
  const captured = [];
  const originalLog = console.log;
  console.log = (...args) => captured.push(args.join(' '));
  try {
    fn();
  } finally {
    console.log = originalLog;
  }
  return captured;
}

// ---------------------------------------------------------------------------
// beforeCallHandler
// ---------------------------------------------------------------------------
describe('beforeCallHandler', () => {
  it('is exported as a default function', () => {
    assert.equal(typeof beforeCallHandler, 'function', 'beforeCallHandler must be a function');
  });

  it('has the name beforeCallHandler', () => {
    assert.equal(beforeCallHandler.name, 'beforeCallHandler', 'function name should be beforeCallHandler');
  });

  it('logs a JSON line prefixed with [otel] to console.log', () => {
    const ctx = { bundle: 'auth', method: 'login' };
    const lines = captureConsoleLog(() => beforeCallHandler(ctx));
    assert.equal(lines.length, 1, 'should produce exactly one log line');
    assert.ok(lines[0].startsWith('[otel] '), 'log line must start with [otel] ');
  });

  it('log entry contains ts, hook, bundle, method', () => {
    const ctx = { bundle: 'auth', method: 'login' };
    const lines = captureConsoleLog(() => beforeCallHandler(ctx));
    const json = lines[0].slice('[otel] '.length);
    const entry = JSON.parse(json);
    assert.ok(entry.ts, 'entry must include ts');
    assert.equal(entry.hook, 'interface:before-call', 'hook must be interface:before-call');
    assert.equal(entry.bundle, 'auth', 'bundle must match ctx.bundle');
    assert.equal(entry.method, 'login', 'method must match ctx.method');
  });

  it('does not throw when called', () => {
    assert.doesNotThrow(() => beforeCallHandler({ bundle: 'x', method: 'y' }));
  });
});

// ---------------------------------------------------------------------------
// afterCallHandler
// ---------------------------------------------------------------------------
describe('afterCallHandler', () => {
  it('is exported as a default function', () => {
    assert.equal(typeof afterCallHandler, 'function', 'afterCallHandler must be a function');
  });

  it('has the name afterCallHandler', () => {
    assert.equal(afterCallHandler.name, 'afterCallHandler', 'function name should be afterCallHandler');
  });

  it('logs a JSON line prefixed with [otel] to console.log', () => {
    const ctx = { bundle: 'auth', method: 'login', duration_ms: 42 };
    const lines = captureConsoleLog(() => afterCallHandler(ctx));
    assert.equal(lines.length, 1, 'should produce exactly one log line');
    assert.ok(lines[0].startsWith('[otel] '), 'log line must start with [otel] ');
  });

  it('log entry contains ts, hook, bundle, method, duration_ms', () => {
    const ctx = { bundle: 'payments', method: 'charge', duration_ms: 123 };
    const lines = captureConsoleLog(() => afterCallHandler(ctx));
    const json = lines[0].slice('[otel] '.length);
    const entry = JSON.parse(json);
    assert.ok(entry.ts, 'entry must include ts');
    assert.equal(entry.hook, 'interface:after-call', 'hook must be interface:after-call');
    assert.equal(entry.bundle, 'payments', 'bundle must match ctx.bundle');
    assert.equal(entry.method, 'charge', 'method must match ctx.method');
    assert.equal(entry.duration_ms, 123, 'duration_ms must match ctx.duration_ms');
  });

  it('does not throw when called', () => {
    assert.doesNotThrow(() => afterCallHandler({ bundle: 'x', method: 'y', duration_ms: 0 }));
  });
});

// ---------------------------------------------------------------------------
// routeAfterHandler
// ---------------------------------------------------------------------------
describe('routeAfterHandler', () => {
  it('is exported as a default function', () => {
    assert.equal(typeof routeAfterHandler, 'function', 'routeAfterHandler must be a function');
  });

  it('has the name routeAfterHandler', () => {
    assert.equal(routeAfterHandler.name, 'routeAfterHandler', 'function name should be routeAfterHandler');
  });

  it('logs a JSON line prefixed with [otel] to console.log', () => {
    const ctx = { method: 'GET', path: '/api/users', status: 200, duration_ms: 15, request_id: 'req-1' };
    const lines = captureConsoleLog(() => routeAfterHandler(ctx));
    assert.equal(lines.length, 1, 'should produce exactly one log line');
    assert.ok(lines[0].startsWith('[otel] '), 'log line must start with [otel] ');
  });

  it('log entry contains ts, hook, method, path, status, duration_ms, request_id', () => {
    const ctx = { method: 'POST', path: '/api/orders', status: 201, duration_ms: 55, request_id: 'req-abc' };
    const lines = captureConsoleLog(() => routeAfterHandler(ctx));
    const json = lines[0].slice('[otel] '.length);
    const entry = JSON.parse(json);
    assert.ok(entry.ts, 'entry must include ts');
    assert.equal(entry.hook, 'route:after', 'hook must be route:after');
    assert.equal(entry.method, 'POST', 'method must match ctx.method');
    assert.equal(entry.path, '/api/orders', 'path must match ctx.path');
    assert.equal(entry.status, 201, 'status must match ctx.status');
    assert.equal(entry.duration_ms, 55, 'duration_ms must match ctx.duration_ms');
    assert.equal(entry.request_id, 'req-abc', 'request_id must match ctx.request_id');
  });

  it('does not throw when called', () => {
    assert.doesNotThrow(() => routeAfterHandler({ method: 'GET', path: '/', status: 200, duration_ms: 1, request_id: 'r' }));
  });
});

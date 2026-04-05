/**
 * @torquedev/ext-otel
 *
 * OpenTelemetry observability extension for Torque.
 * Provides span lifecycle handlers, structured access logging, and request tracing.
 */

export { spanOnInterfaceCall } from './handlers/span-on-interface-call.js';
export { default as structuredAccessLog } from './handlers/structured-access-log.js';
export { default as requestTracing } from './handlers/request-tracing.js';

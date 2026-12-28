import test from 'node:test';
import assert from 'node:assert/strict';
import { podmanTargets, parse, redact, send } from './collector.mjs';

const source = { service: 'api-gateway', runtime: 'kubernetes', instance: 'gateway-1' };
const event = parse('2026-12-14T18:02:03.123456789Z ERROR traceId=0123456789abcdef lookup failed', source);

test('extracts service, timestamp, trace and severity without consuming CLI warnings', () => {
  assert.equal(event.level, 'ERROR');
  assert.equal(event.service, 'api-gateway');
  assert.equal(event.traceId, '0123456789abcdef');
  assert.equal(parse('kubectl warning', source), undefined);
});

test('scrubs common credentials, query parameters and employee identifiers', () => {
  for (const value of ['password=privateValue', 'Authorization: Bearer privateValue',
    '/login?code=privateValue&state=privateValue', '{"token":"privateValue"}',
    'privateValue%40hrms.local', 'privateValue@hrms.local']) {
    assert.doesNotMatch(redact(value), /privateValue/);
  }
  assert.doesNotMatch(redact('ABCDE1234F 123456789012'), /ABCDE1234F|123456789012/);
});

test('writes separate HEC events with service metadata and checks acknowledgments', async () => {
  await send([event, event], 'test', async (url, options) => {
    assert.equal(new URL(url).hostname, '127.0.0.1');
    assert.equal(options.headers.Authorization, 'Splunk test');
    const events = options.body.split('\n').map(line => JSON.parse(line));
    assert.equal(events.length, 2);
    assert.equal(events[0].source, 'hrms:kubernetes:api-gateway');
    assert.equal(events[0].event.message, event.message);
    return Response.json({ code: 0 });
  });
  await assert.rejects(send([event], 'test', async () => Response.json({ code: 6 })), /rejected/);
});

test('discovers only HRMS Podman containers across Compose providers', () => {
  for (const prefix of ['com.docker.compose', 'io.podman.compose']) {
    const labels = { [prefix + '.project']: 'hrms-enterprise-infra', [prefix + '.service']: 'redis' };
    const redis = { Id: 'abc', Names: ['hrms-redis'], Labels: labels };
    assert.deepEqual(podmanTargets([redis, {}, { Labels: { ...labels, [prefix + '.project']: 'other' } }]),
      [{ runtime: 'podman', id: 'abc', instance: 'hrms-redis', service: 'redis' }]);
  }
});

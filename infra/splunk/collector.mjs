import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, writeFile, rename } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const exec = promisify(execFile);
const kube = ['--context', process.env.HRMS_KUBE_CONTEXT || 'kind-hrms', '-n', 'hrms-portal'];
const stateFile = new URL('.env.cursors.json', import.meta.url);
const endpoint = 'http://127.0.0.1:18088/services/collector/event';

async function run(command, args) {
  return exec(command, args, { windowsHide: true, timeout: 20000, maxBuffer: 8 * 1024 * 1024 });
}

export function podmanTargets(containers) {
  return containers.flatMap(({ Id, Names, Labels = {} }) => {
    const label = key => Labels?.['com.docker.compose.' + key] || Labels?.['io.podman.compose.' + key];
    const service = label('service');
    if (label('project') !== 'hrms-enterprise-infra' || !service) return [];
    return [{ runtime: 'podman', id: Id, instance: Names[0], service }];
  });
}

async function discover(runtime) {
  if (runtime === 'podman') {
    const { stdout } = await run('podman', ['ps', '--format', 'json']);
    return podmanTargets(JSON.parse(stdout));
  }
  const { stdout } = await run('kubectl', [...kube, 'get', 'pods', '-l', 'app',
    '--field-selector=status.phase=Running', '-o', 'json']);
  return JSON.parse(stdout).items.flatMap(({ metadata, spec }) =>
    spec.containers.map(({ name }) => ({
      runtime, id: metadata.uid + '/' + name, instance: metadata.name,
      service: metadata.labels.app, container: name, namespace: 'hrms-portal'
    })));
}

export function redact(message) {
  return message
    .replace(/\x1b\[[0-9;]*m/g, '')
    .replace(/([?&][^=\s&]+)=([^&\s"]*)/g, '$1=[hidden]')
    .replace(/\b(Bearer|Basic)\s+\S+/gi, '$1 [hidden]')
    .replace(/((?:authorization|cookie|password|secret|token|unseal key|api[_-]?key|pan|uan)["']?\s*[:=]\s*).*/gi, '$1[hidden]')
    .replace(/[\w.+-]+(?:@|%40)[\w.-]+/gi, '[email]')
    .replace(/\b(?:[A-Z]{5}\d{4}[A-Z]|\d{12})\b/gi, '[private]');
}

export function parse(line, source) {
  const match = line.match(/^(\d{4}-\d\d-\d\dT\S+Z)\s+(.*)$/);
  if (!match || !Number.isFinite(Date.parse(match[1]))) return;
  const message = redact(match[2]).slice(0, 6000);
  const level = message.match(/\b(TRACE|DEBUG|INFO|WARN(?:ING)?|ERROR|FATAL)\b/i)?.[1].toUpperCase();
  const traceId = message.match(/\btraceId[=:\s"]+([a-f\d]{16,32})\b/i)?.[1];
  return { ...source, kind: 'log', timestamp: match[1], level, traceId, message };
}

export async function send(events, token, post = fetch) {
  const body = events.map(event => JSON.stringify({
    time: Date.parse(event.timestamp) / 1000, source: 'hrms:' + event.runtime + ':' + event.service,
    host: event.instance, sourcetype: '_json', index: 'main', event
  })).join('\n');
  const res = await post(endpoint, {
    method: 'POST', headers: { Authorization: 'Splunk ' + token, 'Content-Type': 'application/json' },
    body, signal: AbortSignal.timeout(10000), redirect: 'error'
  });
  if (!res.ok || (await res.json()).code !== 0) throw new Error('HEC rejected batch: HTTP ' + res.status);
}

async function collect(target, cursors, token, inventory) {
  const { id, ...source } = target;
  const key = source.runtime + ':' + id;
  const since = cursors[key] || new Date(Date.now() - (source.runtime === 'kubernetes' ? 240 : 15) * 60000).toISOString();
  const podman = source.runtime === 'podman';
  const flags = ['--timestamps', '--tail=1000'];
  const { stdout, stderr } = podman
    ? await run('podman', ['logs', ...flags, '--since', since, id])
    : await run('kubectl', [...kube, 'logs', ...flags, '--since-time', since, source.instance, '-c', source.container]);
  const lines = (podman ? stdout + '\n' + stderr : stdout).split(/\r?\n/);
  const events = lines.map(line => parse(line, source)).filter(e => e && (!cursors[key] || e.timestamp > cursors[key]));
  events.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  for (let start = 0; start < events.length; start += 50) {
    const batch = events.slice(start, start + 50);
    await send(batch, token);
    cursors[key] = batch.at(-1).timestamp;
  }
  if (inventory) await send([{ ...source, kind: 'inventory', timestamp: new Date().toISOString() }], token);
  return events.length;
}

async function main() {
  const { splunk } = JSON.parse(await readFile(new URL('.env.defaults.json', import.meta.url), 'utf8'));
  const cursors = JSON.parse(await readFile(stateFile, 'utf8').catch(err => {
    if (err.code === 'ENOENT') return '{}';
    throw err;
  }));
  const once = process.argv.includes('--once');
  const modes = ['podman', 'kubernetes'].filter(mode => !process.argv.includes('--skip-' + mode));
  let heartbeat = 0;
  do {
    let count = 0, failures = 0, sources = 0;
    const inventory = Date.now() >= heartbeat;
    try {
      const health = await fetch('http://127.0.0.1:18088/services/collector/health', {
        signal: AbortSignal.timeout(5000), redirect: 'error'
      });
      if (!health.ok || (await health.json()).code !== 17) throw new Error();
    } catch {
      console.error('Splunk HEC unavailable');
      if (once) { process.exitCode = 1; return; }
      await sleep(30000);
      continue;
    }
    for (const mode of modes) {
      const targets = await discover(mode).catch(() => {
        console.error('Discovery failed for ' + mode);
        failures++;
        return [];
      });
      sources += targets.length;
      while (targets.length) {
        await Promise.all(targets.splice(0, 3).map(async target => {
          try {
            const sent = await collect(target, cursors, splunk.hec.token, inventory);
            count += sent;
          } catch (error) {
            failures++;
            console.error(target.service, error.message.startsWith('HEC') ? error.message : 'collection failed');
          }
        }));
      }
    }
    if (inventory && !failures) heartbeat = Date.now() + 300000;
    const tmp = new URL('.env.cursors.tmp', import.meta.url);
    await writeFile(tmp, JSON.stringify(cursors));
    await rename(tmp, stateFile);
    console.log(new Date().toISOString(), { sources, count, failures });
    if (once) {
      if (!sources || failures) process.exitCode = 1;
      return;
    }
    await sleep(30000);
  } while (true);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();

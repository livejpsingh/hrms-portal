import { randomInt, randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';

function generatePassword() {
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@%_-';
  const required = [/[a-z]/, /[A-Z]/, /[0-9]/, /[!@%_-]/];
  // Sample every position independently, retrying if any class is missing.
  for (;;) {
    const candidate = Array.from({ length: 40 }, () => alphabet[randomInt(alphabet.length)]).join('');
    if (required.every(pattern => pattern.test(candidate))) return candidate;
  }
}

const defaults = {
  splunk: {
    password: generatePassword(),
    hec: { enable: true, ssl: false, port: 8088, token: randomUUID() }
  }
};

try {
  writeFileSync(new URL('.env.defaults.json', import.meta.url), JSON.stringify(defaults, null, 2),
    { flag: 'wx', mode: 0o600 });
  console.log('Generated local Splunk settings in .env.defaults.json');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.log('Reusing existing local Splunk settings');
}

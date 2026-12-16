import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { test as base } from '@playwright/test';
import { loadSolution } from './module1/postgres.js';

export const test = base.extend({
  catalog: [async ({}, use) => {
    const database = 'catalog_' + process.pid;
    const query = loadSolution(database);
    const solution = fileURLToPath(new URL('../Решение/', import.meta.url));
    const server = spawn('./.venv/bin/python', ['../tests/module2/serve.py'], {
      cwd: solution,
      env: { ...process.env, DATABASE_URL: `postgresql://exam@/${database}?host=${process.env.EXAM_POSTGRES_SOCKET}` },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    const stopped = once(server, 'exit');
    try {
      const lines = createInterface({ input: server.stdout });
      const { value: url } = await lines[Symbol.asyncIterator]().next();
      if (!url) throw new Error('Django завершился до запуска страницы каталога');
      await use({ url, query });
    } finally {
      server.kill();
      await stopped;
    }
  }, { scope: 'worker' }],
});


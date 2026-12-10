import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';

export default function setupPostgres() {
  const socket = mkdtempSync('/tmp/demo-exam.');
  const data = join(socket, 'data');
  const root = process.getuid() === 0;
  function run(command, args) {
    if (root) execFileSync('runuser', ['-u', 'postgres', '--', command, ...args]);
    else execFileSync(command, args);
  }

  function cleanup() {
    if (existsSync(join(data, 'postmaster.pid'))) {
      run('pg_ctl', ['-D', data, '-m', 'immediate', '-w', 'stop']);
    }
    rmSync(socket, { recursive: true, force: true });
  }

  try {
    if (root) execFileSync('chown', ['postgres', socket]);
    run('initdb', ['-D', data, '-U', 'exam', '-A', 'trust', '-E', 'UTF8', '--no-locale']);
    run('pg_ctl', ['-D', data, '-l', join(socket, 'server.log'),
      '-o', `-k ${socket} -c listen_addresses=''`, '-w', 'start']);
    process.env.EXAM_POSTGRES_SOCKET = socket;
    return cleanup;
  } catch (error) {
    cleanup();
    throw error;
  }
}

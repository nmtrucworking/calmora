#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const backend = join(root, 'apps/backend');
const frontend = join(root, 'apps/frontend');
const venvPython = join(backend, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
const localDatabase = 'postgresql://senova:senova_local_dev@127.0.0.1:5433/senova';
const action = process.argv[2] ?? 'dev';

function run(command, args, cwd = root, env = process.env) {
  console.log(`\n> ${command} ${args.join(' ')}`);
  const result = spawnSync(command, args, { cwd, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} exited with code ${result.status}`);
}

function available(command, args = ['--version']) {
  return spawnSync(command, args, { stdio: 'ignore' }).status === 0;
}

function backendPython() {
  if (!existsSync(venvPython)) {
    const systemPython = process.env.PYTHON_BIN || (available('python3.12') ? 'python3.12' : 'python3');
    if (!available(systemPython)) throw new Error('Python 3.12+ is required. Set PYTHON_BIN to your Python executable.');
    run(systemPython, ['-m', 'venv', join(backend, '.venv')]);
  }
  return venvPython;
}

function ensureEnv() {
  for (const directory of [backend, frontend]) {
    const target = join(directory, '.env');
    if (!existsSync(target)) {
      copyFileSync(join(directory, '.env.example'), target);
      console.log(`Created ${target}`);
    }
  }
}

function readEnv(path) {
  const result = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (match) result[match[1]] = match[2].trim().replace(/^("|')(.*)\1$/, '$2');
  }
  return result;
}

function setup(force = false) {
  ensureEnv();
  if (force || !existsSync(join(frontend, 'node_modules'))) run('npm', ['ci', '--prefix', 'apps/frontend']);
  const hadVenv = existsSync(venvPython);
  const python = backendPython();
  if (force || !hadVenv) run(python, ['-m', 'pip', 'install', '-r', 'requirements.txt'], backend);
}

function backendEnvironment() {
  return { ...readEnv(join(backend, '.env')), ...process.env };
}

async function ensureDatabase(env) {
  if (!env.DATABASE_URL) throw new Error('Set DATABASE_URL in apps/backend/.env.');
  if (env.DATABASE_URL !== localDatabase) return;
  if (!available('docker', ['compose', 'version'])) throw new Error('Docker Compose is required for the default local database.');
  if (!available('docker', ['info'])) throw new Error('Docker Engine is not running. Start Docker Desktop, then run npm run dev again.');
  run('docker', ['compose', 'up', '-d', 'db']);
  for (let attempt = 0; attempt < 30; attempt++) {
    if (available('docker', ['compose', 'exec', '-T', 'db', 'pg_isready', '-U', 'senova', '-d', 'senova'])) return;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error('PostgreSQL did not become healthy within 30 seconds. Run docker compose logs db.');
}

function migrate(env) {
  run(venvPython, ['-m', 'alembic', 'upgrade', 'head'], backend, env);
  run(venvPython, ['-m', 'app.seed_import'], backend, env);
  run(venvPython, ['-m', 'app.seed_trace_mockdata'], backend, env);
}

function startServices(env) {
  const services = [
    spawn(venvPython, ['-m', 'uvicorn', 'app.main:app', '--reload', '--host', '127.0.0.1', '--port', '8000', '--env-file', '.env'], { cwd: backend, env, stdio: 'inherit' }),
    spawn(venvPython, ['-m', 'app.notifications'], { cwd: backend, env, stdio: 'inherit' }),
    spawn('npm', ['run', 'dev', '--prefix', 'apps/frontend', '--', '--host', '127.0.0.1'], { cwd: root, env: process.env, stdio: 'inherit' }),
  ];
  console.log('\nFrontend: http://127.0.0.1:5173  |  API: http://127.0.0.1:8000/docs');
  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    for (const service of services) if (service.exitCode === null) service.kill('SIGTERM');
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  for (const service of services) {
    service.on('error', (error) => { console.error(error); stop(); process.exitCode = 1; });
    service.on('exit', (code) => { if (!stopping) { process.exitCode = code || 1; stop(); } });
  }
}

try {
  if (action === 'setup') {
    setup(true);
  } else if (action === 'dev' || action === 'migrate') {
    setup();
    const env = backendEnvironment();
    await ensureDatabase(env);
    migrate(env);
    if (action === 'dev') startServices(env);
  } else if (action === 'check') {
    setup();
    run('npm', ['run', 'check', '--prefix', 'apps/frontend']);
    const env = backendEnvironment();
    run(venvPython, ['-m', 'ruff', 'format', '--check', 'app', 'migrations', 'tests', 'scripts'], backend, env);
    run(venvPython, ['-m', 'ruff', 'check', 'app', 'migrations', 'tests', 'scripts'], backend, env);
    run(venvPython, ['-m', 'mypy', 'app'], backend, env);
    run(venvPython, ['-m', 'pytest', '-q'], backend, env);
  } else {
    throw new Error(`Unknown action: ${action}`);
  }
} catch (error) {
  console.error(`\n${error.message}`);
  process.exitCode = 1;
}

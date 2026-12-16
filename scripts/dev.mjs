// 서버(5000)와 화면(5173)을 한 번에 켭니다:  npm run dev
//   npm run dev:memory → MongoDB 없이 메모리에 저장하는 연습용 서버 (끄면 회원·기록이 사라져요)
import { spawn } from 'node:child_process';

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const memory = process.argv.includes('--memory');
const procs = [
  ['server', memory ? ['run', 'dev:memory', '--prefix', 'server'] : ['run', 'dev', '--prefix', 'server'], '\x1b[35m'],
  ['client', ['run', 'dev', '--prefix', 'client'], '\x1b[36m'],
].map(([name, args, color]) => {
  const p = spawn(npm, args, { stdio: ['ignore', 'pipe', 'pipe'], shell: process.platform === 'win32' });
  const tag = `${color}[${name}]\x1b[0m `;
  const out = (d) => process.stdout.write(d.toString().split('\n').filter(Boolean).map((l) => tag + l).join('\n') + '\n');
  p.stdout.on('data', out); p.stderr.on('data', out);
  p.on('exit', (code) => console.log(`${tag}끝남 (코드 ${code})`));
  return p;
});
const stop = () => { procs.forEach((p) => p.kill()); process.exit(0); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);

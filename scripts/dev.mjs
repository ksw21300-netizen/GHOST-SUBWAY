// 서버(4000)와 웹(5174)을 한 번에 켭니다:  npm run dev
// 서버가 MongoDB 에 못 붙어도 웹은 그대로 돌아가요(도감·게임은 이 기기 저장으로 동작).
import { spawn } from 'node:child_process';

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const procs = [
  ['server', ['run', 'dev', '--prefix', 'server'], '\x1b[35m'],
  ['web', ['run', 'dev', '--prefix', 'web'], '\x1b[36m'],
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

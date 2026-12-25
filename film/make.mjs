import { spawn, execFileSync } from 'node:child_process'; import fs from 'node:fs';
const O = '/tmp/film'; fs.rmSync(O, { recursive: true, force: true }); fs.mkdirSync(O); const wait = ms => new Promise(r => setTimeout(r, ms));
const p = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--user-data-dir=/tmp/chr2', '--remote-debugging-port=9334', '--proxy-server=' + process.env.HTTPS_PROXY, '--proxy-bypass-list=localhost', 'about:blank'], { stdio: 'ignore' });
let l; for (let i = 0; i < 40 && !l; i++) l = await fetch('http://127.0.0.1:9334/json').then(r => r.json()).catch(() => wait(500));
const ws = new WebSocket(l.find(x => x.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let id = 0; const w = {}; ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) w[m.id](m.result); };
const c = (method, params = {}) => new Promise(r => { w[++id] = r; ws.send(JSON.stringify({ id, method, params })); }); const js = e => c('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
await c('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false }); await c('Page.navigate', { url: 'http://localhost:8099/film/film.html' }); await wait(2000);
await js(`window.d=document.getElementById('f').contentDocument; window.card=h=>{const k=document.getElementById('card');k.style.display=h?'flex':'none';k.innerHTML=h||''}; window.focusOn=t=>{const D=d;D.querySelectorAll('article').forEach(a=>{const on=t&&a.innerText.includes(t);a.style.opacity=!t||on?1:.25;if(on)a.scrollIntoView({block:'center'})})}; document.getElementById('f').contentWindow.document.documentElement.style.fontSize='17px'`);
const scenes = [
 [`card('<h1>Receipts</h1>Does the résumé hold up?')`, 'A résumé is a list of claims. Many of them already have a public record.', 5],
 [`card('');d.getElementById('ex').click()`, 'Paste a résumé. This one is made up. It stays in the browser tab.', 6, 9000],
 [`focusOn('Kubernetes')`, 'This job ended in 2012. Kubernetes was first public in 2014.', 7],
 [`focusOn('FastAPI was')`, 'Eleven years with a tool that is about eight years old.', 6],
 [`focusOn('Created the npm')`, 'npm credits this package to someone else. The record is one click away.', 7],
 [`focusOn('nature14539')`, 'Crossref credits the paper to others. Each one comes with a question, never a verdict.', 7],
 [`focusOn('Contributed fixes')`, 'Honest work often leaves no trace. That is “could not confirm”, and it never counts against anyone.', 8],
 [`card('<table><tr><td>Honest résumés wrongly questioned<td><b>0 of 84</b><tr><td>Made-up claims that contradict a record<td><b>52 of 52</b> questioned<tr><td>Made-up claims with no usable record<td><b>0 of 32</b> questioned</table>')`, '168 synthetic résumés, written by the same AI that built the tool. Real rates are unknown.', 9],
 [`card('<h1>What leaves the browser</h1>Only a package name, a DOI or a paper title.<br>Never the résumé. Never the candidate’s name.')`, 'No server, no account, no camera, nothing stored.', 7],
 [`card('');focusOn('');d.defaultView.scrollTo(0,0)`, 'Copy the report into your hiring notes, and give the candidate the same copy.', 6],
 [`card('<h1>Receipts</h1>resume-receipts-farb.vercel.app<br>Hack the Halls, résumé and profile authenticity')`, 'Try it with the made-up résumé. Nothing to install.', 5]];
let i = 0, list = ''; for (const [e, cap, sec, pause] of scenes) { await js(e); await js(`document.getElementById('cap').textContent=${JSON.stringify(cap)}`); await wait(pause || 400); const f = `${O}/${String(i++).padStart(2, '0')}.png`; fs.writeFileSync(f, Buffer.from((await c('Page.captureScreenshot')).data, 'base64')); list += `file '${f}'\nduration ${sec}\n`; }
fs.writeFileSync(O + '/l.txt', list + `file '${O}/${String(i - 1).padStart(2, '0')}.png'\n`); p.kill();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', O + '/l.txt', '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-movflags', '+faststart', O + '/demo.mp4']);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-pattern_type', 'glob', '-i', O + '/??.png', '-vf', 'scale=640:-1,tile=3x4', '-frames:v', '1', O + '/sheet.jpg']); process.exit(0);

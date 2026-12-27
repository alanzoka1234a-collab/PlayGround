import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { dirname, join, resolve } from 'node:path'

const project = resolve(process.env.PROJECT_DIR || process.cwd())
const source = join(project, 'docs/STEELMC-SETUP.md')
const output = join(project, 'dist/index.html')
const markdown = await readFile(source, 'utf8')

const escapeHtml = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
const inline = (value) => escapeHtml(value)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*([^*]+)\*/g, '<em>$1</em>')
const slug = (value) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim())

function renderMarkdown(sourceText) {
  const lines = sourceText.replace(/\r/g, '').split('\n')
  const html = []
  let index = 0
  while (index < lines.length) {
    const line = lines[index].trim()
    if (!line) { index++; continue }
    if (line.startsWith('```')) {
      const code = []
      index++
      while (index < lines.length && !lines[index].trim().startsWith('```')) code.push(lines[index++])
      index++
      html.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`)
      continue
    }
    const heading = /^(#{1,4})\s+(.+)$/.exec(line)
    if (heading) {
      const level = heading[1].length
      const text = heading[2].replace(/\s+#+$/, '')
      html.push(`<h${level} id="${slug(text)}">${inline(text)}</h${level}>`)
      index++
      continue
    }
    if (line.startsWith('|') && index + 1 < lines.length && /^\s*\|?\s*:?-{3,}/.test(lines[index + 1])) {
      const headers = cells(line)
      index += 2
      const rows = []
      while (index < lines.length && lines[index].trim().startsWith('|')) rows.push(cells(lines[index++]))
      html.push(`<div class="table-wrap"><table><thead><tr>${headers.map((cell) => `<th>${inline(cell)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${headers.map((_, column) => `<td>${inline(row[column] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`)
      continue
    }
    if (/^[-*]\s+/.test(line)) {
      const items = []
      while (index < lines.length && /^\s*[-*]\s+/.test(lines[index])) items.push(`<li>${inline(lines[index++].trim().replace(/^[-*]\s+/, ''))}</li>`)
      html.push(`<ul>${items.join('')}</ul>`)
      continue
    }
    if (/^\d+\.\s+/.test(line)) {
      const items = []
      while (index < lines.length && /^\s*\d+\.\s+/.test(lines[index])) items.push(`<li>${inline(lines[index++].trim().replace(/^\d+\.\s+/, ''))}</li>`)
      html.push(`<ol>${items.join('')}</ol>`)
      continue
    }
    const paragraph = [line]
    index++
    while (index < lines.length && lines[index].trim() && !/^(#{1,4}\s|```|\s*[-*]\s+|\s*\d+\.\s+|\s*\|)/.test(lines[index])) paragraph.push(lines[index++].trim())
    html.push(`<p>${inline(paragraph.join(' '))}</p>`)
  }
  return html.join('\n')
}

const content = renderMarkdown(markdown)
const digest = createHash('sha256').update(markdown).digest('hex').slice(0, 12)
const page = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#101820">
  <meta name="description" content="Guia de configuração do servidor STEELMC: economia, plugins, scoreboard e permissões.">
  <title>STEELMC — Guia do servidor</title>
  <style>
    :root{color-scheme:dark;--bg:#0b1117;--panel:#111a23;--line:#243442;--text:#e7edf2;--muted:#91a2b1;--cyan:#65d5e8;--gold:#e5b75e;--green:#73d0a4;--code:#0a1015}
    *{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:radial-gradient(ellipse at 74% -10%,#1d3b47 0,transparent 42%),var(--bg);color:var(--text);font:16px/1.7 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
    a{color:var(--cyan);text-decoration:none}a:hover{text-decoration:underline}.shell{max-width:1180px;margin:auto;padding:0 28px}.topbar{height:74px;border-bottom:1px solid #ffffff12;display:flex;align-items:center;justify-content:space-between}.brand{display:flex;align-items:center;gap:12px;font-weight:850;letter-spacing:.13em}.mark{width:34px;height:34px;border:1px solid #68d5e877;border-radius:10px;display:grid;place-items:center;color:var(--cyan);font-size:13px}.online{color:var(--green);font-size:12px;letter-spacing:.08em;text-transform:uppercase}.hero{padding:58px 0 34px;max-width:820px}.eyebrow{color:var(--cyan);font-size:12px;font-weight:750;letter-spacing:.16em;text-transform:uppercase}.hero h1{font-size:clamp(38px,7vw,68px);line-height:1.04;letter-spacing:-.055em;margin:12px 0 16px}.hero h1 span{color:var(--cyan)}.hero p{font-size:18px;color:#aab8c3;max-width:700px}.chips{display:flex;gap:9px;flex-wrap:wrap;margin-top:24px}.chip{border:1px solid var(--line);border-radius:999px;padding:6px 12px;color:#b8c5ce;font-size:12px}.layout{display:grid;grid-template-columns:235px minmax(0,1fr);gap:30px;align-items:start;padding-bottom:72px}.side{position:sticky;top:20px;padding:18px;border:1px solid var(--line);background:#101820c9;border-radius:14px}.side b{display:block;color:#9badba;text-transform:uppercase;letter-spacing:.12em;font-size:10px;margin-bottom:12px}.side a{display:block;padding:7px 0;color:#c5d0d8;font-size:13px}.article{min-width:0;border:1px solid var(--line);background:linear-gradient(145deg,#131e28,#0e151d 60%);border-radius:16px;padding:clamp(22px,4vw,44px);box-shadow:0 22px 70px #0003}.article h1{display:none}.article h2{font-size:25px;line-height:1.25;letter-spacing:-.025em;margin:42px 0 16px;padding-top:22px;border-top:1px solid #ffffff12;scroll-margin-top:20px}.article h2:first-of-type{margin-top:0;border-top:0;padding-top:0}.article h3{font-size:18px;margin:26px 0 10px}.article p,.article li{color:#bac6ce}.article ul,.article ol{padding-left:22px}.article li{padding:3px 0}.article strong{color:#f3f6f8}.article code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:.88em;color:#9fe8ed;background:#0b1218;padding:2px 6px;border-radius:5px}.article pre{overflow:auto;background:var(--code);border:1px solid var(--line);border-radius:10px;padding:16px 18px;line-height:1.6}.article pre code{padding:0;background:none;color:#b7d6d9;font-size:13px}.table-wrap{overflow:auto;margin:18px 0}table{border-collapse:collapse;min-width:620px;width:100%;font-size:13px}th,td{text-align:left;padding:11px 12px;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--cyan);font-weight:700;background:#ffffff05}td{color:#bdc9d1}td code{white-space:nowrap}.footer{border-top:1px solid #ffffff12;color:#7f929f;font-size:12px;padding:22px 0 30px;display:flex;justify-content:space-between;gap:12px}
    @media(max-width:760px){.shell{padding:0 16px}.topbar{height:64px}.hero{padding:40px 0 25px}.hero p{font-size:16px}.layout{display:block}.side{position:static;margin-bottom:16px;display:flex;gap:8px;overflow:auto;white-space:nowrap;padding:10px}.side b{display:none}.side a{padding:4px 8px}.article{padding:22px 18px}.article h2{font-size:22px;margin-top:32px}.footer{flex-direction:column}.online{font-size:10px}}
  </style>
</head>
<body>
  <header class="topbar shell"><div class="brand"><div class="mark">SM</div><span>STEELMC</span></div><div class="online">● Configuração do servidor</div></header>
  <section class="hero shell"><div class="eyebrow">Survival · PvP · Progressão</div><h1>Economia forte.<br><span>Jogo direto.</span></h1><p>Central de configuração do STEELMC — visão prática dos plugins, moedas, scoreboard e permissões para preparar a abertura com segurança.</p><div class="chips"><span class="chip">JAVA EDITION</span><span class="chip">PAPER 1.21.x</span><span class="chip">JAVA 21</span><span class="chip">steelmc.net</span></div></section>
  <main class="layout shell"><nav class="side" aria-label="Seções"><b>Neste guia</b><a href="#1-plugins-recomendados">Plugins</a><a href="#2-scoreboard">Scoreboard</a><a href="#3-economia-e-moedas">Economia</a><a href="#4-alias-leilao">Leilão</a><a href="#5-permissoes-iniciais-luckperms">Permissões</a><a href="#6-checklist-antes-de-abrir">Checklist</a></nav><article class="article"><div class="guide-content">${content}</div></article></main>
  <footer class="footer shell"><span>STEELMC · steelmc.net</span><span>Guia gerado do projeto · build ${digest}</span></footer>
</body>
</html>`

await mkdir(dirname(output), { recursive: true })
await writeFile(output, page)
console.log(`Built ${output} from ${source} (${digest})`)

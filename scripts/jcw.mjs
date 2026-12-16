import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const url = 'https://github.com/cerary/MINI-EntryNav2-JCW-Gauge'
const rev = '134b3f09d3a05f0b7ab500712e7d4aca6eec7934'
const ref = resolve('references/MINI-EntryNav2-JCW-Gauge')
const native = process.argv.includes('--native')
const build = resolve('references/.build', native ? 'cooper-s' : '.')
mkdirSync(build, {recursive:true})
function git(directory, ...args) {
  return execFileSync('git', ['-C', directory, ...args], { encoding: 'utf8' }).trim()
}

function prepareDirectory(prefix, target, prepare) {
  const temporary = mkdtempSync(prefix)
  try {
    prepare(temporary)
    renameSync(temporary, target)
  } finally {
    rmSync(temporary, { recursive: true, force: true })
  }
}

if (!existsSync(ref)) {
  prepareDirectory(resolve('references/.checkout-'), ref, temporary => {
    git(temporary, 'init')
    git(temporary, 'remote', 'add', 'origin', url + '.git')
    git(temporary, 'fetch', '--depth=1', 'origin', rev)
    git(temporary, 'sparse-checkout', 'set', 'src', 'res/jcw-native', 'tests')
    git(temporary, 'checkout', '--detach', rev)
  })
}
if (git(ref, 'rev-parse', 'HEAD') !== rev) throw Error('请核对上游版本与 View 字段映射')
let source = ref
if (native) {
  const patch = resolve('native/cooper-s.patch')
  const hash = createHash('sha256').update(readFileSync(patch)).digest('hex').slice(0, 12)
  source = resolve(build, 'source-' + hash)
  if (!existsSync(source)) {
    prepareDirectory(resolve(build, 'source-tmp-'), source, temporary => {
      const archive = execFileSync('git', ['-C', ref, 'archive', rev], { maxBuffer: 32 * 1024 * 1024 })
      execFileSync('tar', ['-xf', '-'], { cwd: temporary, input: archive })
      execFileSync('patch', ['-p1', '-i', patch], { cwd: temporary, stdio: 'inherit' })
    })
  }
  console.log(source)
}
const output = native ? 'public/cooper-s-preview.html' : 'references/jcw-preview.html'
const exe = resolve(build,'render')
execFileSync('c++',['-std=c++17','-O2','-I'+source+'/src','scripts/jcw.cpp',
  source+'/src/jcw_draw.cpp','-lz','-o',exe],{stdio:'inherit'})
execFileSync(exe,[],{cwd:build})
const screens = [[0,'运动仪表'],[2,'油耗与行程'],[3,'性能计时'],[4,'车辆状态']]
const tabs = screens.map(([id,title],i)=>{
  const bytes=readFileSync(resolve(build,id+'.png'))
  if(bytes.readUInt32BE(16)!==1280 || bytes.readUInt32BE(20)!==480) throw Error(title)
  return `<input type="radio" name="page" id="p${id}" ${i?'':'checked'}>
    <label for="p${id}">${title}</label>
    <div class="frame"><img alt="${title}" src="data:image/png;base64,${bytes.toString('base64')}"></div>`
}).join('')
writeFileSync(output,`<!doctype html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,"><title>JCW · 中控预览</title>
<style>
body{background:#0c0e12;color:#eee;font:clamp(12px,1.6vw,17px) system-ui;margin:0 auto;width:min(96%,1280px)}
h1{font-size:1.3em;margin:0}
.preview-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:5vh 0 2vh}
#view-toggle{cursor:pointer;font:inherit;font-size:13px;border-radius:8px;padding:.6em .8em;color:inherit;background:#24262c;border:1px solid #444}
/* The ring is at x=542 in the 1280px image. Pad 196px on the left to center it. */
body.centered{width:min(96%,1476px)}
.centered main{padding-top:calc(480 / 1476 * 100% + 24px)}
.centered .frame img{width:calc(1280 / 1476 * 100%);margin-left:calc(196 / 1476 * 100%)}
main{display:flex;justify-content:center;gap:1vw;position:relative;padding-top:calc(37.5% + 24px)}
input{position:absolute;opacity:0}
label{cursor:pointer;padding:.7em 1em;border-radius:8px;background:#24262c}
input:checked+label{background:${native ? "#ff9d58;color:#1a100b" : "#be2832"}}
input:focus-visible+label{outline:2px solid white}
.frame{display:none;position:absolute;top:0;left:0;width:100%;overflow:hidden;background:${native ? "#100e0f" : "radial-gradient(#18212b,#030406)"}}
.frame img{display:block;width:100%;height:auto}
input:checked+label+.frame{display:block}
p,a{color:#aab1ba;font-size:14px}
</style>
<body${native ? ' class="centered"' : ''}>
${native ? '<p><a href="./">← 中控工作台</a></p>' : ''}
<header class="preview-heading">
  <h1>MINI F56　/　${native ? 'Cooper S' : 'JCW Gauge'}</h1>
  ${native ? '<button id="view-toggle" aria-pressed="false">完整画布</button>' : ''}
</header>
<main>${tabs}</main>
<p><span id="view-description">${native ? '中控圆心视图' : '1280 × 480'}</span> · 模拟静态数据</p>
${native ? `<script>
const toggle = document.querySelector('#view-toggle')
toggle.addEventListener('click', () => {
  const centered = document.body.classList.toggle('centered')
  toggle.setAttribute('aria-pressed', String(!centered))
  toggle.textContent = centered ? '完整画布' : '中控圆心视图'
  document.querySelector('#view-description').textContent = centered ? '中控圆心视图' : '1280 × 480 完整画布'
})
</script>` : ''}
<a href="${url}/tree/${rev}">cerary / MINI-EntryNav2-JCW-Gauge · ${rev.slice(0,7)}</a>
<p>基于 MGD4096 / Gauge-App-for-NBTEvo-and-EntryNav2 · <a href="https://polyformproject.org/licenses/noncommercial/1.0.0/">PolyForm Noncommercial 1.0.0</a> · 字形 SIL OFL 1.1</p></html>`)
console.log(resolve(output))

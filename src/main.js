import { channels, simulate } from './telemetry.js'

const $ = selector => document.querySelector(selector)
const defaults = {
  slots:['speed','rpm','coolant','oil','boost','voltage'],
  accent:'#ffbf39', paint:'#f4aa14', showCar:true, showControls:true
}
const key = 'mini-display-v1'
let config = structuredClone(defaults)
try {
  const saved = JSON.parse(localStorage.getItem(key))
  if(saved?.slots?.length===6 && saved.slots.every(id=>Object.hasOwn(channels,id))) Object.assign(config,saved)
} catch {}
let mode=2, manual, running=true, elapsed=0, redrawCar
const icons = {
  coolant:'M10 14V5a2 2 0 0 1 4 0v9m-4-6h4m-4 6a4 4 0 1 0 4 0M17 6h4m-4 4h3M2 17h3m-3 4h4m12-4h4m-4 4h4',
  oil:'M2 9h12l2 3 6-4-5 10H6L2 13zM6 5h7M9 5v4',
  boost:'M21 13a9 9 0 1 0-9 9h9v-5h-9a4 4 0 1 1 4-4 3 3 0 1 1-6 0',
  voltage:'M2 7h20v13H2zM5 4h4m6 0h4M5 13h4m6 0h4m-2-2v4',
  fuel:'M3 21V4h11v17M1 21h15M3 11h11m0 3h3v4a2 2 0 0 0 4 0V9l-4-5',
  other:'M3 18a10 10 0 1 1 18 0M12 15l5-6M7 18h10'
}
function gauge(id) {
  const [,unit,max,,red]=channels[id]
  const count=id==='speed'?13:id==='rpm'?8:max<=20?4:5
  let marks=''
  for(let i=0;i<=count*5;i++){
    const fraction=i/(count*5), degrees=-130+fraction*260
    const label=+(fraction*max/(id==='rpm'?1000:1)).toFixed(1)
    const color=fraction*max>=red?'#ff534a':i%5?'#60636a':'#e7e7e7'
    marks+=`<g transform="rotate(${degrees})" color="${color}">
      <path stroke="currentColor" stroke-width="${i%5?1:2}" d="M0 -137v${i%5?6:13}"/>
      ${i%5?'':`<text y="5" fill="currentColor" transform="translate(0 -109) rotate(${-degrees})">${label}</text>`}
    </g>`
  }
  return `<svg viewBox="-160 -160 320 320">
    <circle r="155" stroke="#34373b" fill="none"/>
    <path d="M-111.08 93.2A145 145 0 1 1 111.08 93.2" pathLength="100" fill="none" stroke="#32353b" stroke-width="5"/>
    <path class="arc" d="M-111.08 93.2A145 145 0 1 1 111.08 93.2" pathLength="100" fill="none" stroke="var(--accent)" stroke-width="5"/>
    ${marks}
    <path class="needle" d="M-4 -152h8L0 -125z" fill="var(--accent)"/>
    </svg><div class="reading"><strong></strong>${unit}</div>
    <div class="caption">${id==='rpm'?'×1000 RPM':channels[id][0]}</div>`
}
function metric(id) {
  const [label,unit]=channels[id]
  return `<article><div><svg viewBox="0 0 24 24"><path d="${icons[id]||icons.other}"/></svg>${label}</div>
  <strong></strong> ${unit}<aside><div></div></aside></article>`
}
const dials = [...document.querySelectorAll('.dial')]
const modes = [...document.querySelectorAll('nav button')]
function render() {
  document.documentElement.style.setProperty('--accent',config.accent)
  $('#center').hidden=!config.showCar
  $('#cluster').classList.toggle('pair',!config.showCar)
  $('footer').hidden=!config.showControls
  dials.forEach((el,i)=>el.innerHTML=gauge(config.slots[i]))
  $('#metrics').innerHTML=config.slots.slice(2).map(metric).join('')
  redrawCar?.()
  update()
}
function update(){
  const data=simulate(elapsed,mode,manual)
  displayTelemetry(data)
  modes.forEach((el,i)=>el.setAttribute('aria-pressed',manual==null && mode===i))
}
function displayTelemetry(data){
  $('#gear').textContent=data.gear ?? '—'
  $('#speed').value=data.speed
  $('output').textContent=data.speed+' km/h'
  $('time').textContent=new Date().toTimeString().slice(0,5)
  const elements=[...dials,...document.querySelectorAll('article')]
  config.slots.forEach((id,i)=>{
    const el=elements[i], value=data[id], [,,max,precision,red]=channels[id]
    const pct=!Number.isFinite(value)?0:Math.min(100,Math.max(0,value/max*100))
    el.querySelector('strong').textContent=Number.isFinite(value)?value.toFixed(precision):'—'
    el.classList.toggle('warn',value>=red)
    if (i<2) {
      el.querySelector('.arc').setAttribute('stroke-dasharray',pct+' 100')
      el.querySelector('.needle').setAttribute('transform','rotate('+(pct*2.6-130)+')')
    } else el.querySelector('aside div').style.width=pct+'%'
  })
}
modes.forEach((el,i)=>el.onclick=()=>{mode=i; manual=undefined;update()})
$('#speed').oninput=e=>{manual=e.target.valueAsNumber;update()}
function playback(){
  $('#play').innerHTML=running?'Ⅱ':'▶'
  $('#play').ariaLabel=running?'暂停模拟':'继续模拟'
  $('#status').textContent=running?'模拟数据':'模拟已暂停'
}
$('#play').onclick=()=>{running=!running;playback()}
$('#custom').onclick=()=>$('dialog').showModal()
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
function save(){
  render()
  try {localStorage.setItem(key,JSON.stringify(config))} catch {$('dialog p').textContent='浏览器未允许保存，更改仅在本次预览中有效。'}
}
function settings(){
  $('#choices').replaceChildren()
  config.slots.forEach((id,i)=>{
    const label=document.createElement('label')
    label.textContent=['左主表','右主表'][i]||'辅助读数 '+(i-1)
    const select=document.createElement('select')
    for(const [k,[name]] of Object.entries(channels)) select.add(new Option(name,k,false,id===k))
    select.onchange=()=>{config.slots[i]=select.value;save()}
    label.append(select)
    $('#choices').append(label)
  })
  for(const id of ['accent','paint','showCar','showControls']){
    const input=$('#'+id), prop=input.type==='checkbox'?'checked':'value'
    input[prop]=config[id]
    input.oninput=()=>{config[id]=input[prop];save()}
  }
}
$('#reset').onclick=()=>{Object.assign(config,structuredClone(defaults));settings();save()}
settings()
playback()
render()
setInterval(()=>{if(running) elapsed+=.2;update()},200)
import('./car.js').then(({mountCar})=>mountCar($('#vehicle'),$('#angle'),config)).then(draw=>redrawCar=draw).catch(error=>{
  console.error(error)
  $('#vehicle').textContent='3D 预览不可用'
  $('#angle').hidden=true
})

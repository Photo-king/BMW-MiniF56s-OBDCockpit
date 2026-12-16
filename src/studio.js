import { channels, simulate } from './telemetry.js'
import './studio.css'

const pages = [
  { label: '运动仪表', slots: ['rpm', 'boost', 'speed', 'oil', 'coolant'] },
  { label: '油耗与行程', slots: ['fuel', 'average', 'distance', 'duration', 'used'] },
  { label: '车辆状态', slots: ['oil', 'voltage', 'fuel', 'coolant', 'intake'] }
]
const signals = {
  ...channels,
  average: ['平均油耗', 'L/100 km', 25, 1],
  distance: ['行程距离', 'km', 100, 1],
  duration: ['行程时间', 'min', 60, 1],
  used: ['本次耗油', 'L', 10, 2]
}
const defaults = { accent: '#ff9d58', slots: pages.map(page => page.slots) }
const storageKey = 'mini-center-display-v1'
const $ = selector => document.querySelector(selector)
const names = ['左上', '左下', '中央', '右上', '右下']
let preferences = structuredClone(defaults)
try {
  const saved = JSON.parse(localStorage.getItem(storageKey))
  if (saved?.slots?.length === pages.length &&
      saved.slots.every(row => Array.isArray(row) && row.length === names.length &&
        row.every(signal => Object.hasOwn(signals, signal)))) {
    preferences.slots = saved.slots
  }
  if (/^#[0-9a-f]{6}$/i.test(saved?.accent)) preferences.accent = saved.accent
} catch {}

let activePage = 0
let mode = 2
let manualSpeed
let running = true
let seconds = 0
let distance = 0
let fuelUsed = 0

function addButtons(selector, labels, select) {
  return labels.map((label, index) => {
    const button = document.createElement('button')
    button.textContent = label
    button.addEventListener('click', () => select(index))
    $(selector).append(button)
    return button
  })
}
const pageButtons = addButtons('#pages', pages.map(page => page.label), index => {
  activePage = index
  renderPage()
})
const modeButtons = addButtons('#modes', ['怠速', '城市', '巡航', '运动'], index => {
  mode = index
  manualSpeed = undefined
  renderReadings()
})

function renderPage() {
  const slots = preferences.slots[activePage]
  pageButtons.forEach((button, index) => button.setAttribute('aria-pressed', index === activePage))
  $('#instruments').innerHTML = slots.map((id, index) => {
    const [label, unit] = signals[id]
    return index === 2
      ? `<section class="dial"><div class="dial-face"><span>${label}</span>
          <strong></strong><span>${unit}</span><b class="gear"></b></div></section>`
      : `<section class="readout"><div>${label}</div>
          <p><strong></strong> <span>${unit}</span></p><div class="meter"></div></section>`
  }).join('')
  $('#choices').replaceChildren(...slots.map((id, index) => {
    const label = document.createElement('label')
    label.textContent = names[index]
    const select = document.createElement('select')
    for (const [key, [name]] of Object.entries(signals)) {
      select.add(new Option(name, key, false, id === key))
    }
    select.addEventListener('change', () => {
      const next = select.value
      const previous = slots.indexOf(next)
      if (previous !== -1) {
        slots[previous] = slots[index]
        $('#choices').querySelectorAll('select')[previous].value = slots[index]
      }
      slots[index] = next
      save()
      renderPage()
      $('#choices').querySelectorAll('select')[index].focus()
    })
    label.append(select)
    return label
  }))
  renderReadings()
}

function renderReadings() {
  const frame = simulate(seconds, mode, manualSpeed)
  const data = {
    ...frame, distance, duration: seconds / 60, used: fuelUsed,
    average: distance > .01 ? fuelUsed / distance * 100 : null,
    fuel: Math.max(0, frame.fuel - fuelUsed / 44 * 100)
  }
  $('#speed').value = frame.speed
  $('output').textContent = frame.speed + ' km/h'
  $('time').textContent = new Date().toTimeString().slice(0, 5)
  $('.gear').textContent = frame.gear
  $('#instruments').querySelectorAll('section').forEach((element, index) => {
    const id = preferences.slots[activePage][index]
    const [,, max, precision, warning] = signals[id]
    const value = data[id]
    const ratio = Math.min(1, Math.max(0, (value ?? 0) / max))
    element.querySelector('strong').textContent = Number.isFinite(value) ? value.toFixed(precision) : '—'
    element.style.setProperty('--level', ratio * 100 + '%')
    element.style.setProperty('--sweep', ratio * 270 + 'deg')
    element.classList.toggle('warning', value >= (warning ?? Infinity))
  })
  modeButtons.forEach((button, index) => {
    button.setAttribute('aria-pressed', manualSpeed === undefined && mode === index)
  })
}

function save() {
  document.documentElement.style.setProperty('--accent', preferences.accent)
  $('#accent').value = preferences.accent
  try {
    localStorage.setItem(storageKey, JSON.stringify(preferences))
  } catch {
    $('.editor p').textContent = '当前浏览器无法保存设置。'
  }
}

$('#speed').addEventListener('input', event => {
  manualSpeed = event.target.valueAsNumber
  renderReadings()
})
$('#accent').addEventListener('input', event => {
  preferences.accent = event.target.value
  save()
})
$('#reset').addEventListener('click', () => {
  preferences = structuredClone(defaults)
  save()
  renderPage()
})
$('#play').addEventListener('click', event => {
  running = !running
  event.currentTarget.textContent = running ? 'Ⅱ' : '▶'
  event.currentTarget.ariaLabel = running ? '暂停模拟' : '继续模拟'
})
$('#fullscreen').addEventListener('click', async () => {
  const bezel = $('#bezel')
  try {
    await bezel.requestFullscreen()
  } catch {
    bezel.classList.toggle('expanded')
  }
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') $('#bezel').classList.remove('expanded')
})
setInterval(() => {
  if (running) {
    const frame = simulate(seconds, mode, manualSpeed)
    seconds += .2
    distance += frame.speed * .2 / 3600
    fuelUsed += (.7 + frame.throttle * .32) * .2 / 3600
  }
  renderReadings()
}, 200)

save()
renderPage()

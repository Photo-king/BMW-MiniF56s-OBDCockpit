// Each channel specifies its display unit, scale, precision and optional warning band.
export const channels = {
  speed: ['车速','km/h',260,0],
  rpm: ['发动机转速','rpm',8000,0,6500],
  coolant: ['冷却液温度','°C',130,0,115],
  oil: ['机油温度','°C',150,0,130],
  boost: ['涡轮增压','bar',2,2],
  voltage: ['电瓶电压','V',18,1],
  throttle: ['节气门开度','%',100,0],
  fuel: ['燃油余量','%',100,0],
  intake: ['进气温度','°C',100,0],
  load: ['发动机负荷','%',100,0]
}

// t in seconds. A manual speed override holds the requested speed.
export function simulate(t, mode, manual) {
  const wave = Math.sin(t * .36)
  const speed = manual ?? Math.round([0, 42 + 14*wave, 88 + 5*wave, 125 + 32*wave][mode])
  const sport = mode === 3
  const gear = speed ? Math.min(6, 1 + Math.floor(speed / (sport ? 32 : 19))) : 0
  const rpm = Math.round(Math.max(780, speed * [0,125,81,55,41,32,26][gear]) + 13*Math.sin(t*2))
  const throttle = speed ? Math.min(100, 12 + speed*.23 + (sport ? 25 : 0) + 6*wave) : 3
  return {
    speed, rpm, gear:gear ? 'D' + gear : 'P', throttle,
    coolant: 92 + 2*Math.sin(t*.13), oil: 104 + 3*Math.sin(t*.09),
    boost: Math.max(0, throttle*.018 - .16), voltage:14.2 + .13*Math.sin(t*.85),
    fuel:68, intake:32 + 3*wave, load:Math.min(100, throttle*1.28)
  }
}

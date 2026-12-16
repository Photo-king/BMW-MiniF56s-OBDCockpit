// One normalized Mode 01 response payload, starting at the service byte.
// Adapter framing, ECU selection and transport belong in the hardware adapter.
const pids = new Map([
  [0x04, ['load', 1, a => a * 100 / 255]],
  [0x05, ['coolant', 1, a => a - 40]],
  [0x0c, ['rpm', 2, (a,b) => (256*a+b)/4]],
  [0x0d, ['speed', 1, a => a]],
  [0x0f, ['intake', 1, a => a - 40]],
  [0x11, ['throttle', 1, a => a * 100 / 255]],
  [0x2f, ['fuel', 1, a => a * 100 / 255]],
  [0x42, ['voltage', 2, (a,b) => (256*a+b)/1000]],
  [0x5c, ['oil', 1, a => a - 40]]
])

export function decodeMode01(payload) {
  if (!(payload instanceof Uint8Array) || payload[0] !== 0x41) return null
  const spec = pids.get(payload[1])
  if (!spec || payload.length !== spec[1]+2) return null
  const [key,,convert] = spec
  return { [key]: convert(payload[2],payload[3]) }
}

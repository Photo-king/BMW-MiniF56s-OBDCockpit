import test from 'node:test'
import assert from 'node:assert/strict'
import { simulate, channels } from './telemetry.js'
import { decodeMode01 } from './obd.js'

test('all simulation modes provide complete readings',()=>{
  for(let mode=0;mode<4;mode++){
    for(let t=0;t<40;t++){
      const frame=simulate(t,mode)
      for(const [key,[,,max]] of Object.entries(channels)) {
        assert.ok(frame[key]>=0 && frame[key]<=max,key)
      }
    }
    assert.equal(simulate(0,mode,0).gear,'P')
    assert.equal(simulate(0,mode,260).speed,260)
  }
})
test('standard Mode 01 payloads',()=>{
  const decode=(...bytes)=>decodeMode01(Uint8Array.of(0x41,...bytes))
  assert.deepEqual(decode(0x0c,0x1f,0x40),{rpm:2000})
  assert.deepEqual(decode(0x0d,88),{speed:88})
  assert.deepEqual(decode(0x05,132),{coolant:92})
  assert.deepEqual(decode(0x42,0x37,0x78),{voltage:14.2})
  assert.equal(decode(0x0c,0),null)
  assert.equal(decode(0xff,0),null)
  assert.equal(decodeMode01(Uint8Array.of(0x7f,0x01,0x11)),null)
})

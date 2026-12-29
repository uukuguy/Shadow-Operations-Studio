import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createStore } from '../src/storage.js'

test('privacy restrictions still permit case progress and the archive in the same tab', () => {
  const store = createStore(() => {
    throw Error('disabled')
  })
  const snapshot = { s: { tick: 83 }, plans: { 1: true } }
  assert.equal(store.read('manual'), null)
  assert.ok(store.temporary)
  assert.equal(store.write('manual', snapshot), false)
  snapshot.s.tick = 120
  assert.equal(store.read('manual').s.tick, 83)
  const copy = store.read('manual')
  copy.s.tick = 152
  assert.equal(store.read('manual').s.tick, 83)
  store.write('records', { city: { clears: 4 } })
  store.write('manual', null)
  assert.equal(store.read('manual'), null)
  assert.equal(store.read('records').city.clears, 4)
})
test('a delayed save shadows stale data until browser storage recovers', () => {
  const items = new Map([
    ['so.v2.resume', '{"tick":1}'],
    ['so.v2.prefs', '{'],
  ])
  let blocked = true
  const resolve = () => ({
    getItem: (key) => items.get(key),
    setItem(key, value) {
      if (blocked) throw new Error('quota')
      items.set(key, value)
    },
  })
  const store = createStore(resolve)
  assert.equal(store.read('prefs'), null)
  assert.equal(store.read('resume').tick, 1)
  store.write('resume', { tick: 2 })
  assert.ok(store.temporary)
  assert.equal(store.read('resume').tick, 2)
  blocked = false
  store.write('resume', { tick: 3 })
  assert.ok(!store.temporary)
  assert.equal(createStore(resolve).read('resume').tick, 3)
})

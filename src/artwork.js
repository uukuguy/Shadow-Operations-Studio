import { missionName, number } from './campaign.js'

// Indices form the texture table used by the canvas renderer and pose sheets.
// No campaign textures are required to open the desk, archives or chessboard.
const paths = [
  'assets/harbor.webp',
  'assets/hotel.webp',
  'assets/station.webp',
  'assets/night.webp',
  'assets/car1.webp',
  'assets/car2.webp',
  'assets/car3.webp',
  'assets/car4.webp',
  'assets/cast0.webp',
  'assets/cast1.webp',
  'assets/cast2.webp',
  'assets/cast3.webp',
  'assets/cast4.webp',
  'assets/cast5.webp',
  'assets/cast6.webp',
  'assets/cast7.webp',
  'assets/roof.webp',
  'assets/horizons.webp',
  'assets/tide.webp',
  'assets/action0.webp',
  'assets/action1.webp',
  'assets/action2.webp',
  'assets/sedan.webp',
  'assets/atrium.webp',
  'assets/press0.webp',
  'assets/press1.webp',
  'assets/press2.webp',
  'assets/press3.webp',
  'assets/press4.webp',
  'assets/press5.webp',
  'assets/press6.webp',
  'assets/fixtures.webp',
  'assets/press7.webp',
  'assets/press8.webp',
  'assets/boulevard.webp',
  'assets/streetcar.webp',
  'assets/duet0.webp',
  'assets/duet1.webp',
  'assets/duet2.webp',
  'assets/duet3.webp',
  'assets/foundry.webp',
  'assets/arcade.webp',
  'assets/bridge0.webp',
  'assets/bridge1.webp',
  'assets/bridge2.webp',
  'assets/bridge3.webp',
  'assets/ferry.webp',
  'assets/launch.webp',
  'assets/writer0.webp',
  'assets/theatre.webp',
  'assets/orangery.webp',
  'assets/cove.webp',
  'assets/survey.webp',
  'assets/umbrella.webp',
  'assets/paste.webp',
  'assets/chamber.webp',
  'assets/desk.webp',
  'assets/scientist0.webp',
  'assets/booth0.webp',
  'assets/booth1.webp',
]
const cast = [8, 9, 10, 11, 12, 13, 14, 15, 19, 20, 21]
const sheets = {
  hearing: [55, 56, 57, 51, 41, 49, 36, 37, 42, 43, 44, 48, 8, 9, 10, 19, 20, 21, 28],
  beacon: [51, 52, 53, 54, 10, 21, 28, 42, 43, 48],
  letters: [50, 36, 37, 38, 39, 43, 48],
  rehearsal: [49, 43, 8, 10, 19, 21, 28, 58, 59],
  ferry: [46, 47, 42, 43, 48, 8, 19, 28],
  aperture: [41, 42, 43, 44, 45, 36, 37, 29],
  foundry: [40, ...cast, 28, 29],
  oriole: [34, 35, 36, 37, 38, 39, ...cast, 28, 29],
  classic: [0, 1],
  city: [0, 1, 2, 16, 22, ...cast],
  rail: [3, 4, 5, 6, 7, 17, ...cast],
  tide: [18, ...cast],
  summit: [23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, ...cast],
}

export function artwork(panel) {
  const images = []
  const title = panel.querySelector('h2')
  const bar = panel.querySelector('progress')
  const count = panel.querySelector('output')
  const retry = panel.querySelector('#retryScene')
  const back = panel.querySelector('#leaveScene')
  const message = panel.querySelector('p')
  let active
  function cancel() {
    const interrupted = active
    active = null
    if (interrupted) for (const image of interrupted) image.removeAttribute('src')
    panel.close()
  }
  panel.oncancel = (event) => {
    event.preventDefault()
    cancel()
  }
  back.onclick = cancel

  function prepare(mode, enter) {
    const required = sheets[mode]
    if (active || !required) return
    if (required.every((i) => images[i])) return enter()
    const attempt = (active = new Set())
    title.textContent = missionName({ mode }) + (mode === 'classic' ? ' · 首版回顾' : '')
    panel.querySelector('.eyebrow b').textContent = 'MISSION ' + number({ mode })
    bar.max = required.length
    function update() {
      bar.value = required.filter((i) => images[i]).length
      count.textContent = bar.value + ' / ' + bar.max
    }
    update()
    message.textContent = '正在准备场景和人物动作'
    retry.hidden = true
    retry.onclick = null
    if (!panel.open) panel.showModal()
    // Start on the heading. Holding Space or Enter while opening an
    // operation should never activate the first button (cancel).
    title.focus({ preventScroll: true })
    // A cancelled decode may reject after another mission was requested.
    // Its result must never resume that old mission or replace a new save.
    const loads = required
      .filter((i) => !images[i])
      .map(async (i) => {
        const image = new Image()
        attempt.add(image)
        image.src = paths[i]
        await image.decode()
        if (active !== attempt) return
        attempt.delete(image)
        images[i] = image
        update()
      })
    Promise.allSettled(loads).then((results) => {
      if (active !== attempt) return
      active = null
      if (results.some((r) => r.status === 'rejected')) {
        message.textContent = '部分画面未能载入。可以重试，已载入的画面会保留。'
        retry.hidden = false
        retry.onclick = () => prepare(mode, enter)
        return
      }
      panel.close()
      enter()
    })
  }
  return { images, prepare, ready: (mode) => sheets[mode]?.every((i) => images[i]) }
}

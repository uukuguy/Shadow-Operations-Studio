import { hearing } from './hearing.js'
import { beacon } from './beacon.js'
import { letters } from './letters.js'
import { rehearsal } from './rehearsal.js'
import { ferry } from './ferry.js'
import { aperture } from './aperture.js'
import { foundry } from './foundry.js'
import { oriole } from './oriole.js'
// A single index drives mission select, save migration, the archive, and
// the sequential campaign link. A fresh file can enter any operation.
export const episodes = [oriole, foundry, aperture, ferry, rehearsal, letters, beacon, hearing]
episodes.forEach((m, i) => {
  m.next = episodes[i + 1]
})
export const files = Object.fromEntries(episodes.map((m) => [m.key, m]))
export const episode = (s) => files[s.mode]
export const nextFile = (s) => episodes.find((m) => m.number === (s.hall ? 5 : episode(s).number + 1))

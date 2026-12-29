import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
const options = { bundle: true, write: false, minify: true, legalComments: 'none' }
const [js, css] = await Promise.all([
  build({ ...options, entryPoints: ['src/main.js'], format: 'iife', target: 'es2022' }),
  build({ ...options, entryPoints: ['style.css'], loader: { '.webp': 'dataurl' } }),
])
let code = js.outputFiles[0].text
for (const name of ['harbor.webp', 'hotel.webp', 'rain.mp3', 'under-neon.mp3']) {
  const src = 'assets/' + name
  if (!code.includes(src)) throw Error('Missing asset ' + src)
  const content = await readFile(src)
  code = code.replaceAll(
    src,
    'data:' +
      (name.endsWith('.mp3') ? 'audio/mpeg' : 'image/webp') +
      ';base64,' +
      content.toString('base64'),
  )
}
const page = (await readFile('index.html', 'utf8'))
  .replace(
    /<link rel="stylesheet" href="style\.css"\s*\/?\s*>/,
    () => '<style>' + css.outputFiles[0].text + '</style>',
  )
  .replace('<script type="module" src="src/main.js"></script>', () => '<script>' + code + '</script>')
if (!page.includes('<style>') || !page.includes('<script>')) {
  throw Error('Standalone build failed to inline styles or script')
}
await mkdir('dist', { recursive: true })
await writeFile('dist/index.html', page)
console.log('Standalone dist/index.html built')

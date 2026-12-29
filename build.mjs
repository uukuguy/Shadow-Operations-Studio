import { build } from 'esbuild'
import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises'

const options = { bundle: true, write: false, minify: true, legalComments: 'none' }
const [js, css] = await Promise.all([
  build({ ...options, entryPoints: ['src/main.js'], format: 'iife', target: 'es2022' }),
  build({ ...options, entryPoints: ['style.css'], external: ['*.webp'] }),
])

// A scene may be both a map texture and a thumbnail. Store each byte string
// exactly once so a single downloaded HTML works without any file:// fetches.
const assets = {}
let code = js.outputFiles[0].text
let styles = css.outputFiles[0].text
for (const name of (await readdir('assets')).sort()) {
  if (!/^[\w-]+\.(mp3|webp)$/.test(name)) continue
  const url = 'assets/' + name
  const id = name.split('.')[0]
  const mime = name.endsWith('.mp3') ? 'audio/mpeg' : 'image/webp'
  if (!code.includes(url) && !styles.includes(url)) throw Error('Unreferenced asset ' + url)
  assets[id] = 'data:' + mime + ';base64,' + (await readFile(url)).toString('base64')
  code = code.replaceAll(JSON.stringify(url), 'embedded[' + JSON.stringify(id) + ']')
  styles = styles.replaceAll('url(' + url + ')', 'var(--image-' + id + ')')
}
if (/assets\/[\w-]+\.(mp3|webp)/.test(code + styles)) throw Error('Asset has not been embedded')
const props = Object.keys(assets).filter((id) => styles.includes('var(--image-' + id + ')'))
const init = `(()=>{const embedded=${JSON.stringify(assets)}
 for(const k of ${JSON.stringify(props)}) document.documentElement.style.setProperty('--image-'+k,'url('+embedded[k]+')');
 ${code}
})();`
const page = (await readFile('index.html', 'utf8'))
  .replace(/<link rel="stylesheet" href="style\.css"\s*\/?\s*>/, () => '<style>' + styles + '</style>')
  .replace('<script type="module" src="src/main.js"></script>', () => '<script>' + init + '</script>')
if (!page.includes('<style>') || !page.includes('<script>')) throw Error('Standalone build failed')
await mkdir('dist', { recursive: true })
await writeFile('dist/index.html', page)
console.log(
  'Built dist/index.html with ' +
    Object.keys(assets).length +
    ' embedded assets · ' +
    (Buffer.byteLength(page) / 1048576).toFixed(1) +
    ' MiB',
)

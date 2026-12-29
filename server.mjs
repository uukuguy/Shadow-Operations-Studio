import http from 'node:http'
import { readFile } from 'node:fs/promises'
const mime = {
  html: 'text/html;charset=utf-8',
  css: 'text/css',
  js: 'text/javascript',
  webp: 'image/webp',
  mp3: 'audio/mpeg',
}
const port = Number(process.env.PORT || 3000)
http
  .createServer(async (req, res) => {
    try {
      let path = new URL(req.url, 'http://localhost').pathname
      if (path === '/') path = '/index.html'
      if (!/^\/(index\.html|style\.css|src\/[a-z]+\.js|assets\/[\w-]+\.(webp|mp3))$/.test(path))
        throw Error()
      const bytes = await readFile(new URL('.' + path, import.meta.url))
      res.writeHead(200, {
        'content-type': mime[path.split('.').pop()],
        'content-length': bytes.length,
        'cache-control': 'no-cache',
      })
      res.end(bytes)
    } catch {
      res.writeHead(404).end()
    }
  })
  .listen(port, '0.0.0.0', () => console.log('Shadow Operations - port ' + port))

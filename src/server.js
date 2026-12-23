import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
const { outputFiles } = await build({
  entryPoints: ['web/client.js'],
  bundle: true,
  write: false,
  platform: 'browser',
  legalComments: 'inline',
})
const files = {
  '/': ['text/html', readFileSync('web/index.html')],
  '/app.js': ['text/javascript', outputFiles[0].contents],
  '/style.css': ['text/css', readFileSync('web/style.css')],
}
const http = createServer((req, res) => {
  const hit = Object.hasOwn(files, req.url) && files[req.url]
  if (!hit || req.method !== 'GET') {
    res.writeHead(404)
    return res.end()
  }
  res.writeHead(200, {
    'content-type': hit[0] + ';charset=utf-8',
    'content-security-policy':
      "default-src 'none'; script-src 'self'; style-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  })
  res.end(hit[1])
})
http.listen(Number(process.env.PORT ?? 3413), '127.0.0.1', () =>
  console.log('ExcelGate http://127.0.0.1:' + http.address().port + '/'),
)

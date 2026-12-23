import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { launch } from './harness.js'
const app = await launch()
let browser
try {
  browser = await chromium.launch()
  const problems = []
  async function open(url, width = 1280) {
    const p = await browser.newPage({ viewport: { width, height: 900 } })
    p.on('pageerror', (e) => problems.push(e.message))
    p.setDefaultTimeout(6500)
    await p.goto(url)
    return p
  }
  async function inspect(p, screenshot = false) {
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    assert.deepEqual(problems, [])
    if (screenshot && process.env.CAPTURE === '1') await p.screenshot({ path: 'docs/preview.png' })
  }
  const p = await open(app.url)
  await p.waitForSelector('#stats b')
  await inspect(p, true)
  const requests = []
  p.on('request', (r) => requests.push(r.method()))
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#example')])
  await p.click('#problem')
  assert.ok(await p.isDisabled('#apply'))
  const [issues] = await Promise.all([p.waitForEvent('download'), p.click('#errors')])
  assert.equal(issues.suggestedFilename(), 'errors.xlsx')
  await p.setInputFiles('#file', await d.path())
  await p.click('#apply')
  assert.match(await p.textContent('#message'), /완료 · 4건/)
  assert.equal(await p.isDisabled('#apply'), true)
  assert.deepEqual(requests, [])
  const mobile = await open(app.url, 390)
  await mobile.waitForSelector('#stats b')
  await inspect(mobile)
  console.log('Browser workflow passed')
} finally {
  await browser?.close()
  await app.close()
}

import { mkdir, readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { relative, resolve, sep, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const project = resolve(fileURLToPath(new URL('..', import.meta.url)))
const url = process.env.CAPTURE_URL
const output = resolve(process.env.CAPTURE_DIR || '')
const runtime = join(process.env.HOME || '', '.local/share/omgithub-playwright')
const transient = (error) => Object.assign(error instanceof Error ? error : new Error(String(error)), { exitCode: 75 })
let browser
let exitCode = 1

try {
  if (!url || !process.env.CAPTURE_DIR) throw new Error('Set CAPTURE_URL and CAPTURE_DIR.')
  const parsedUrl = new URL(url)
  if (!['http:', 'https:'].includes(parsedUrl.protocol)) throw new Error('CAPTURE_URL must use HTTP or HTTPS.')
  const outputRelative = relative(project, output)
  if (outputRelative === '' || (!outputRelative.startsWith(`..${sep}`) && outputRelative !== '..')) {
    throw new Error(`CAPTURE_DIR must be outside the project tree: ${output}`)
  }
  await mkdir(output, { recursive: true })

  const require = createRequire(join(runtime, 'package.json'))
  const { chromium } = require('playwright')
  const configPath = join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json')
  const config = JSON.parse(await readFile(configPath, 'utf8'))
  if (process.platform === 'linux') {
    process.env.DISPLAY ||= (await readFile(join(runtime, 'display'), 'utf8')).trim()
  }

  try {
    browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 })
  } catch (error) {
    throw transient(error)
  }

  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    let page
    try {
      page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    } catch (error) {
      throw transient(error)
    }

    const pageErrors = []
    page.on('pageerror', (error) => pageErrors.push(error.message))
    page.setDefaultTimeout(15000)
    let response
    try {
      response = await page.goto(url, { waitUntil: 'load', timeout: 45000 })
    } catch (error) {
      throw transient(error)
    }

    if (!response) throw transient(new Error(`No document response while opening ${url}`))
    if (!response.ok()) {
      const status = response.status()
      const isTemporary = status === 408 || status === 429 || status >= 500
      throw Object.assign(new Error(`Preview returned HTTP ${status}: ${url}`), { exitCode: isTemporary ? 75 : 1 })
    }

    try {
      await page.locator('body').waitFor({ state: 'visible', timeout: 10000 })
      await page.locator('article .guide-content').waitFor({ state: 'visible', timeout: 10000 })
      await page.waitForFunction(() => document.fonts.status === 'loaded', undefined, { timeout: 10000 })
    } catch (error) {
      if (!browser.isConnected() || error.name === 'TargetClosedError') throw transient(error)
      throw new Error(`The page loaded but the guide did not render correctly: ${error.message}`)
    }

    const rendered = await page.evaluate(() => ({
      title: document.title,
      heading: document.querySelector('.hero h1')?.innerText?.trim() || '',
      guideHeading: document.querySelector('article h2')?.innerText?.trim() || '',
      textLength: document.querySelector('.guide-content')?.innerText?.trim().length || 0,
      viewport: { width: innerWidth, height: innerHeight },
    }))
    if (!rendered.title.includes('STEELMC') || !rendered.heading || !rendered.guideHeading || rendered.textLength < 100) {
      throw new Error(`Rendered page is missing expected STEELMC guide content: ${JSON.stringify(rendered)}`)
    }
    if (pageErrors.length) throw new Error(`Browser rendering error: ${pageErrors.join('; ')}`)

    try {
      await page.screenshot({ path: join(output, `final-${name}.png`), timeout: 30000 })
    } catch (error) {
      if (!browser.isConnected() || error.name === 'TimeoutError' || error.name === 'TargetClosedError') throw transient(error)
      throw error
    }
    console.log(`Captured ${name} ${width}x${height} from ${url}: ${join(output, `final-${name}.png`)}`)
    await page.close()
  }
  exitCode = 0
} catch (error) {
  console.error(error)
  exitCode = error.exitCode || 1
} finally {
  if (browser) {
    try {
      await browser.close()
    } catch (error) {
      console.error(`Browser cleanup failed: ${error.message}`)
      if (exitCode === 0) exitCode = 75
    }
  }
}

process.exitCode = exitCode

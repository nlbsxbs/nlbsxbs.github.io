// 阶段验收用：启动 preview 后运行本脚本，截取首页浅色 / 深色 1440×900 到 docs/screenshots/stage1/
// 用法：SCREEN_URL=http://localhost:4173/ node scripts/screenshot.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const url = process.env.SCREEN_URL || 'http://localhost:4173/'
const outDir = path.resolve(root, process.env.SCREEN_OUT || 'docs/screenshots/stage1')

const candidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean)
const executablePath = candidates.find((p) => fs.existsSync(p))
if (!executablePath) {
  console.error('[screenshot] 未找到 Chrome / Edge，可通过 CHROME_PATH 指定')
  process.exit(1)
}

fs.mkdirSync(outDir, { recursive: true })
const browser = await chromium.launch({ executablePath, headless: true })

async function shot(name, viewport, theme) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 })
  await context.addInitScript((t) => {
    try {
      localStorage.setItem('theme', t)
    } catch {
      /* ignore */
    }
  }, theme)
  const page = await context.newPage()
  await page.goto(url, { waitUntil: 'load', timeout: 30000 }).catch(() => {})
  await page.evaluate(
    () =>
      Promise.race([
        document.fonts ? document.fonts.ready : Promise.resolve(),
        new Promise((resolve) => setTimeout(resolve, 2000)),
      ]),
  )
  await page.waitForTimeout(400)
  const target = path.join(outDir, name)
  await page.screenshot({ path: target })
  console.log(`[screenshot] ${name}`)
  await context.close()
}

await shot('home-light-1440x900.png', { width: 1440, height: 900 }, 'light')
await shot('home-dark-1440x900.png', { width: 1440, height: 900 }, 'dark')
await browser.close()

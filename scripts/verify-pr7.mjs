import { mkdirSync } from 'node:fs'
import puppeteer from 'puppeteer-core'

const BASE = 'http://127.0.0.1:4173/dreamline-studio/'
const ART = '/opt/cursor/artifacts'
mkdirSync(ART, { recursive: true })

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function clickText(page, selector, text) {
  const clicked = await page.evaluate(
    (sel, wanted) => {
      const node = [...document.querySelectorAll(sel)].find((el) => (el.textContent ?? '').trim() === wanted)
      if (!node) return false
      node.click()
      return true
    },
    selector,
    text,
  )
  if (!clicked) throw new Error(`Missing ${selector} “${text}”`)
}

async function clickIncludes(page, selector, text) {
  const clicked = await page.evaluate(
    (sel, wanted) => {
      const node = [...document.querySelectorAll(sel)].find((el) => (el.textContent ?? '').includes(wanted))
      if (!node) return false
      node.click()
      return true
    },
    selector,
    text,
  )
  if (!clicked) throw new Error(`Missing ${selector} containing “${text}”`)
}

async function addElement(page, label) {
  await clickText(page, '.tabs button', 'Elements')
  await sleep(80)
  const pickerOpen = await page.$('.element-picker')
  if (!pickerOpen) {
    await clickIncludes(page, 'button', '+ Add element')
    await page.waitForSelector('.element-picker')
  }
  await clickIncludes(page, '.element-picker button', label)
  await sleep(140)
}

async function setRange(page, labelStart, value) {
  const ok = await page.evaluate(
    (start, next) => {
      const scope = document.querySelector('.element-card.is-on') ?? document
      const label = [...scope.querySelectorAll('label')].find((node) =>
        (node.textContent ?? '').startsWith(start),
      )
      const input = label?.parentElement?.querySelector('input[type="range"]')
      if (!input) return false
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set
      setter?.call(input, String(next))
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.dispatchEvent(new Event('change', { bubbles: true }))
      return true
    },
    labelStart,
    value,
  )
  if (!ok) throw new Error(`Range “${labelStart}” missing`)
  await sleep(80)
}

async function setStepper(page, label, value) {
  const ok = await page.evaluate(
    (wanted, next) => {
      const scope = document.querySelector('.element-card.is-on') ?? document
      const field = [...scope.querySelectorAll('.element-card-body .field, .field')].find((node) =>
        (node.querySelector('.label')?.textContent ?? '').startsWith(wanted),
      )
      const input = field?.querySelector('.stepper input')
      if (!input) return false
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set
      setter?.call(input, String(next))
      input.dispatchEvent(new Event('input', { bubbles: true }))
      input.dispatchEvent(new Event('change', { bubbles: true }))
      return true
    },
    label,
    value,
  )
  if (!ok) throw new Error(`Stepper “${label}” missing`)
  await sleep(80)
}

async function artboardShot(page, path) {
  const board = await page.$('.workspace .stage .artboard')
  if (!board) throw new Error('Artboard missing')
  await board.screenshot({ path })
}

async function hideAllBut(page, labels) {
  const count = await page.$$eval('.element-card', (cards) => cards.length)
  for (let i = 0; i < count; i += 1) {
    await page.evaluate(
      (index, wanted) => {
        const card = document.querySelectorAll('.element-card')[index]
        const head = card?.querySelector('.element-card-head')
        if (card && !card.querySelector('.element-card-body')) head?.click()
      },
      i,
      labels,
    )
    await sleep(40)
    await page.evaluate(
      (index, wanted) => {
        const card = document.querySelectorAll('.element-card')[index]
        const title = card?.querySelector('.element-card-head')?.textContent ?? ''
        const keep = wanted.some((label) => title.includes(label))
        const toggle = [...(card?.querySelectorAll('button') ?? [])].find((b) => {
          const text = (b.textContent ?? '').trim()
          return text === 'Hide' || text === 'Show'
        })
        const hidden = (toggle?.textContent ?? '').trim() === 'Show'
        if (keep && hidden) toggle?.click()
        if (!keep && !hidden) toggle?.click()
      },
      i,
      labels,
    )
    await sleep(40)
  }
}

async function showAll(page) {
  const count = await page.$$eval('.element-card', (cards) => cards.length)
  for (let i = 0; i < count; i += 1) {
    await page.evaluate((index) => {
      const card = document.querySelectorAll('.element-card')[index]
      const head = card?.querySelector('.element-card-head')
      if (card && !card.querySelector('.element-card-body')) head?.click()
    }, i)
    await sleep(30)
    await page.evaluate((index) => {
      const card = document.querySelectorAll('.element-card')[index]
      const toggle = [...(card?.querySelectorAll('button') ?? [])].find((b) => (b.textContent ?? '').trim() === 'Show')
      toggle?.click()
    }, i)
    await sleep(30)
  }
}

async function placeLast(page, x, y, scale = 100) {
  await setRange(page, 'X position', x)
  await setRange(page, 'Y position', y)
  await setRange(page, 'Scale', scale)
}

async function main() {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--window-size=1600,1000'],
  })
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (err) => errors.push(String(err)))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page.setViewport({ width: 1600, height: 1000, deviceScaleFactor: 1 })
  await page.goto(BASE, { waitUntil: 'networkidle0', timeout: 60000 })
  await page.waitForSelector('.thumb')

  const pickerLabels = await page.evaluate(async () => {
    ;[...document.querySelectorAll('.tabs button')].find((b) => b.textContent === 'Elements')?.click()
    await new Promise((r) => setTimeout(r, 80))
    ;[...document.querySelectorAll('button')].find((b) => (b.textContent ?? '').includes('+ Add element'))?.click()
    await new Promise((r) => setTimeout(r, 80))
    return [...document.querySelectorAll('.element-picker button')].map((b) => b.textContent ?? '')
  })
  if (pickerLabels.some((label) => /skyline|giant metric/i.test(label))) {
    throw new Error(`Retired elements still in picker: ${pickerLabels.join(', ')}`)
  }

  await addElement(page, 'Skewed aperture')
  await placeLast(page, 34, 42, 120)
  await clickIncludes(page, '.element-card-body button', 'Choose photo')
  await sleep(80)
  const photoButtons = await page.$$('.element-photo-grid button')
  if (photoButtons[2]) await photoButtons[2].click()
  await clickIncludes(page, '.element-card-body button', 'Duotone')
  await setRange(page, 'Border weight', 4)
  await addElement(page, 'Twin photo reveals')
  await placeLast(page, 72, 68, 110)
  await clickIncludes(page, '.element-card-body button', 'Two photos')
  const twinPickers = await page.$$('.element-card.is-on .element-photo-grid')
  if (twinPickers.length === 0) {
    await clickIncludes(page, '.element-card.is-on button', 'Choose photo')
  }
  await setRange(page, 'Photo rotation', 18)
  await setRange(page, 'Angle', 72)
  const striped = await page.$$('.element-card.is-on .part-edit .segmented button')
  for (const button of striped) {
    const text = await button.evaluate((el) => el.textContent)
    if (text === 'Striped') await button.click()
  }
  await sleep(120)
  await hideAllBut(page, ['Skewed aperture', 'Twin photo reveals'])
  await artboardShot(page, `${ART}/pr7_skewed_aperture_and_twin_reveals.png`)
  await showAll(page)

  await addElement(page, 'Isometric building')
  await placeLast(page, 62, 58, 130)
  await setRange(page, 'Building floors', 40)
  await setRange(page, 'Building bays', 12)
  await setRange(page, 'Parallelogram shift', 18)
  await clickIncludes(page, '.element-card.is-on .segmented button', 'Twin towers')
  await sleep(160)
  const twinLine = await page.evaluate(() => {
    const svg = document.querySelector('.workspace .stage .artboard .window-building')
    return Boolean(svg?.querySelector('line'))
  })
  if (twinLine) throw new Error('Twin towers still draws a centre line')
  await hideAllBut(page, ['Isometric building'])
  await artboardShot(page, `${ART}/pr7_isometric_building_40x40_and_twin.png`)
  await showAll(page)

  await addElement(page, 'Massing bars')
  await placeLast(page, 68, 62, 120)
  await setStepper(page, 'Bars', 6)
  await clickIncludes(page, '.element-card.is-on button', 'Individual height')
  await setRange(page, 'Bar width', 18)
  const barLabels = await page.$$('.element-card.is-on .fact-edit input[type="text"]')
  if (barLabels[0]) {
    await barLabels[0].click({ clickCount: 3 })
    await barLabels[0].type('Podium')
  }
  await addElement(page, 'Hairline frame')
  await placeLast(page, 28, 32, 110)
  await clickText(page, '.element-card.is-on button', 'Top')
  await clickText(page, '.element-card.is-on button', 'Right')
  await setRange(page, 'Frame thickness', 10)
  await setRange(page, 'Width', 80)
  await sleep(120)
  const underline = await page.evaluate(() => {
    const layers = [...document.querySelectorAll('.workspace .stage .artboard .element-layer')]
    return layers.some((layer) => {
      const bars = layer.querySelectorAll('[data-part*="bar-"]')
      if (bars.length < 2) return false
      return [...layer.querySelectorAll('div')].some((node) => {
        const style = node.getAttribute('style') ?? ''
        return style.includes('height: 1px') || style.includes('height:1px')
      })
    })
  })
  if (underline) throw new Error('Massing bars still show the underline')
  await hideAllBut(page, ['Massing bars', 'Hairline frame'])
  await artboardShot(page, `${ART}/pr7_massing_bars_and_hairline_frame.png`)
  await showAll(page)

  await addElement(page, 'Editorial key-fact stack')
  await placeLast(page, 28, 28, 100)
  await clickIncludes(page, '.element-card.is-on button', '+ Add fact')
  const factInputs = await page.$$('.element-card.is-on .fact-edit input')
  if (factInputs[0]) {
    await factInputs[0].click({ clickCount: 3 })
    await factInputs[0].type('88')
  }
  await addElement(page, 'Delivery sequence')
  await placeLast(page, 62, 28, 110)
  await setStepper(page, 'Stages', 5)
  await clickIncludes(page, '.element-card.is-on button', 'Match labels to accent')
  const stageInputs = await page.$$('.element-card.is-on .fact-edit input')
  if (stageInputs[1]) {
    await stageInputs[1].click({ clickCount: 3 })
    await stageInputs[1].type('Approval')
  }
  await addElement(page, 'Pull-quote anchor')
  await placeLast(page, 30, 58, 110)
  await clickIncludes(page, '.preset-list button', 'Land into addresses')
  await setRange(page, 'Accent bar thickness', 10)
  await clickText(page, '.element-card.is-on button', 'Top')
  await addElement(page, '100% ratio split bar')
  await placeLast(page, 68, 52, 100)
  await setStepper(page, 'Segments', 4)
  await clickIncludes(page, '.element-card.is-on button', 'Match labels to accent')
  await addElement(page, 'Year / milestone axis')
  await placeLast(page, 68, 72, 100)
  await setStepper(page, 'Start FY', 21)
  await setStepper(page, 'End FY', 28)
  await clickIncludes(page, '.element-card.is-on button', 'FY24')
  await addElement(page, 'Monograph registration grid')
  await placeLast(page, 28, 82, 90)
  await clickIncludes(page, '.element-card.is-on button', 'Left')
  await setRange(page, 'Accent length', 60)
  await addElement(page, 'Podium and tower massing')
  await placeLast(page, 50, 78, 100)
  await setStepper(page, 'Towers', 4)
  await setRange(page, 'Podium width', 90)
  await addElement(page, 'Subdivision parcels')
  await setStepper(page, 'Parcel count', 8)
  await addElement(page, 'Site-grid overlay')
  await setStepper(page, 'Columns', 7)
  await addElement(page, 'Datum ruler')
  await clickIncludes(page, '.element-card.is-on button', 'Match numbers to accent colour')
  await sleep(160)

  const podiumOverlap = await page.evaluate(() => {
    const podium = document.querySelector('.workspace .stage .artboard [data-part$="::podium"]')
    const tower = document.querySelector('.workspace .stage .artboard [data-part$="::tower-0"]')
    if (!podium || !tower) return 'missing podium/tower'
    const a = podium.getBoundingClientRect()
    const b = tower.getBoundingClientRect()
    const overlap = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
    return overlap > 1.5 ? `overlap ${overlap}` : ''
  })
  if (podiumOverlap) throw new Error(`Podium and tower collide: ${podiumOverlap}`)

  await hideAllBut(page, [
    'Editorial key-fact stack',
    'Delivery sequence',
    'Pull-quote anchor',
    '100% ratio split bar',
    'Year / milestone axis',
    'Monograph registration grid',
    'Podium and tower massing',
  ])
  await artboardShot(page, `${ART}/pr7_charts_and_editorial_elements.png`)
  await showAll(page)

  const exportOk = await page.evaluate(async () => {
    const board = document.querySelector('.workspace .stage .artboard')
    return Boolean(board && board.querySelector('[data-element-id]'))
  })
  if (!exportOk) throw new Error('Elements missing from artboard')

  await clickText(page, '.tabs button', 'Export')
  await sleep(80)

  if (errors.length) throw new Error(`Console errors: ${errors.join(' | ')}`)
  await browser.close()
  console.log('pr7 verification passed')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})

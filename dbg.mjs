import { chromium } from 'playwright'
const b = await chromium.launch()
const p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage()
const logs = []
p.on('pageerror', (e) => logs.push('PAGEERROR ' + e.message))
p.on('response', (r) => { if (r.status() >= 400) logs.push(`${r.status()} ${r.url()}`) })
await p.goto('https://margin-a6s.pages.dev/', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(3000)
console.log('errors:', logs.join(' | ') || 'none')
console.log('body:', (await p.locator('body').innerText()).slice(0, 200).replace(/\n/g, ' | '))
console.log('inputs:', await p.locator('input').count(), 'buttons:', await p.getByRole('button').count())
await b.close()

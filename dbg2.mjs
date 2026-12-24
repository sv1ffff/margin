import { chromium } from 'playwright'
const b = await chromium.launch()
const p = await (await b.newContext()).newPage()
await p.goto('https://margin-a6s.pages.dev/', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(1500)
const out = await p.evaluate(async () => {
  const r = await fetch('/api/notes', { method: 'POST', headers: { 'content-type': 'application/json', 'x-owner': 'dbgowner1234567' }, body: JSON.stringify({ title: 'x', body: 'y' }) })
  const text = await r.text()
  return { status: r.status, text: text.slice(0, 200) }
})
console.log(JSON.stringify(out))
await p.getByRole('button', { name: 'New note' }).click()
await p.waitForTimeout(2500)
console.log('inputs after click:', await p.locator('input').count())
await b.close()

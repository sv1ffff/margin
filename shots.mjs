import { chromium } from 'playwright'
const b = await chromium.launch()
const variants = [
  { name: 'desktop-en', w: 1440, h: 900, scale: 2, lang: 'en', theme: 'dark' },
  { name: 'desktop-ar', w: 1440, h: 900, scale: 2, lang: 'ar', theme: 'light' },
  { name: 'mobile-en', w: 390, h: 844, scale: 3, lang: 'en', theme: 'dark' },
  { name: 'mobile-ar', w: 390, h: 844, scale: 3, lang: 'ar', theme: 'light' }
]
for (const v of variants) {
  const ctx = await b.newContext({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: v.scale, isMobile: v.w < 500, hasTouch: v.w < 500 })
  const p = await ctx.newPage()
  const bad = []
  p.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`) })
  await p.goto('https://margin-a6s.pages.dev/', { waitUntil: 'networkidle' })
  await p.evaluate(() => document.fonts.ready)
  await p.waitForFunction(() => getComputedStyle(document.body).backgroundColor !== 'rgba(0, 0, 0, 0)', { timeout: 10000 })
  if (v.theme === 'light') await p.getByRole('button', { name: 'Theme' }).click({ timeout: 1500 }).catch(() => {})
  if (v.lang === 'ar') await p.getByRole('button', { name: 'التبديل للعربية' }).click({ timeout: 1500 }).catch(() => {})
  await p.waitForTimeout(1200)
  await p.getByRole('button', { name: /New note|نوتة جديدة/ }).click({ timeout: 8000 })
  await p.waitForTimeout(1200)
  await p.locator('input').first().fill(v.lang === 'ar' ? 'مكالمة مع عميل' : 'Call with the client')
  await p.locator('textarea').fill(v.lang === 'ar'
    ? 'اتفقنا على المرحلة الأولى.\n\nالمطلوب: صفحة رئيسية، صفحة منتج، وسلة.\nالميزانية: 12 ألف.\n\nبكرة أبعت الـmockup.'
    : 'Agreed on the first phase.\n\nScope: home page, product page, and a cart.\nBudget: 12k.\n\nI will send the mockup tomorrow.')
  await p.waitForTimeout(1600)
  await p.screenshot({ path: `/downloads/margin-${v.name}.png`, fullPage: v.w < 500 })
  console.log(v.name, 'failed:', bad.length ? bad.join(',') : 'none')
  await ctx.close()
}
await b.close()

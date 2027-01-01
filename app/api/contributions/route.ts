/* The past year of GitHub contributions, as anyone sees them on the profile page. The home page carries a saved copy and asks here for a newer one. */
const PAGE = 'https://github.com/users/DanielWLiu07/contributions'
const SIX_HOURS = 6 * 60 * 60

export async function GET() {
  try {
    const page = await fetch(PAGE, { next: { revalidate: SIX_HOURS }, signal: AbortSignal.timeout(8000) })
    if (!page.ok) throw new Error(`GitHub answered ${page.status}`)
    const html = await page.text()

    const counts = new Map<string, number>()
    for (const [, id, text] of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)</g)) counts.set(id, parseInt(text.replace(/,/g, ''), 10) || 0)

    const days = [...html.matchAll(/<td[^>]*ContributionCalendar-day[^>]*>/g)]
      .map(([cell]) => ({ date: cell.match(/data-date="([^"]+)"/)?.[1] ?? '', level: cell.match(/data-level="(\d)"/)?.[1] ?? '0', count: counts.get(cell.match(/\bid="([^"]+)"/)?.[1] ?? '') ?? 0 }))
      .filter((day) => day.date)
      .sort((a, b) => a.date.localeCompare(b.date))
    if (days.length < 360 || counts.size < 360) throw new Error('GitHub changed its page')

    const total = days.reduce((sum, day) => sum + day.count, 0)
    return Response.json(
      { start: days[0].date, total, levels: days.map((day) => day.level).join(''), counts: days.map((day) => day.count).join(' ') },
      { headers: { 'Cache-Control': `public, max-age=3600, s-maxage=${SIX_HOURS}, stale-while-revalidate=86400` } },
    )
  } catch (error) {
    console.error('contributions:', error)
    return Response.json({ error: 'unavailable' }, { status: 502, headers: { 'Cache-Control': 'no-store' } })
  }
}

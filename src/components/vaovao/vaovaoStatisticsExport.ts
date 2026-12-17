import type { Translator } from '../../i18n/types'
import type { VaovaoStatistics, VaovaoStatisticsCounts, VaovaoStatisticsFilters } from '../../types/vaovao'

export function statisticsDate(value: string) {
  return value.split('-').reverse().join('/')
}

export function statisticsPeriod(filters: VaovaoStatisticsFilters, t: Translator) {
  if (!filters.du && !filters.au) return t('vaovao.stats.allDates')
  return [filters.du && statisticsDate(filters.du), filters.au && statisticsDate(filters.au)].map(value => value || '—').join(' – ')
}

export function statisticsValue(value: number | null, t: Translator) {
  return value === null ? t('vaovao.stats.unavailableShort') : String(value)
}

interface ReportRow {
  label: string
  date?: string
  category?: string
  status?: string
  counts: VaovaoStatisticsCounts
}

function sections(data: VaovaoStatistics, t: Translator) {
  return [
    { title: t('vaovao.stats.total'), rows: [{ label: t('vaovao.stats.total'), counts: data.totaux }] },
    { title: t('vaovao.stats.categories'), rows: data.categories.map(item => ({ label: item.libelle, counts: item })) },
    { title: t('vaovao.stats.periods'), rows: data.periodes.map(item => ({ label: item.mois, counts: item })) },
    { title: t('vaovao.stats.results'), rows: data.articles.map(item => ({
      label: item.titre, date: statisticsDate(item.date_publication), category: item.categorie_libelle,
      status: t(`vaovao.statuses.${item.statut}`), counts: { ...item, articles: 1 },
    })) },
  ] satisfies { title: string; rows: ReportRow[] }[]
}

export function statisticsReport(data: VaovaoStatistics, filters: VaovaoStatisticsFilters, category: string, t: Translator) {
  const metadata = [
    [t('vaovao.stats.dates'), statisticsPeriod(filters, t)],
    [t('vaovao.stats.category'), category],
  ]
  const headers = [t('vaovao.stats.section'), t('vaovao.fields.titre'), t('vaovao.stats.date'), t('vaovao.stats.category'),
    t('vaovao.stats.status'), t('vaovao.stats.articles'), t('vaovao.stats.views'), t('vaovao.stats.comments')]
  const rows = sections(data, t).flatMap(({ title, rows }: { title: string; rows: ReportRow[] }) => rows.map(row => [
    title, row.label, row.date ?? '', row.category ?? '', row.status ?? '',
    ...[row.counts.articles, row.counts.consultations, row.counts.commentaires].map(value => statisticsValue(value, t)),
  ]))
  return { title: t('vaovao.stats.title'), note: t('vaovao.stats.hint'), metadata, headers, rows }
}

type Report = ReturnType<typeof statisticsReport>

function csvCell(value: string) {
  // Quoting alone does not prevent spreadsheet formula execution.
  const safe = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(value) ? "'" + value : value
  return '"' + safe.replaceAll('"', '""') + '"'
}

export function statisticsCsv(report: Report) {
  const filters = report.metadata.map(([label, value]) => [label, value, '', '', '', '', '', ''])
  return '\uFEFF' + [report.headers, ...filters, ...report.rows].map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

function html(value: string) {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}

export function statisticsPrintDocument(report: Report, language: 'fr' | 'mg') {
  return `<!doctype html><html lang="${language}"><meta charset="utf-8"><title>${html(report.title)}</title>
  <style>
    @page { size: A4 landscape; margin: 13mm; }
    body { font: 10pt system-ui, sans-serif; color: #152c24; }
    h1 { margin: 0 0 12px; } p { margin: 6px 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 14px; }
    th, td { border: 1px solid #a3aca7; padding: 6px; text-align: left; overflow-wrap: anywhere; }
    thead { display: table-header-group; } tr { break-inside: avoid; }
  </style><body><h1>${html(report.title)}</h1>
  ${report.metadata.map(([label, value]) => `<p><strong>${html(label)}</strong> · ${html(value)}</p>`).join('')}
  <p>${html(report.note)}</p>
  <table><thead><tr>${report.headers.map(cell => `<th scope="col">${html(cell)}</th>`).join('')}</tr></thead>
  <tbody>${report.rows.map(row => `<tr>${row.map(cell => `<td>${html(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`
}

const winAnsi = '€\0‚ƒ„…†‡ˆ‰Š‹Œ\0Ž\0\0‘’“”•–—˜™š›œ\0žŸ'
const hex = (code: number, length = 2) => code.toString(16).padStart(length, '0')

function pdfLine(text: string) {
  const visible = Array.from(text, char => {
    const code = char.charCodeAt(0)
    if ((code >= 32 && code <= 126) || (code >= 160 && code <= 255)) return hex(code)
    const extended = winAnsi.indexOf(char)
    return hex(extended >= 0 && char !== '\0' ? 128 + extended : 63)
  }).join('')
  const actual = text.split('').map(char => hex(char.charCodeAt(0), 4)).join('')
  return `/Span << /ActualText <FEFF${actual}> >> BDC <${visible}> Tj EMC`
}

function wrapLine(value: string) {
  const characters = Array.from(value.replace(/\s+/gu, ' '))
  const lines: string[] = []
  for (let start = 0; start < characters.length; start += 92) lines.push(characters.slice(start, start + 92).join(''))
  return lines.length ? lines : ['']
}

export function statisticsPdf(report: Report) {
  const lines = [
    ...report.metadata.map(([label, value]) => label + ' · ' + value), report.note, '',
    report.headers.join(' | '), ...report.rows.map(row => row.join(' | ')),
  ].flatMap(wrapLine)
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>']
  const pageIds: number[] = []
  for (let start = 0; start < lines.length; start += 54) {
    const page = objects.length + 1
    pageIds.push(page)
    const text = [report.title + ' · ' + pageIds.length, '', ...lines.slice(start, start + 54)]
      .map(pdfLine).join('\nT*\n')
    const stream = 'BT /F1 9 Tf 12 TL 42 790 Td\n' + text + '\nET\n'
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${page + 1} 0 R >>`)
    objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}endstream`)
  }
  objects[1] = `<< /Type /Pages /Count ${pageIds.length} /Kids [${pageIds.map(id => id + ' 0 R').join(' ')}] >>`
  // Object content is ASCII, so string offsets are byte offsets.
  let output = '%PDF-1.4\n'
  const offsets = objects.map((object, index) => {
    const offset = output.length
    output += `${index + 1} 0 obj\n${object}\nendobj\n`
    return offset
  })
  const xref = output.length
  output += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  output += offsets.map(offset => String(offset).padStart(10, '0') + ' 00000 n \n').join('')
  output += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return new TextEncoder().encode(output)
}

export function downloadStatistics(blob: Blob, extension: 'csv' | 'pdf') {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'vaovao-statistiques.' + extension
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function printStatistics(report: Report, language: 'fr' | 'mg') {
  document.getElementById('vaovao-statistics-print')?.remove()
  const frame = document.createElement('iframe')
  frame.id = 'vaovao-statistics-print'
  frame.title = report.title
  frame.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none'
  frame.tabIndex = -1
  return new Promise<void>((resolve, reject) => {
    frame.addEventListener('load', () => {
      try {
        const target = frame.contentWindow
        if (!target) throw new Error('VAOVAO_PRINT_UNAVAILABLE')
        target.addEventListener('afterprint', () => frame.remove(), { once: true })
        target.focus()
        target.print()
        resolve()
      } catch (error) {
        frame.remove()
        reject(error)
      }
    }, { once: true })
    frame.srcdoc = statisticsPrintDocument(report, language)
    document.body.append(frame)
  })
}

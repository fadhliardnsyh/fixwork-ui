export type AssessmentExportRow = {
  section: string
  label: string
  value: string | number
  notes?: string
}

export type AssessmentPdfBlock = {
  section: '360 Review' | 'Self-assessment' | 'KPI'
  group: string
  context?: string
  title: string
  rows: AssessmentExportRow[]
}

export type AssessmentPdfSummary = {
  assessmentName: string
  purpose: string
  employeeName: string
  employeeId: string
  position: string
  period: string
  scope: string
  cycleStatus: string
  resultStatus: string
  releaseStatus: string
  finalScore: number
  grade?: string
  gradeColor?: string
  completedTasks: number
  totalTasks: number
  components: Array<{ label: string; score: number; weight: number; contribution: number }>
}

export type AssessmentExportDocument = {
  title: string
  subtitle: string
  rows: AssessmentExportRow[]
  pdfSummary?: AssessmentPdfSummary
  pdfBlocks?: AssessmentPdfBlock[]
}

const xmlEscape = (value: string) => value
  .replace(/[^\u0009\u000a\u000d\u0020-\ufffd]/g, '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&apos;')

const textCell = (reference: string, value: string, style?: number) => `<c r="${reference}" t="inlineStr"${style ? ` s="${style}"` : ''}><is><t xml:space="preserve">${xmlEscape(value)}</t></is></c>`
const numericCell = (reference: string, value: number, style?: number) => `<c r="${reference}"${style ? ` s="${style}"` : ''}><v>${Number.isFinite(value) ? value : 0}</v></c>`

const crc32 = (bytes: Uint8Array) => {
  let crc = 0xffffffff
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
  }
  return (crc ^ 0xffffffff) >>> 0
}

const u16 = (view: DataView, offset: number, value: number) => view.setUint16(offset, value, true)
const u32 = (view: DataView, offset: number, value: number) => view.setUint32(offset, value >>> 0, true)

/** Builds the small OOXML workbook directly so the prototype does not need an export dependency. */
const zipFiles = (files: Array<{ name: string; content: string }>) => {
  const encoder = new TextEncoder()
  const localParts: Uint8Array[] = []
  const centralParts: Uint8Array[] = []
  let localOffset = 0
  for (const file of files) {
    const name = encoder.encode(file.name)
    const contents = encoder.encode(file.content)
    const checksum = crc32(contents)
    const local = new Uint8Array(30 + name.length + contents.length)
    const localView = new DataView(local.buffer)
    u32(localView, 0, 0x04034b50)
    u16(localView, 4, 20)
    u16(localView, 6, 0x0800)
    u16(localView, 8, 0)
    u16(localView, 10, 0)
    u16(localView, 12, 0x21)
    u32(localView, 14, checksum)
    u32(localView, 18, contents.length)
    u32(localView, 22, contents.length)
    u16(localView, 26, name.length)
    u16(localView, 28, 0)
    local.set(name, 30)
    local.set(contents, 30 + name.length)
    localParts.push(local)

    const central = new Uint8Array(46 + name.length)
    const centralView = new DataView(central.buffer)
    u32(centralView, 0, 0x02014b50)
    u16(centralView, 4, 20)
    u16(centralView, 6, 20)
    u16(centralView, 8, 0x0800)
    u16(centralView, 10, 0)
    u16(centralView, 12, 0)
    u16(centralView, 14, 0x21)
    u32(centralView, 16, checksum)
    u32(centralView, 20, contents.length)
    u32(centralView, 24, contents.length)
    u16(centralView, 28, name.length)
    u16(centralView, 30, 0)
    u16(centralView, 32, 0)
    u16(centralView, 34, 0)
    u16(centralView, 36, 0)
    u32(centralView, 38, 0)
    u32(centralView, 42, localOffset)
    central.set(name, 46)
    centralParts.push(central)
    localOffset += local.length
  }
  const centralSize = centralParts.reduce((size, part) => size + part.length, 0)
  const end = new Uint8Array(22)
  const endView = new DataView(end.buffer)
  u32(endView, 0, 0x06054b50)
  u16(endView, 4, 0)
  u16(endView, 6, 0)
  u16(endView, 8, files.length)
  u16(endView, 10, files.length)
  u32(endView, 12, centralSize)
  u32(endView, 16, localOffset)
  u16(endView, 20, 0)
  const parts = [...localParts, ...centralParts, end]
  const combined = new Uint8Array(parts.reduce((size, part) => size + part.length, 0))
  let offset = 0
  for (const part of parts) { combined.set(part, offset); offset += part.length }
  return new Blob([combined.buffer as ArrayBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

const makeWorkbook = (document: AssessmentExportDocument) => {
  const componentSheets = [
    { key: '360 Review', label: '360 Review', aliases: ['360 review', '360'], widths: [23, 27, 25, 42, 54, 58] },
    { key: 'Self-assessment', label: 'Self Assessment', aliases: ['self-assessment', 'self assessment'], widths: [24, 26, 24, 42, 54, 58] },
    { key: 'KPI', label: 'KPI', aliases: ['kpi'], widths: [28, 27, 28, 30, 42, 48] },
  ] as const
  const normalized = (value: string) => value.trim().toLocaleLowerCase('id-ID')
  const blocks = document.pdfBlocks ?? []
  const presentSheets = componentSheets.filter((component) => {
    const hasSummary = document.pdfSummary?.components.some((item) => component.aliases.some((alias) => alias === normalized(item.label)))
    return hasSummary || blocks.some((block) => block.section === component.key)
  })
  const columns = ['A', 'B', 'C', 'D', 'E', 'F']
  const worksheets = presentSheets.map((component) => {
    const componentBlocks = blocks.filter((block) => block.section === component.key)
    const scoreContext = document.pdfSummary?.components.find((item) => component.aliases.some((alias) => alias === normalized(item.label)))
    const tableRows = componentBlocks.flatMap((block) => {
      const contextParts = block.group.split(' · ')
      const isKpi = component.key === 'KPI'
      return block.rows.map((item) => ({
        values: isKpi
          ? [block.group, block.context ?? '', block.title, item.label, item.value, item.notes ?? '']
          : [contextParts[0] ?? block.group, contextParts.slice(1).join(' · '), block.context ?? '', item.label, item.value, item.notes ?? ''],
      }))
    })
    const headers = component.key === 'KPI'
      ? ['Template / kelompok', 'Bagian', 'Indikator', 'Detail', 'Nilai', 'Catatan / verifikasi']
      : ['Kelompok penilai', 'Penilai', 'Bagian', 'Pertanyaan / detail', 'Jawaban / nilai', 'Umpan balik / catatan']
    const headerRow = 9
    const dataStartRow = headerRow + 1
    const rowXml: string[] = []
    const writeRow = (rowNumber: number, cells: string[], height: number, customHeight = true) => rowXml.push(`<row r="${rowNumber}" ht="${height}"${customHeight ? ' customHeight="1"' : ''}>${cells.join('')}</row>`)
    const labelCell = (row: number, column: string, label: string) => textCell(`${column}${row}`, label, 2)
    const valueCell = (row: number, column: string, value: string | number, style = 0) => typeof value === 'number' ? numericCell(`${column}${row}`, value, style) : textCell(`${column}${row}`, value, style)

    writeRow(1, [textCell('A1', document.title, 1)], 26)
    writeRow(2, [labelCell(2, 'A', 'Karyawan'), valueCell(2, 'B', document.pdfSummary?.employeeName ?? document.subtitle), labelCell(2, 'C', 'ID karyawan'), valueCell(2, 'D', document.pdfSummary?.employeeId ?? ''), labelCell(2, 'E', 'Periode'), valueCell(2, 'F', document.pdfSummary?.period ?? '')], 24)
    writeRow(3, [labelCell(3, 'A', 'Penilaian'), valueCell(3, 'B', document.pdfSummary?.assessmentName ?? document.title, 9), labelCell(3, 'C', 'Tujuan'), valueCell(3, 'D', document.pdfSummary?.purpose ?? '', 9), labelCell(3, 'E', 'Status'), valueCell(3, 'F', document.pdfSummary ? `${document.pdfSummary.resultStatus} · ${document.pdfSummary.releaseStatus}` : '', 9)], 36)
    writeRow(4, [labelCell(4, 'A', 'Skor akhir'), valueCell(4, 'B', document.pdfSummary?.finalScore ?? '', typeof document.pdfSummary?.finalScore === 'number' ? 7 : 0), labelCell(4, 'C', 'Kategori'), valueCell(4, 'D', document.pdfSummary?.grade ?? ''), labelCell(4, 'E', 'Komponen'), valueCell(4, 'F', component.label)], 24)
    writeRow(5, [labelCell(5, 'A', 'Skor komponen'), valueCell(5, 'B', scoreContext?.score ?? '', typeof scoreContext?.score === 'number' ? 7 : 0), labelCell(5, 'C', 'Bobot siklus'), valueCell(5, 'D', scoreContext?.weight ?? '', typeof scoreContext?.weight === 'number' ? 8 : 0), labelCell(5, 'E', 'Kontribusi'), valueCell(5, 'F', scoreContext?.contribution ?? '', typeof scoreContext?.contribution === 'number' ? 7 : 0)], 24)
    writeRow(7, columns.map((column, index) => index === 0 ? textCell(`${column}7`, `${component.label} · Detail`, 3) : textCell(`${column}7`, '', 3)), 22)
    writeRow(headerRow, headers.map((header, index) => textCell(`${columns[index]}${headerRow}`, header, 4)), 30)

    const widthOf = (column: number) => component.widths[column]
    const estimatedRowHeight = (values: Array<string | number>) => {
      const lineCounts = values.map((value, index) => {
        const text = String(value ?? '')
        const width = widthOf(index)
        return text.split(/\r?\n/).reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / Math.max(12, width * 1.25))), 0)
      })
      return Math.min(390, Math.max(30, Math.max(...lineCounts) * 15 + 10))
    }
    tableRows.forEach(({ values }, index) => {
      const rowNumber = dataStartRow + index
      const style = index % 2 === 0 ? 5 : 6
      const cells = values.map((value, columnIndex) => valueCell(rowNumber, columns[columnIndex], value, style))
      writeRow(rowNumber, cells, estimatedRowHeight(values))
    })
    const lastRow = Math.max(headerRow, dataStartRow + tableRows.length - 1)
    const colsXml = component.widths.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join('')
    const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="${headerRow}" topLeftCell="A${headerRow + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${headerRow + 1}" sqref="A${headerRow + 1}"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>${colsXml}</cols><sheetData>${rowXml.join('')}</sheetData><autoFilter ref="A${headerRow}:F${lastRow}"/><pageMargins left="0.35" right="0.35" top="0.5" bottom="0.5" header="0.2" footer="0.2"/></worksheet>`
    return { component, sheet }
  })

  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="0.00"/><numFmt numFmtId="165" formatCode="0.0&quot;%&quot;"/></numFmts><fonts count="4"><font><sz val="10"/><name val="Aptos"/><color rgb="FF3E4E63"/></font><font><b/><sz val="15"/><color rgb="FF26364B"/><name val="Aptos Display"/></font><font><b/><sz val="9"/><color rgb="FF5D6F87"/><name val="Aptos"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Aptos"/></font></fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEAF1FF"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF3974F3"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF7F9FC"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><bottom style="thin"><color rgb="FFDCE5F1"/></bottom></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="10"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/><xf numFmtId="0" fontId="3" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf><xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`
  const contentTypeOverrides = worksheets.map((_, index) => `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')
  const workbookSheets = worksheets.map(({ component }, index) => `<sheet name="${xmlEscape(component.label)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join('')
  const workbookRelationships = [...worksheets.map((_, index) => `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`), `<Relationship Id="rId${worksheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`].join('')
  return zipFiles([
    { name: '[Content_Types].xml', content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${contentTypeOverrides}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>` },
    { name: '_rels/.rels', content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/workbook.xml', content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${workbookSheets}</sheets></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${workbookRelationships}</Relationships>` },
    { name: 'xl/styles.xml', content: styles },
    ...worksheets.map(({ sheet }, index) => ({ name: `xl/worksheets/sheet${index + 1}.xml`, content: sheet })),
  ])
}

const csvCell = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`
const makeCsv = (document: AssessmentExportDocument) => {
  const lines = [
    [document.title, '', '', ''],
    [document.subtitle, '', '', ''],
    ['', '', '', ''],
    ['Bagian', 'Detail', 'Nilai', 'Catatan'],
    ...document.rows.map((item) => [item.section, item.label, item.value, item.notes ?? '']),
  ]
  return new Blob([`\uFEFF${lines.map((line) => line.map(csvCell).join(',')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' })
}

const winAnsiSpecial: Record<string, number> = Object.fromEntries([
  [0x20ac, 0x80], [0x201a, 0x82], [0x192, 0x83], [0x201e, 0x84], [0x2026, 0x85], [0x2020, 0x86], [0x2021, 0x87],
  [0x2c6, 0x88], [0x2030, 0x89], [0x160, 0x8a], [0x2039, 0x8b], [0x152, 0x8c], [0x17d, 0x8e], [0x2018, 0x91],
  [0x2019, 0x92], [0x201c, 0x93], [0x201d, 0x94], [0x2022, 0x95], [0x2013, 0x96], [0x2014, 0x97], [0x2dc, 0x98],
  [0x2122, 0x99], [0x161, 0x9a], [0x203a, 0x9b], [0x153, 0x9c], [0x17e, 0x9e], [0x178, 0x9f], [0x00d7, 0xd7],
].map(([unicode, byte]) => [String.fromCodePoint(unicode), byte]));
const pdfText = (value: string | number) => String(value)
  .replace(/→/g, ' > ')
  .replace(/←/g, ' < ')
  .replace(/≤/g, '<=')
  .replace(/≥/g, '>=')
  .replace(/✓/g, 'Ya')
const pdfBytes = (value: string | number) => Array.from(pdfText(value)).flatMap((character) => {
  const code = winAnsiSpecial[character] ?? character.codePointAt(0) ?? 0x3f
  if (code >= 0x20 && code <= 0xff && !(code >= 0x7f && code <= 0x9f && winAnsiSpecial[character] === undefined)) return [code]
  if (character === '\n' || character === '\r' || character === '\t') return [0x20]
  return [0x3f]
})
const pdfHex = (value: string | number) => pdfBytes(value).map((byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase()
const pdfColor = (hex: string, fallback = '#3974f3') => {
  const value = /^#[\da-f]{6}$/i.test(hex) ? hex : fallback
  const channels = [1, 3, 5].map((index) => Number.parseInt(value.slice(index, index + 2), 16) / 255)
  return channels.map((channel) => channel.toFixed(3)).join(' ')
}
const textWidth = (value: string, size: number, bold = false) => Array.from(pdfText(value)).reduce((width, char) => width + (/[il.,'!:;|]/.test(char) ? 0.25 : /[MW@%]/.test(char) ? 0.82 : 0.52) * size * (bold ? 1.03 : 1), 0)
const wrapPdfText = (value: string, maxWidth: number, size: number, bold = false) => {
  const paragraphs = String(value).split(/\r?\n/)
  const output: string[] = []
  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/).filter(Boolean)
    let line = ''
    for (const word of words) {
      if (!line && textWidth(word, size, bold) > maxWidth) {
        let part = ''
        for (const char of word) { if (part && textWidth(`${part}${char}`, size, bold) > maxWidth) { output.push(part); part = char } else part += char }
        line = part
      } else if (line && textWidth(`${line} ${word}`, size, bold) > maxWidth) { output.push(line); line = word }
      else line = line ? `${line} ${word}` : word
    }
    if (line) output.push(line)
    if (!paragraph.trim()) output.push('')
  }
  return output.length ? output : ['']
}

const makePdf = (document: AssessmentExportDocument) => {
  const pageWidth = 595.28
  const pageHeight = 841.89
  const left = 42
  const right = pageWidth - 42
  const contentWidth = right - left
  const bottomLimit = 786
  const blue = '#3974f3'
  const navy = '#27364b'
  const muted = '#6d7d93'
  const lineColor = '#dfe7f2'
  const pages: string[][] = []
  let commands: string[] = []
  let y = 0
  let activeSection = ''
  const rgb = (color: string) => pdfColor(color)
  const rect = (x: number, top: number, width: number, height: number, fill: string, stroke?: string, strokeWidth = 0.7, radius = 0) => {
    const bottom = pageHeight - top - height
    commands.push('q', `${stroke ? rgb(stroke) : rgb(fill)} ${stroke ? 'RG' : 'rg'}`, `${strokeWidth} w`)
    if (stroke) commands.push(`${rgb(fill)} rg`)
    if (radius > 0) {
      const r = Math.min(radius, width / 2, height / 2); const k = 0.55228475 * r
      commands.push(`${x + r} ${bottom} m`, `${x + width - r} ${bottom} l`, `${x + width - r + k} ${bottom} ${x + width} ${bottom + r - k} ${x + width} ${bottom + r} c`, `${x + width} ${bottom + height - r} l`, `${x + width} ${bottom + height - r + k} ${x + width - r + k} ${bottom + height} ${x + width - r} ${bottom + height} c`, `${x + r} ${bottom + height} l`, `${x + r - k} ${bottom + height} ${x} ${bottom + height - r + k} ${x} ${bottom + height - r} c`, `${x} ${bottom + r} l`, `${x} ${bottom + r - k} ${x + r - k} ${bottom} ${x + r} ${bottom} c`, 'h', stroke ? 'B' : 'f')
    } else commands.push(`${x} ${bottom} ${width} ${height} re`, stroke ? 'B' : 'f')
    commands.push('Q')
  }
  const line = (x1: number, top1: number, x2: number, top2: number, color = lineColor, thickness = 0.7) => commands.push('q', `${rgb(color)} RG`, `${thickness} w`, `${x1} ${pageHeight - top1} m ${x2} ${pageHeight - top2} l S`, 'Q')
  const text = (value: string | number, x: number, top: number, size = 9, color = navy, bold = false) => {
    commands.push('BT', `/${bold ? 'F2' : 'F1'} ${size} Tf`, `${rgb(color)} rg`, `1 0 0 1 ${x.toFixed(2)} ${(pageHeight - top - size).toFixed(2)} Tm`, `<${pdfHex(value)}> Tj`, 'ET')
  }
  const textLines = (value: string | number, x: number, top: number, maxWidth: number, size = 9, color = navy, bold = false, leading = size * 1.4) => {
    const rows = wrapPdfText(String(value), maxWidth, size, bold)
    rows.forEach((row, index) => { if (row) text(row, x, top + index * leading, size, color, bold) })
    return rows.length * leading
  }
  const beginPage = (continuation = '') => {
    if (commands.length) pages.push(commands)
    commands = []
    rect(0, 0, pageWidth, 5, blue)
    text('FixWork', left, 19, 15, blue, true)
    text('HASIL PENILAIAN', right - 106, 21, 8, muted, true)
    line(left, 43, right, 43, lineColor, 0.8)
    const meta = document.pdfSummary
    const identity = meta ? `${meta.employeeName}  |  ${meta.employeeId}` : document.subtitle
    text(identity, left, 51, 8, muted, true)
    if (continuation) text(continuation, right - Math.min(190, textWidth(continuation, 8, true)), 51, 8, muted, true)
    y = 69
    activeSection = ''
  }
  const ensureRoom = (height: number, continuation = activeSection) => {
    if (y + height > bottomLimit) { beginPage(continuation ? `${continuation} (lanjutan)` : 'Lanjutan'); return true }
    return false
  }
  beginPage()
  const summary = document.pdfSummary
  if (summary) {
    const titleHeight = textLines(summary.assessmentName, left, y, contentWidth, 16, navy, true, 19)
    y += Math.max(titleHeight, 19) + 2
    text(`${summary.employeeName}  |  ${summary.employeeId}`, left, y, 10, navy, true)
    y += 15
    textLines(`${summary.position}  |  ${summary.period}  |  ${summary.scope}`, left, y, contentWidth - 175, 8, muted, false, 10)
    const statusText = `${summary.resultStatus}  |  ${summary.releaseStatus}`
    const statusW = Math.min(190, textWidth(statusText, 8, true) + 18)
    rect(right - statusW, y - 2, statusW, 20, '#effcf5', '#a3e7c0', 0.6, 10)
    text(statusText, right - statusW + 9, y + 4, 8, '#087c4c', true)
    y += 29

    rect(left, y, contentWidth, 78, '#edf4ff', '#d4e2fb', 0.7, 10)
    rect(left, y, 5, 78, blue, undefined, 0, 3)
    text('SKOR AKHIR', left + 18, y + 13, 8, muted, true)
    const scoreText = summary.finalScore.toFixed(2)
    text(scoreText, left + 17, y + 27, 27, navy, true)
    text('dari 100', left + 20 + textWidth(scoreText, 27, true), y + 44, 8, muted)
    if (summary.grade) {
      const gradeWidth = Math.min(180, textWidth(summary.grade, 9, true) + 20)
      const gradeX = left + 210
      rect(gradeX, y + 28, gradeWidth, 23, '#ffffff', summary.gradeColor ?? '#cfe0f2', 0.8, 6)
      text(summary.grade, gradeX + 10, y + 34, 9, summary.gradeColor ?? '#3e638d', true)
    }
    const completion = `${summary.completedTasks} dari ${summary.totalTasks} tugas selesai`
    text(completion, right - textWidth(completion, 8, true) - 16, y + 36, 8, navy, true)
    y += 89

    text('RINGKASAN PENILAIAN', left, y, 8, blue, true)
    y += 12
    const metadata = [
      ['Tujuan', summary.purpose], ['Periode', summary.period], ['Cakupan', summary.scope], ['Status siklus', summary.cycleStatus],
    ]
    const metaGap = 7; const metaW = (contentWidth - metaGap * 3) / 4
    metadata.forEach(([label, value], index) => {
      const x = left + index * (metaW + metaGap)
      rect(x, y, metaW, 48, '#fbfcfe', lineColor, 0.7, 6)
      text(label.toLocaleUpperCase('id-ID'), x + 9, y + 7, 7, muted, true)
      textLines(value, x + 9, y + 19, metaW - 18, 7.5, navy, true, 9)
    })
    y += 59

    if (summary.components.length) {
      text('KONTRIBUSI KOMPONEN', left, y, 8, blue, true)
      y += 13
      const col = [left, left + contentWidth * .42, left + contentWidth * .65, left + contentWidth * .81]
      const widths = [contentWidth * .40, contentWidth * .21, contentWidth * .15, contentWidth * .19]
      rect(left, y, contentWidth, 21, '#f4f7fc', lineColor, .5, 5)
      ;['Komponen', 'Skor', 'Bobot', 'Kontribusi'].forEach((label, index) => text(label, col[index] + 7, y + 6, 7, muted, true))
      y += 21
      summary.components.forEach((component, index) => {
        const rowHeight = 22
        rect(left, y, contentWidth, rowHeight, index % 2 ? '#ffffff' : '#fbfcfe', lineColor, .4, 0)
        textLines(component.label, col[0] + 7, y + 6, widths[0] - 14, 8, navy, true, 9)
        text(component.score.toFixed(2), col[1] + 7, y + 6, 8, muted)
        text(`${component.weight}%`, col[2] + 7, y + 6, 8, muted)
        text(component.contribution.toFixed(2), col[3] + 7, y + 6, 8, navy, true)
        y += rowHeight
      })
      y += 12
    }
  } else {
    text(document.title, left, y, 20, navy, true)
    y += 26
    textLines(document.subtitle, left, y, contentWidth, 9, muted)
    y += 27
  }

  const sectionOrder = ['360 Review', 'Self-assessment', 'KPI'] as const
  const drawSectionTitle = (section: string, continuation = false) => {
    activeSection = section
    const isSelfAssessment = section === 'Self-assessment'
    if (ensureRoom(isSelfAssessment ? 46 : 34, section)) return drawSectionTitle(section, true)
    y += 2
    text(`${section}${continuation ? '  |  Lanjutan' : ''}`, left, y, 13, navy, true)
    line(left, y + 20, right, y + 20, blue, 1.2)
    if (isSelfAssessment) text('Jawaban karyawan tidak dinilai otomatis; skor keseluruhan diberikan oleh HR.', left, y + 26, 7.5, muted)
    y += isSelfAssessment ? 40 : 29
  }
  const drawGroupHeading = (label: string) => {
    if (ensureRoom(23, activeSection)) return drawGroupHeading(label)
    text(label, left, y, 9, '#315f9e', true)
    y += 15
  }
  const blockHeight = (block: AssessmentPdfBlock) => {
    const isKpi = block.section === 'KPI'
    let height = 22
    if (!isKpi) {
      for (const row of block.rows) height += 11 + Math.max(1, wrapPdfText(String(row.value), contentWidth - 38, 8.5).length) * 11 + (row.notes ? Math.max(1, wrapPdfText(row.notes, contentWidth - 38, 7.5).length) * 10 : 0) + 3
    } else {
      const cells = block.rows.map((row) => {
        const fullWidth = /deskripsi|bukti|evidence|catatan|referensi/i.test(row.label)
        const width = fullWidth ? contentWidth - 28 : (contentWidth - 50) / 3
        return { row, fullWidth, height: 9 + Math.max(1, wrapPdfText(String(row.value), width - 4, 8).length) * 10 + (row.notes ? Math.max(1, wrapPdfText(row.notes, width - 4, 7).length) * 9 : 0) + 3 }
      })
      for (let index = 0; index < cells.length;) {
        if (cells[index].fullWidth) { height += cells[index].height; index += 1 }
        else {
          let count = 0
          while (index + count < cells.length && count < 3 && !cells[index + count].fullWidth) count += 1
          const group = cells.slice(index, index + count)
          height += Math.max(...group.map((cell) => cell.height))
          index += group.length
        }
      }
      height += 3
    }
    return height + 10
  }
  const drawBlock = (block: AssessmentPdfBlock) => {
    const isKpi = block.section === 'KPI'
    const height = blockHeight(block)
    const section = activeSection || block.section
    if (ensureRoom(height + 3, section)) {
      drawSectionTitle(section, true)
      drawGroupHeading(`${block.group}${block.context ? `  |  ${block.context} (lanjutan)` : ' (lanjutan)'}`)
    }
    const top = y
    rect(left, top, contentWidth, height, '#fbfcfe', lineColor, 0.65, 7)
    textLines(block.title, left + 10, top + 8, contentWidth - 20, 9, navy, true, 11)
    let cursor = top + 23
    if (!isKpi) {
      for (const row of block.rows) {
        text(row.label.toLocaleUpperCase('id-ID'), left + 10, cursor, 6.8, blue, true)
        cursor += 10
        cursor += textLines(row.value, left + 10, cursor, contentWidth - 20, 8.2, navy, false, 10.5)
        if (row.notes) { cursor += 2; cursor += textLines(row.notes, left + 10, cursor, contentWidth - 20, 7.5, muted, false, 9.2) }
        cursor += 4
      }
    } else {
      const cells = block.rows.map((row) => ({ row, fullWidth: /deskripsi|bukti|evidence|catatan|referensi/i.test(row.label) }))
      const innerLeft = left + 10; const innerWidth = contentWidth - 20; const cellGap = 10; const columns = 3; const cellWidth = (innerWidth - cellGap * (columns - 1)) / columns
      for (let index = 0; index < cells.length;) {
        if (cells[index].fullWidth) {
          const row = cells[index].row
          text(row.label, innerLeft, cursor, 6.8, blue, true); cursor += 9
          cursor += textLines(row.value, innerLeft, cursor, innerWidth, 8, navy, false, 10)
          if (row.notes) { cursor += 1; cursor += textLines(row.notes, innerLeft, cursor, innerWidth, 7, muted, false, 9) }
          cursor += 3; index += 1
        } else {
          let count = 0
          while (index + count < cells.length && count < columns && !cells[index + count].fullWidth) count += 1
          const group = cells.slice(index, index + count)
          const heights = group.map(({ row }) => 9 + Math.max(1, wrapPdfText(String(row.value), cellWidth, 8).length) * 10 + (row.notes ? Math.max(1, wrapPdfText(row.notes, cellWidth, 7).length) * 9 : 0) + 3)
          group.forEach(({ row }, columnIndex) => {
            const x = innerLeft + columnIndex * (cellWidth + cellGap)
            text(row.label, x, cursor, 6.8, blue, true)
            textLines(row.value, x, cursor + 9, cellWidth, 8, navy, false, 10)
            if (row.notes) textLines(row.notes, x, cursor + 9 + Math.max(1, wrapPdfText(String(row.value), cellWidth, 8).length) * 10, cellWidth, 7, muted, false, 9)
          })
          cursor += Math.max(...heights); index += group.length
        }
      }
    }
    y = top + height + 7
  }

  const blocks = document.pdfBlocks ?? []
  for (const section of sectionOrder) {
    const sectionBlocks = blocks.filter((block) => block.section === section)
    if (!sectionBlocks.length) continue
    drawSectionTitle(section)
    let groupKey = ''
    for (const block of sectionBlocks) {
      const nextGroup = `${block.group}\u0000${block.context ?? ''}`
      if (nextGroup !== groupKey) {
        if (ensureRoom(18 + blockHeight(block) + 3, section)) drawSectionTitle(section, true)
        groupKey = nextGroup
        drawGroupHeading(`${block.group}${block.context ? `  |  ${block.context}` : ''}`)
      }
      drawBlock(block)
    }
    y += 6
  }
  if (!blocks.length) {
    const sections = [...new Set(document.rows.map((item) => item.section))]
    for (const section of sections) {
      drawSectionTitle(section)
      for (const row of document.rows.filter((item) => item.section === section)) drawBlock({ section: 'Self-assessment', group: '', title: row.label, rows: [{ section, label: row.label, value: row.value, notes: row.notes }] })
    }
  }
  if (commands.length || pages.length === 0) pages.push(commands)

  const objects: string[] = ['']
  const addObject = (body: string) => { objects.push(body); return objects.length - 1 }
  const catalogId = addObject('')
  const pagesId = addObject('')
  const regularFontId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
  const boldFontId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>')
  const pageIds: number[] = []
  pages.forEach((pageCommands, index) => {
    const pageCommandsWithFooter = [...pageCommands]
    const pageLabel = `${index + 1} / ${pages.length}`
    const identity = document.pdfSummary ? `${document.pdfSummary.employeeName}  |  ${document.pdfSummary.employeeId}` : 'Hasil Penilaian'
    pageCommandsWithFooter.push('q', `${rgb('#dfe7f2')} RG`, '0.6 w', `42 ${pageHeight - 807} m ${right} ${pageHeight - 807} l S`, 'Q')
    pageCommandsWithFooter.push('BT', '/F1 7 Tf', `${rgb(muted)} rg`, `1 0 0 1 42 ${pageHeight - 820} Tm`, `<${pdfHex(`FixWork  |  ${identity}`)}> Tj`, 'ET')
    const pageNoWidth = textWidth(pageLabel, 7)
    pageCommandsWithFooter.push('BT', '/F1 7 Tf', `${rgb(muted)} rg`, `1 0 0 1 ${(right - pageNoWidth).toFixed(2)} ${pageHeight - 820} Tm`, `<${pdfHex(pageLabel)}> Tj`, 'ET')
    const stream = pageCommandsWithFooter.join('\n')
    const streamId = addObject(`<< /Length ${new TextEncoder().encode(stream).length} >>\nstream\n${stream}\nendstream`)
    const pageId = addObject(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${pageWidth.toFixed(2)} ${pageHeight.toFixed(2)}] /Resources << /Font << /F1 ${regularFontId} 0 R /F2 ${boldFontId} 0 R >> >> /Contents ${streamId} 0 R >>`)
    pageIds.push(pageId)
  })
  objects[catalogId] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`
  objects[pagesId] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`
  let pdf = '%PDF-1.4\n'
  const offsets = [0]
  objects.slice(1).forEach((object, index) => {
    offsets.push(new TextEncoder().encode(pdf).length)
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`
  })
  const xrefOffset = new TextEncoder().encode(pdf).length
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  return new Blob([pdf], { type: 'application/pdf' })
}

export const buildAssessmentResultExport = (document: AssessmentExportDocument, format: 'excel' | 'csv' | 'pdf') => {
  if (format === 'excel') return makeWorkbook(document)
  if (format === 'csv') return makeCsv(document)
  return makePdf(document)
}

export const downloadAssessmentResult = (document: AssessmentExportDocument, format: 'excel' | 'csv' | 'pdf', filename: string) => {
  const blob = buildAssessmentResultExport(document, format)
  const url = URL.createObjectURL(blob)
  const link = window.document.createElement('a')
  link.href = url
  link.download = filename
  link.style.display = 'none'
  window.document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

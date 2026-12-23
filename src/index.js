import { readSheet, workbook, column } from './xlsx.js'
export { readSheet, workbook, column }
export const inventory = {
  id: '코드',
  version: '버전',
  fields: [
    { name: '상품명', required: true },
    { name: '단가', type: 'integer', min: 0, required: true },
    { name: '분류', choices: ['도서', '문구', '기타'] },
  ],
}
export const headers = (s) => [s.id, s.version, ...s.fields.map((f) => f.name)]
export const exportRows = (records, s) =>
  workbook([headers(s), ...records.map((r) => headers(s).map((h) => r[h] ?? ''))])
function verify(s) {
  const names = headers(s)
  if (
    !s.fields.length ||
    names.length > 64 ||
    new Set(names).size !== names.length ||
    names.some((n) => !n || ['__proto__', 'prototype', 'constructor'].includes(n))
  )
    throw Error('스키마 열 이름을 확인하세요.')
  for (const f of s.fields)
    if (!['text', 'integer', 'date'].includes(f.type ?? 'text')) throw Error('열 자료형을 확인하세요.')
}
export function preview(bytes, existing, schema = inventory) {
  verify(schema)
  const s = schema,
    head = headers(s),
    sheet = readSheet(bytes)
  const current = new Map(existing.map((r) => [String(r[s.id]).trim(), r]))
  if (
    current.size !== existing.length ||
    existing.some(
      (r) =>
        !String(r[s.id] ?? '').trim() ||
        !/^[1-9]\d*$/.test(String(r[s.version])) ||
        !Number.isSafeInteger(+r[s.version]) ||
        +r[s.version] >= Number.MAX_SAFE_INTEGER,
    )
  )
    throw Error('기존 데이터의 코드와 버전을 확인하세요.')
  const first = sheet[0].values.map((c) => c.trim())
  if (first.length !== head.length || !head.every((h) => first.includes(h)))
    throw Error('헤더를 확인하세요. 필수 열은 ' + head.join(', ') + ' 입니다.')
  const rows = [],
    issues = [],
    seen = new Map()
  for (const { row, values } of sheet.slice(1)) {
    const data = Object.fromEntries(first.map((k, j) => [k, (values[j] || '').trim()]))
    const id = data[s.id],
      prev = current.get(id),
      version = data[s.version]
    function fail(field, message) {
      issues.push({ row, field, cell: column(first.indexOf(field)) + row, message })
    }
    if (values.length > first.length && values.slice(first.length).some(Boolean))
      fail(s.id, '제목 없는 열에 값이 있습니다.')
    if (!id) fail(s.id, '코드는 필수입니다.')
    if (seen.has(id)) fail(s.id, seen.get(id) + '행과 코드 중복')
    else seen.set(id, row)
    if (prev ? String(prev[s.version]) !== version : version !== '')
      fail(s.version, prev ? '버전 충돌 · 최신 ' + prev[s.version] + '판' : '신규 행은 버전을 비워 주세요.')
    const changes = []
    for (const f of s.fields) {
      const value = data[f.name]
      if (!value && f.required) fail(f.name, '필수 항목')
      if (value) {
        if (f.type === 'integer') {
          const n = Number(value)
          if (
            !/^-?(0|[1-9]\d*)$/.test(value) ||
            !Number.isSafeInteger(n) ||
            n < (f.min ?? -Infinity) ||
            n > (f.max ?? Infinity)
          )
            fail(f.name, '허용 범위 내 정수가 필요합니다.')
          else data[f.name] = n
        }
        if (
          f.type === 'date' &&
          (!/^\d{4}-\d{2}-\d{2}$/.test(value) ||
            !Number.isFinite(Date.parse(value)) ||
            new Date(value).toISOString().slice(0, 10) !== value)
        )
          fail(f.name, '날짜는 YYYY-MM-DD 형식입니다.')
        if (f.choices && !f.choices.includes(value)) fail(f.name, '가능한 값은 ' + f.choices.join(', '))
        if (f.maxLength && value.length > f.maxLength) fail(f.name, '최대 ' + f.maxLength + '자')
      }
      const before = prev?.[f.name] ?? ''
      if (!prev || String(before) !== String(data[f.name]))
        changes.push({ name: f.name, before, after: data[f.name] })
    }
    data[s.version] = prev ? Number(prev[s.version]) + (changes.length ? 1 : 0) : 1
    rows.push({ row, id, status: !prev ? 'new' : changes.length ? 'update' : 'same', changes, data })
  }
  if (!rows.length) throw Error('입력할 행이 없습니다.')
  return { ok: !issues.length, rows, issues }
}
// Re-validate against fresh rows. Persist inside the caller's own transaction.
export function apply(bytes, existing, s = inventory) {
  const report = preview(bytes, existing, s)
  if (!report.ok) throw Object.assign(Error('오류를 모두 해결하세요.'), { issues: report.issues })
  const map = new Map(existing.map((r) => [String(r[s.id]).trim(), { ...r }]))
  for (const r of report.rows) if (r.status !== 'same') map.set(r.id, { ...map.get(r.id), ...r.data })
  return [...map.values()]
}

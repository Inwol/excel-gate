import test from 'node:test'
import assert from 'node:assert/strict'
import { strToU8, unzipSync, zipSync, strFromU8 } from 'fflate'
import { apply, preview, inventory, headers, exportRows, readSheet, workbook, column } from '../src/index.js'
const old = [{ 코드: '01', 버전: 2, 상품명: '연필', 단가: 400, 분류: '문구', 장소: 'A' }]
const sheet = (...rows) => workbook([headers(inventory), ...rows])
test('Text is preserved, including leading zeros, XML characters and formula-like strings', () => {
  const vals = ['001', 'A&B / < > "', '  한글  ', '=1+3', '&amp;', '🌳']
  assert.deepEqual(readSheet(workbook([vals]))[0].values, vals)
  assert.equal(column(63), 'BL')
  assert.equal(preview(exportRows(old, inventory), old).rows[0].status, 'same')
})
test('Atomic merge preserves other fields and skips unchanged records', () => {
  const input = sheet(['01', 2, '연필', 600, '문구'], ['02', '', '공책', 0, '기타'])
  const report = preview(input, old)
  assert.deepEqual(
    report.rows.map((r) => r.status),
    ['update', 'new'],
  )
  assert.deepEqual(report.rows[0].changes, [{ name: '단가', before: 400, after: 600 }])
  const result = apply(input, old)
  assert.equal(result[0].장소, 'A')
  assert.equal(result[0].버전, 3)
  assert.equal(result[1].버전, 1)
  assert.throws(() => apply(input, result))
  assert.equal(old[0].단가, 400)
  assert.deepEqual(apply(exportRows(old, inventory), old), old)
})
test('Conflicts, required fields, integers, enums and duplicate keys report exact cells', () => {
  const bytes = sheet(['01', 1, '', -1, '탈락'], ['01', 2, '공책', 555, '문구'])
  assert.deepEqual(
    preview(bytes, old).issues.map((i) => i.cell),
    ['B2', 'C2', 'D2', 'E2', 'A3'],
  )
  assert.throws(() => apply(bytes, old))
  assert.throws(() => preview(bytes, [...old, ...old]))
})
test('Custom schema accepts reordered headers and exact date text', () => {
  const s = { id: 'key', version: 'rev', fields: [{ name: 'date', type: 'date', required: true }] }
  const make = (d) =>
    workbook([
      ['date', 'rev', 'key'],
      [d, '', 'A'],
    ])
  assert.equal(preview(make('2024-02-29'), [], s).ok, true)
  assert.equal(preview(make('2026-02-29'), [], s).issues[0].cell, 'A2')
  assert.throws(() => preview(sheet(), [], s))
})
test('Reject malformed, oversize, formula, merged and macro workbooks', () => {
  assert.throws(() => readSheet(new Uint8Array(4194305)))
  assert.throws(() => readSheet(new Uint8Array([80, 75, 1])))
  const parts = unzipSync(sheet(['01', 2, '연필', 400]))
  const name = 'xl/worksheets/sheet1.xml',
    xml = strFromU8(parts[name])
  for (const bad of [
    xml.replace('<is>', '<f>2+2</f><is>'),
    xml.replace('</worksheet>', '<mergeCells/></worksheet>'),
    '<!DOCTYPE xml>' + xml,
  ]) {
    assert.throws(() => readSheet(zipSync({ ...parts, [name]: strToU8(bad) })))
  }
  assert.throws(() => readSheet(zipSync({ ...parts, 'xl/vbaProject.bin': new Uint8Array() })))
  assert.throws(() => readSheet(workbook([Array(65).fill('1')])))
})

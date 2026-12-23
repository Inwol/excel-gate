export const $ = (s) => document.querySelector(s)
export const esc = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export function save(data, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data]))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
import { preview, apply, inventory, exportRows, workbook, headers } from '../src/index.js'
const initial = [
  { 코드: 'BK-101', 버전: 2, 상품명: '기록 노트', 단가: 4000, 분류: '문구' },
  { 코드: 'BK-102', 버전: 1, 상품명: '색연필 세트', 단가: 7200, 분류: '문구' },
  { 코드: 'BK-103', 버전: 3, 상품명: '여행 에세이', 단가: 14000, 분류: '도서' },
]
const example = workbook([
  headers(inventory),
  ['BK-101', '2', '기록 노트', '4500', '문구'],
  ['BK-102', '1', '색연필 세트', '7200', '문구'],
  ['BK-103', '3', '여행 에세이 개정판', '16000', '도서'],
  ['BK-104', '', '수채화 엽서', '2500', '기타'],
])
let current = initial,
  bytes = example,
  report
function show(file, title) {
  bytes = file
  report = null
  $('#error').textContent = ''
  $('#rows').innerHTML = ''
  $('#message').textContent = ''
  $('#stats').innerHTML = ''
  $('#fileName').textContent = title
  $('#apply').disabled = $('#errors').disabled = true
  try {
    report = preview(file, current)
    const { rows, issues } = report
    const group = new Map()
    for (const i of issues) {
      if (!group.has(i.row)) group.set(i.row, [])
      group.get(i.row).push(i)
    }
    const names = { new: '신규', update: '수정', same: '동일', error: '오류' }
    const counts = { new: 0, update: 0, same: 0, error: 0 }
    $('#rows').innerHTML = rows
      .map((r) => {
        const problems = group.get(r.row) || [],
          status = problems.length ? 'error' : r.status
        counts[status]++
        return (
          '<tr><td>' +
          r.row +
          '</td><td>' +
          esc(r.id) +
          '</td><td><span class="' +
          (status === 'error' ? 'bad' : 'pill') +
          '">' +
          names[status] +
          '</span></td><td>' +
          r.changes
            .map((v) => esc(v.name) + ' · ' + esc(v.before || '—') + ' → <b>' + esc(v.after) + '</b>')
            .join('<br>') +
          '</td><td>' +
          (problems.length ? problems.map((i) => esc(i.cell + ' ' + i.message)).join('<br>') : '통과') +
          '</td></tr>'
        )
      })
      .join('')
    $('#stats').innerHTML = Object.keys(names)
      .map((k) => '<div><small>' + names[k] + '</small><b>' + counts[k] + '</b></div>')
      .join('')
    $('#message').textContent = issues.length
      ? '오류를 모두 수정한 뒤 파일을 다시 열어주세요.'
      : rows.length + '행 검사 완료 · 현재 목록 ' + current.length + '건'
    $('#errors').disabled = !issues.length
    $('#apply').disabled = !report.ok || !(counts.new + counts.update)
  } catch (e) {
    $('#error').textContent = e.message
  }
}
$('#file').onchange = async (e) => {
  const f = e.target.files[0]
  e.target.value = ''
  if (f) show(f.size > 4194304 ? new Uint8Array() : new Uint8Array(await f.arrayBuffer()), f.name)
}
$('#apply').onclick = () => {
  current = apply(bytes, current)
  show(exportRows(current, inventory), '적용된 상품 목록')
  $('#message').textContent = '변경 적용 완료 · ' + current.length + '건'
}
$('#problem').onclick = () =>
  show(
    workbook([
      headers(inventory),
      ['BK-101', '1', '기록 노트', '5000', '문구'],
      ['BK-105', '', '', '-10', '문구'],
      ['BK-105', '', '공책', '500', '오류'],
    ]),
    '수정이 필요한 예시',
  )
$('#reset').onclick = () => {
  current = initial
  show(example, '예시 변경 내역')
}
$('#example').onclick = () => save(example, 'example.xlsx')
$('#template').onclick = () => save(exportRows(current, inventory), 'products.xlsx')
$('#errors').onclick = () =>
  save(
    workbook([
      ['행', '셀', '열 이름', '오류'],
      ...report.issues.map((i) => [i.row, i.cell, i.field, i.message]),
    ]),
    'errors.xlsx',
  )
show(example, '예시 변경 내역')

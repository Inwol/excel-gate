# ExcelGate

[한국어](README.md) · **English** · [MIT](LICENSE)

A small JavaScript library that previews XLSX changes, checks version conflicts and returns precise cell errors before a batch import. Try it locally with the browser-only inventory example.

![ExcelGate demo](docs/preview.png)

## Quick start

Use Node.js 24.12+ and npm. The interface is in Korean. The sample uses fictional data.

```sh
git clone https://github.com/Inwol/excel-gate.git
cd excel-gate
npm ci
npm run demo
```

Open the local address printed by the server.

## Try an import

1. Click **예시 파일 받기** to save the example. Pick **오류 예시** for stale versions and duplicate keys. **오류 받기** exports a correction list with cell addresses.
2. Use **XLSX 열기** to load the first file. Expect two updates, one unchanged item and one insertion. Click **변경 적용** and then **현재 목록 받기** to save the result.
3. Keep the current version on existing records. Leave it blank for inserts. Omitted rows are retained. The demo processes files in the browser and resets on refresh. The default port is 3413.

## Custom schema

Run this ES module from the project root. Every schema needs a key and version column. Supported field types include text, integer and date. Options include required, choices, maxLength, min and max.


```js
import { headers, workbook, preview, apply } from './src/index.js'
const schema = { id: 'sku', version: 'rev', fields: [
  { name: 'price', type: 'integer', required: true, min: 0 }
] }
const rows = [{ sku: '001', rev: 2, price: 10 }]
const file = workbook([headers(schema), ['001', 2, 15], ['002', '', 9]])
const report = preview(file, rows, schema)
if (report.ok) console.log(apply(file, rows, schema))
else console.table(report.issues)
```

`apply` revalidates and returns a new collection. Read current records and save the result in your own transaction. The caller controls authorization and concurrency.

One visible XLSX sheet, 4 MiB compressed, 16 MiB declared expanded size, 5,000 data rows, 64 columns and 100,000 cells. Use plain text for IDs and ISO dates (YYYY-MM-DD). Formulas, merged cells, macros, styled date conversion and legacy XLS are unsupported. Process untrusted files in an isolated worker with time and memory limits.

## Tests

```sh
npx playwright install chromium
npm test
npm run test:ui
```

On a minimal Linux host, use `npx playwright install --with-deps chromium` to install browser dependencies.

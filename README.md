# ExcelGate

**한국어** · [English](README.en.md) · [MIT](LICENSE)

엑셀을 저장하기 전, 어떤 값이 바뀌며 어느 셀을 고쳐야 하는지 보여주는 JavaScript 라이브러리입니다. 브라우저에서 직접 실행하는 상품 목록 예시를 제공합니다.

![ExcelGate 실행 화면](docs/preview.png)

## 빠른 시작

Node.js 24.12 이상과 npm이 필요합니다. 체험용 자료는 모두 가상입니다.

```sh
git clone https://github.com/Inwol/excel-gate.git
cd excel-gate
npm ci
npm run demo
```

터미널에 나온 로컬 주소를 여세요.

## 상품 목록으로 체험하기

1. **예시 파일 받기**로 변경안이 담긴 파일을 받으세요. **오류 예시**를 선택하면 버전 충돌과 중복 코드가 보입니다. **오류 받기**로 수정할 셀 주소를 내려받습니다.
2. **XLSX 열기**로 처음 받은 파일을 열면 수정 2건, 동일 1건, 신규 1건이 나옵니다. **변경 적용** 후 **현재 목록 받기**로 결과를 저장합니다.
3. 기존 행은 최신 버전 숫자를 유지하고 신규 행은 버전을 비웁니다. 파일에 빠진 행은 삭제되지 않습니다. 모든 처리는 탭 안에서 끝나며 새로고침하면 초기화됩니다. 기본 포트는 3413입니다.

## 자체 스키마

프로젝트 루트에서 아래 코드를 ES 모듈로 실행해 보세요. 키와 버전 열은 필수입니다. 필드마다 text, integer, date 자료형과 required, choices, maxLength, min, max를 조합할 수 있습니다.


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

`apply`는 전체 파일을 다시 검사하고 새 배열을 돌려줍니다. 호출 측에서 저장 권한을 확인하고 최신 행 조회부터 결과 저장까지 하나의 트랜잭션으로 묶으세요.

보이는 시트 하나인 XLSX만 받습니다. 압축 4 MiB, 선언된 해제 용량 16 MiB, 데이터 5천 행, 64열, 10만 셀 한도입니다. 코드와 YYYY-MM-DD 날짜는 텍스트로 입력하세요. 수식, 병합, 매크로, 날짜 서식 변환, 구형 XLS는 지원하지 않습니다. 외부 파일을 처리할 때는 시간과 메모리를 제한한 별도 작업 환경을 사용하세요.

## 테스트

```sh
npx playwright install chromium
npm test
npm run test:ui
```

최소 구성 Linux 환경에서는 `npx playwright install --with-deps chromium`으로 브라우저 의존성까지 설치하세요.

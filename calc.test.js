// node app/calc.test.js — 의존성 없음
const assert = require("assert");
const C = require("./calc.js");
let pass = 0;
function t(name, fn) { try { fn(); pass++; console.log("ok   " + name); } catch (e) { console.log("FAIL " + name + "\n     " + e.message); process.exitCode = 1; } }

// design.md §8 계산 예시표
const table = [
  [100000, 4, 1, 25000, 100000, 0],
  [10000, 3, 1, 3334, 10002, 2],
  [10000, 3, 10, 3340, 10020, 20],
  [10000, 3, 100, 3400, 10200, 200],
  [10000, 2, 100, 5000, 10000, 0],
  [1, 30, 1, 1, 30, 29],
  [1000000000, 2, 1, 500000000, 1000000000, 0]
];
table.forEach(([total, people, unit, per, sum, over]) => t(`${total}÷${people} 단위${unit} → ${per}/${sum}/${over}`, () => {
  assert.deepStrictEqual(C.compute(total, people, unit), { per, sum, over });
}));

t("초과액은 항상 0 이상, 합계 ≥ 총액 (전수: 인원 2~30, 단위 3종, 총액 1..3000)", () => {
  for (let p = 2; p <= 30; p++) for (const u of C.UNITS) for (let n = 1; n <= 3000; n++) {
    const r = C.compute(n, p, u);
    assert(Number.isInteger(r.per) && r.per % u === 0 && r.over >= 0 && r.sum === r.per * p && r.sum - n === r.over, `${n},${p},${u}`);
    assert(r.over < p * u, `초과가 인원×단위 미만이어야 함 ${n},${p},${u}`); // 최소 올림
  }
});
t("큰 값에서도 정수 유지 (10억 -1, 29명, 100원)", () => {
  const r = C.compute(999999999, 29, 100);
  assert(Number.isSafeInteger(r.sum) && r.sum >= 999999999 && r.over === r.sum - 999999999 && r.over < 2900);
});
t("부동소수 함정: 0.1+0.2류 없이 정확 (300÷3=100, 원 단위 딱 떨어짐)", () => {
  assert.strictEqual(C.compute(300, 3, 1).over, 0);
  assert.strictEqual(C.compute(7, 7, 1).per, 1);
});

// 검증
const v = (a, b) => C.validate(a, b);
t("빈 총액 → totalEmpty", () => assert.strictEqual(v("", "2").errors.total, "totalEmpty"));
t("총액 0 → totalZero", () => assert.strictEqual(v("0", "2").errors.total, "totalZero"));
t("'000' → totalZero", () => assert.strictEqual(v("000", "2").errors.total, "totalZero"));
t("총액 10억 허용 / 10억+1 초과", () => {
  assert.strictEqual(v("1,000,000,000", "2").valid, true);
  assert.strictEqual(v("1000000001", "2").errors.total, "totalMax");
});
t("매우 긴 숫자도 안전하게 초과 처리", () => assert.strictEqual(v("9".repeat(40), "2").errors.total, "totalMax"));
t("인원 1 / 빈 값 → peopleMin", () => { assert.strictEqual(v("100", "1").errors.people, "peopleMin"); assert.strictEqual(v("100", "").errors.people, "peopleMin"); });
t("인원 0 → peopleMin", () => assert.strictEqual(v("100", "0").errors.people, "peopleMin"));
t("인원 30 허용 / 31 → peopleMax", () => { assert.strictEqual(v("100", "30").valid, true); assert.strictEqual(v("100", "31").errors.people, "peopleMax"); });
t("'12,000원' 붙여넣기 정리", () => assert.strictEqual(v("12,000원", "2").total, 12000));
t("오류 문구가 design.md와 동일", () => {
  assert.strictEqual(C.MSG.totalEmpty, "총 금액을 입력하세요");
  assert.strictEqual(C.MSG.totalZero, "0원보다 큰 금액을 입력하세요");
  assert.strictEqual(C.MSG.totalMax, "10억 원까지 계산할 수 있어요");
  assert.strictEqual(C.MSG.peopleMin, "인원은 2명 이상이어야 해요");
  assert.strictEqual(C.MSG.peopleMax, "인원은 30명까지 계산할 수 있어요");
});

// 서식·복사 텍스트
t("format", () => { assert.strictEqual(C.format(0), "0"); assert.strictEqual(C.format(1000), "1,000"); assert.strictEqual(C.format(1000000000), "1,000,000,000"); assert.strictEqual(C.format(999), "999"); });
t("복사 텍스트: 올림 있음 2줄", () => assert.strictEqual(C.copyText(10000, 3, C.compute(10000, 3, 1)), "총 10,000원 / 3명 / 1인당 3,334원\n올림 정산 · 합계 10,002원 (2원 초과)"));
t("복사 텍스트: 딱 떨어짐 1줄", () => assert.strictEqual(C.copyText(100000, 4, C.compute(100000, 4, 1)), "총 100,000원 / 4명 / 1인당 25,000원"));

console.log(`\n${pass} passed` + (process.exitCode ? ", 실패 있음" : ", 0 failed"));

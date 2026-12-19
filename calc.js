/* 더치페이 계산 로직 — 정수 연산만 사용 (부동소수 오차 없음). 브라우저와 Node 모두에서 동작. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.DutchCalc = factory();
})(typeof self !== "undefined" ? self : this, function () {
  var MAX_TOTAL = 1000000000; // 10억 원 (design.md 가정)
  var MIN_PEOPLE = 2;
  var MAX_PEOPLE = 30;
  var UNITS = [1, 10, 100];

  var MSG = {
    totalEmpty: "총 금액을 입력하세요",
    totalZero: "0원보다 큰 금액을 입력하세요",
    totalMax: "10억 원까지 계산할 수 있어요",
    peopleMin: "인원은 2명 이상이어야 해요",
    peopleMax: "인원은 30명까지 계산할 수 있어요"
  };

  // 정수 올림 나눗셈: ceil(a / d), a >= 0, d > 0
  function ceilDiv(a, d) {
    var q = Math.floor(a / d);
    return q * d < a ? q + 1 : q;
  }

  // 1인당 = ceil(총액 / (인원 × 단위)) × 단위, 합계 = 1인당 × 인원, 초과 = 합계 − 총액
  function compute(total, people, unit) {
    var per = ceilDiv(total, people * unit) * unit;
    var sum = per * people;
    return { per: per, sum: sum, over: sum - total };
  }

  // 문자열에서 숫자만 남긴다 ("12,000원" → "12000")
  function digits(s) {
    return String(s == null ? "" : s).replace(/[^0-9]/g, "");
  }

  // 숫자 문자열 → 정수. 빈 문자열은 null, 15자리 초과는 Infinity(상한 초과 처리)
  function parseInt10(s) {
    var d = digits(s).replace(/^0+(?=\d)/, "");
    if (d === "") return null;
    if (d.length > 15) return Infinity;
    return Number(d);
  }

  function format(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  // 입력 문자열 검증. 오류 코드가 없으면 계산 가능.
  function validate(totalStr, peopleStr) {
    var total = parseInt10(totalStr);
    var people = parseInt10(peopleStr);
    var errors = { total: null, people: null };
    if (total === null) errors.total = "totalEmpty";
    else if (total <= 0) errors.total = "totalZero";
    else if (total > MAX_TOTAL) errors.total = "totalMax";
    if (people === null || people < MIN_PEOPLE) errors.people = "peopleMin";
    else if (people > MAX_PEOPLE) errors.people = "peopleMax";
    return {
      total: total, people: people, errors: errors,
      messages: {
        total: errors.total ? MSG[errors.total] : "",
        people: errors.people ? MSG[errors.people] : ""
      },
      valid: !errors.total && !errors.people
    };
  }

  function copyText(total, people, r) {
    var t = "총 " + format(total) + "원 / " + people + "명 / 1인당 " + format(r.per) + "원";
    if (r.over > 0) t += "\n올림 정산 · 합계 " + format(r.sum) + "원 (" + format(r.over) + "원 초과)";
    return t;
  }

  return { MAX_TOTAL: MAX_TOTAL, MIN_PEOPLE: MIN_PEOPLE, MAX_PEOPLE: MAX_PEOPLE, UNITS: UNITS, MSG: MSG,
    ceilDiv: ceilDiv, compute: compute, digits: digits, parseInt10: parseInt10, format: format,
    validate: validate, copyText: copyText };
});

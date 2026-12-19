(function () {
  "use strict";
  var C = window.DutchCalc;
  var $ = function (id) { return document.getElementById(id); };
  var totalEl = $("total"), peopleEl = $("people"), minusEl = $("minus"), plusEl = $("plus");
  var copyEl = $("copy"), copyLabel = $("copy-label"), resultBody = $("result-body"), resultEl = $("result");
  var previewEl = $("preview"), announceEl = $("announce"), copyLive = $("copy-live");
  var units = document.querySelectorAll('input[name="unit"]');

  var ICON_CALC = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2.5" width="12" height="15" rx="2.5"/><path d="M7 6.5h6M7 10h.01M10 10h.01M13 10h.01M7 13.5h.01M10 13.5h.01M13 13.5h.01"/></svg>';
  var ICON_ALERT = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.25"/><path d="M8 4.8v3.8M8 11.1v.1"/></svg>';
  var ICON_CHECK = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 7.4l3 3 6-6.4"/></svg>';
  var ICON_CHECK_L = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 9.4l3.8 3.8 7.2-8"/></svg>';

  var touchedTotal = false, touchedPeople = false;
  var current = null; // 마지막 유효 결과 {total, people, r, text}
  var copyTimer = null, announceTimer = null;

  function unit() {
    for (var i = 0; i < units.length; i++) if (units[i].checked) return Number(units[i].value);
    return 1;
  }
  function bigSize(len) { return len <= 6 ? 52 : len <= 8 ? 44 : len <= 10 ? 38 : 32; }

  // 입력 칸을 쉼표 서식으로 바꾸되 커서 위치(숫자 기준)를 유지한다.
  function formatTotalInput() {
    var el = totalEl, raw = el.value, pos = el.selectionStart == null ? raw.length : el.selectionStart;
    var digitsBefore = C.digits(raw.slice(0, pos)).length;
    var n = C.digits(raw).replace(/^0+(?=\d)/, "");
    var out = n.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    if (out === el.value) return;
    el.value = out;
    var p = 0, seen = 0;
    while (p < out.length && seen < digitsBefore) { if (out[p] !== ",") seen++; p++; }
    try { el.setSelectionRange(p, p); } catch (e) {}
  }

  function setError(rowId, errId, inputEl, msg) {
    var row = $(rowId), box = $(errId);
    if (msg) {
      box.innerHTML = ICON_ALERT + '<span><span class="sr">오류: </span>' + msg + "</span>";
      box.hidden = false;
      row.classList.add("err");
      inputEl.setAttribute("aria-invalid", "true");
    } else {
      box.hidden = true;
      box.textContent = "";
      row.classList.remove("err");
      inputEl.removeAttribute("aria-invalid");
    }
  }

  function setDisabled(btn, disabled) {
    if (disabled) btn.setAttribute("aria-disabled", "true"); else btn.removeAttribute("aria-disabled");
  }

  function announce(text) {
    clearTimeout(announceTimer);
    announceTimer = setTimeout(function () { announceEl.textContent = text; }, 500);
  }

  function resetCopyState() {
    clearTimeout(copyTimer);
    copyEl.classList.remove("done");
    copyLabel.textContent = "결과 복사";
    previewEl.hidden = true;
    previewEl.textContent = "";
  }

  function render() {
    var v = C.validate(totalEl.value, peopleEl.value);
    var totalEmpty = v.errors.total === "totalEmpty";
    var showTotalErr = v.errors.total && (!totalEmpty || touchedTotal);
    var showPeopleErr = !!v.errors.people;
    setError("row-total", "err-total", totalEl, showTotalErr ? v.messages.total : "");
    setError("row-people", "err-people", peopleEl, showPeopleErr ? v.messages.people : "");

    var pv = C.parseInt10(peopleEl.value);
    setDisabled(minusEl, pv !== null && pv <= C.MIN_PEOPLE);
    setDisabled(plusEl, pv !== null && pv >= C.MAX_PEOPLE);

    var html, sentence;
    if (v.valid) {
      var r = C.compute(v.total, v.people, unit());
      var ps = C.format(r.per);
      var line = ps + "원 × " + v.people + "명 = " + C.format(r.sum) + "원";
      var chip = r.over > 0
        ? '<span class="pill num">' + C.format(r.over) + "원 초과</span>"
        : '<span class="pill ok">' + ICON_CHECK + "딱 떨어져요</span>";
      html = '<div class="big" style="font-size:' + bigSize(ps.length) + 'px">' + ps + "<small>원</small></div>" + chip + '<p class="calc num">' + line + "</p>";
      sentence = "1인당 " + ps + "원. " + (r.over > 0 ? "합계 " + C.format(r.sum) + "원으로 " + C.format(r.over) + "원 초과." : "딱 떨어져요.");
      var text = C.copyText(v.total, v.people, r);
      if (!current || current.text !== text) resetCopyState();
      current = { total: v.total, people: v.people, r: r, text: text };
      setDisabled(copyEl, false);
    } else if (v.errors.total === "totalEmpty" && !v.errors.people && !touchedTotal) {
      html = '<div class="empty"><span class="ic">' + ICON_CALC + '</span><div><b>금액을 입력해 보세요</b>1인당 금액이 여기에 바로 나와요</div></div>';
      sentence = "";
      invalidate();
    } else {
      html = '<div class="empty"><span class="ic">' + ICON_CALC + '</span><div><b>계산할 수 없어요</b>입력을 고치면 바로 계산돼요</div></div>';
      sentence = "계산할 수 없어요. 입력을 확인하세요.";
      invalidate();
    }
    resultBody.innerHTML = html;
    announce(sentence);
  }

  function invalidate() {
    if (current) resetCopyState();
    current = null;
    setDisabled(copyEl, true);
  }

  // --- 입력 ---
  totalEl.addEventListener("input", function () { touchedTotal = true; formatTotalInput(); render(); });
  totalEl.addEventListener("blur", function () { if (totalEl.value === "") touchedTotal = true; render(); });
  peopleEl.addEventListener("input", function () {
    touchedPeople = true;
    var d = C.digits(peopleEl.value).replace(/^0+(?=\d)/, "").slice(0, 4);
    if (d !== peopleEl.value) peopleEl.value = d;
    render();
  });
  Array.prototype.forEach.call(units, function (u) { u.addEventListener("change", render); });

  function step(delta) {
    var cur = C.parseInt10(peopleEl.value);
    if (cur === null || cur === Infinity) cur = delta > 0 ? 1 : 31;
    var next = Math.min(C.MAX_PEOPLE, Math.max(C.MIN_PEOPLE, cur + delta));
    if (delta < 0 && cur <= C.MIN_PEOPLE) return;
    if (delta > 0 && cur >= C.MAX_PEOPLE) return;
    peopleEl.value = String(next);
    touchedPeople = true;
    render();
  }
  minusEl.addEventListener("click", function () { step(-1); });
  plusEl.addEventListener("click", function () { step(1); });

  // --- 복사 ---
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    return ok;
  }
  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function showPreview(title, text, selectable) {
    previewEl.innerHTML = "";
    var b = document.createElement("b"); b.textContent = title; previewEl.appendChild(b);
    if (selectable) {
      var ta = document.createElement("textarea");
      ta.readOnly = true; ta.value = text; ta.rows = text.split("\n").length; ta.setAttribute("aria-label", "복사할 내용");
      previewEl.appendChild(ta);
      ta.focus(); ta.select();
    } else {
      previewEl.appendChild(document.createTextNode(text));
    }
    previewEl.hidden = false;
  }
  copyEl.addEventListener("click", function () {
    if (!current) {
      copyLive.textContent = "";
      setTimeout(function () { copyLive.textContent = "먼저 금액을 입력하세요"; }, 50);
      previewEl.textContent = "먼저 금액을 입력하세요";
      previewEl.hidden = false;
      return;
    }
    var text = current.text;
    copyToClipboard(text).then(function (ok) {
      clearTimeout(copyTimer);
      if (ok) {
        copyEl.classList.add("done");
        copyLabel.innerHTML = ICON_CHECK_L + "복사했어요";
        copyLive.textContent = "복사했어요";
        showPreview("복사된 내용", text, false);
        copyTimer = setTimeout(resetCopyState, 2000);
      } else {
        copyLive.textContent = "복사하지 못했어요. 아래 내용을 길게 눌러 복사하세요";
        showPreview("복사하지 못했어요. 아래 내용을 길게 눌러 복사하세요", text, true);
      }
    });
  });

  render();

  // --- PWA ---
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }
})();

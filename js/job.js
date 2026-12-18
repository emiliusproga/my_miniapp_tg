// ===== job.js: подработка (часы, ставка, типсы, предварительный расчёт дохода) =====
// Хранение: одна запись на месяц (ключ j_ГГГГ-ММ) и запись j_rate со ставкой.
// Смена: [начало, конец, перерыв_мин, ставка]. День: { t: типсы, h: [смены] }.

let jobPeriod = lsGet("job_period", "week"), jobOffset = 0;
const usd = (v) => "$" + (Math.round(v * 100) / 100).toFixed(2);
const getRate = () => (D.job.rate && D.job.rate.rate) || 0;
const jAdd = (ds, n) => { const p = ds.split("-").map(Number); return dateStr(new Date(p[0], p[1] - 1, p[2] + n)); };
const monthKey = (d) => d.slice(0, 7);
const WD = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];

function askConfirm(text, cb) {
  if (tg.showConfirm) { try { tg.showConfirm(text, (ok) => { if (ok) cb(); }); return; } catch (e) {} }
  if (confirm(text)) cb();
}

// ---------- Данные ----------
function jobDay(d) {
  const m = D.job[monthKey(d)];
  return m && m.days && m.days[d] ? m.days[d] : null;
}
function jobSetDay(d, day) { // day = null удаляет день; возвращает false, если месячная запись переполнена
  const k = monthKey(d);
  const m = { date: k, days: Object.assign({}, (D.job[k] || {}).days) };
  if (day && ((day.h || []).length || day.t > 0)) m.days[d] = day; else delete m.days[d];
  if (JSON.stringify(m).length > 3900) return false;
  if (Object.keys(m.days).length) { D.job[k] = m; put("job", m); }
  else if (D.job[k]) { delete D.job[k]; drop("job", k); }
  return true;
}
const shiftMin = (sh) => Math.max(0, ((toMin(sh[1]) - toMin(sh[0]) + 1440) % 1440) - (sh[2] || 0));
function dayCalc(day) {
  let min = 0, wages = 0;
  (day.h || []).forEach((sh) => { const m = shiftMin(sh); min += m; wages += (m / 60) * (sh[3] || 0); });
  const tips = day.t || 0;
  return { min: min, wages: wages, tips: tips, total: wages + tips };
}

// ---------- Периоды ----------
function periodRange() {
  const now = new Date();
  if (jobPeriod === "month") {
    const d = new Date(now.getFullYear(), now.getMonth() + jobOffset, 1);
    return { a: dateStr(d), b: dateStr(new Date(d.getFullYear(), d.getMonth() + 1, 0)), label: MONTHS[d.getMonth()] + " " + d.getFullYear() };
  }
  const dow = (now.getDay() + 6) % 7; // понедельник = 0
  const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow + jobOffset * 7);
  const a = dateStr(mon), b = jAdd(a, 6);
  return { a: a, b: b, label: fmtShort(a) + " – " + fmtShort(b) + (jobOffset === 0 ? " · эта неделя" : "") };
}
function periodDates(r) {
  const out = [];
  for (let d = r.a; d <= r.b; d = jAdd(d, 1)) out.push(d);
  return out;
}
function jobWeekSummary() { // для главной
  const dow = (new Date().getDay() + 6) % 7;
  const mon = jAdd(today(), -dow);
  let min = 0, total = 0;
  for (let i = 0; i < 7; i++) {
    const day = jobDay(jAdd(mon, i));
    if (day) { const c = dayCalc(day); min += c.min; total += c.total; }
  }
  return { min: min, total: total };
}

// ---------- Отрисовка ----------
function renderJob() {
  const rate = getRate();
  if (document.activeElement !== $("jRate")) $("jRate").value = rate || "";
  $("jRateInfo").textContent = rate
    ? "Текущая ставка: " + usd(rate) + " в час. По ней записываются новые смены."
    : "⚠️ Укажите ставку: без неё нельзя добавить смену и посчитать зарплату.";

  setSeg(jobPeriod === "week" ? $("jvWeek") : $("jvMonth"), [jobPeriod === "week" ? $("jvMonth") : $("jvWeek")]);
  const r = periodRange(), dates = periodDates(r);
  $("jLabel").textContent = r.label;

  let min = 0, wages = 0, tips = 0;
  const vals = dates.map((d) => {
    const day = jobDay(d);
    if (!day) return 0;
    const c = dayCalc(day);
    min += c.min; wages += c.wages; tips += c.tips;
    return Math.round(c.total * 100) / 100;
  });
  $("jStats").innerHTML = [["Отработано", fmtDur(min)], ["Зарплата", usd(wages)], ["Типсы", usd(tips)], ["Итого", usd(wages + tips)]]
    .map((x) => '<div class="card stat"><span class="hint">' + x[0] + "</span><b>" + x[1] + "</b></div>").join("");
  $("jAvg").textContent = min > 0 ? "В среднем за час (с типсами): " + usd((wages + tips) / (min / 60)) : "";
  barChart($("jChart"), dates.map(fmtShort), vals, { note: "Доход по дням (зарплата + типсы), $." });

  const box = $("jHist"); box.innerHTML = "";
  const have = dates.filter((d) => jobDay(d)).reverse();
    $("jHistTitle").textContent = "История периода (" + have.length + ")";
  if (!have.length) box.innerHTML = '<div class="empty">В этом периоде записей нет.</div>';
  have.forEach((d) => {
    const day = jobDay(d), c = dayCalc(day), card = h("div", "card");
    card.style.background = "var(--tg-theme-bg-color,#fff)";
    const head = h("div"); head.style.cssText = "display:flex;align-items:center;gap:8px";
    const delDay = h("button", "del", "✕");
    delDay.onclick = () => confirmDel(() => { jobSetDay(d, null); haptic("medium"); renderJob(); });
    head.append(h("b", "t", fmtDate(d) + " (" + WD[new Date(d + "T00:00:00").getDay()] + ")"), delDay);
    card.append(head);

    (day.h || []).forEach((sh, i) => {
      const chip = h("span", "chip", sh[0] + "–" + sh[1] + (sh[2] ? " (перерыв " + sh[2] + " мин)" : "") + " · " + fmtDur(shiftMin(sh)) + " · " + usd(sh[3]) + "/ч ");
      const x = h("button", null, "✕");
      x.onclick = () => confirmDel(() => {
        const nd = { t: day.t || 0, h: day.h.filter((_, j) => j !== i) };
        jobSetDay(d, nd); haptic("medium"); renderJob();
      });
      chip.style.background = "var(--tg-theme-secondary-bg-color,#f4f4f5)";
      chip.append(x); card.append(chip);
    });
    const sum = h("div", "hint", "Зарплата: " + usd(c.wages) + " · Типсы: " + usd(c.tips));
    sum.style.marginTop = "6px";
    card.append(sum, h("div", null, "Итого за день: " + usd(c.total)));
    card.lastChild.style.fontWeight = "600";
    box.append(card);
  });
}

// ---------- Ставка ----------
$("jRateSave").onclick = () => {
  const v = parseFloat($("jRate").value);
  if (!(v > 0)) { $("jRateInfo").textContent = "Введите ставку больше нуля."; return; }
  D.job.rate = { date: "rate", rate: Math.round(v * 100) / 100 };
  put("job", D.job.rate); haptic("medium"); renderJob();
};
$("jRateAll").onclick = () => {
  const rate = getRate();
  if (!(rate > 0)) { $("jRateInfo").textContent = "Сначала сохраните ставку."; return; }
  askConfirm("Пересчитать все записанные смены по ставке " + usd(rate) + " в час?", () => {
    Object.keys(D.job).forEach((k) => {
      if (k === "rate") return;
      const m = D.job[k];
      Object.keys(m.days || {}).forEach((d) => (m.days[d].h || []).forEach((sh) => (sh[3] = rate)));
      put("job", m);
    });
    haptic("medium"); renderJob();
  });
};

// ---------- Добавление смены и типсов ----------
function syncTipsField() {
  const day = jobDay($("jDate").value);
  $("jTips").value = day && day.t ? day.t : "";
  $("jMsg").textContent = day ? "За эту дату уже записано смен: " + (day.h || []).length + "." : "";
}
$("jDate").value = today();
$("jDate").onchange = syncTipsField;

$("jSave").onclick = () => {
  const date = $("jDate").value, s = $("jStart").value, e = $("jEnd").value;
  const brk = parseInt($("jBreak").value || "0", 10) || 0, tipsRaw = $("jTips").value.trim(), msg = $("jMsg");
  if (!date) { msg.textContent = "Выберите дату."; return; }

  const cur = jobDay(date) || { t: 0, h: [] };
  const day = { t: cur.t || 0, h: (cur.h || []).slice() };
  let changed = false;

  if (s || e) {
    if (!s || !e) { msg.textContent = "Укажите и начало, и конец смены."; return; }
    if (s === e) { msg.textContent = "Начало и конец смены совпадают."; return; }
    if (!(getRate() > 0)) { msg.textContent = "Сначала укажите ставку ($ в час) выше и нажмите «Сохранить»."; return; }
    const dur = (toMin(e) - toMin(s) + 1440) % 1440;
    if (brk < 0 || brk >= dur) { msg.textContent = "Перерыв должен быть меньше длительности смены."; return; }
    day.h.push([s, e, brk, getRate()]);
    changed = true;
  }
  if (tipsRaw !== "") {
    const tv = parseFloat(tipsRaw);
    if (isNaN(tv) || tv < 0) { msg.textContent = "Типсы указаны неверно."; return; }
    day.t = Math.round(tv * 100) / 100;
    changed = true;
  }
  if (!changed) { msg.textContent = "Введите время смены и/или типсы."; return; }
  if (!jobSetDay(date, day)) { msg.textContent = "Запись за этот месяц переполнена, удалите лишние смены."; return; }

  $("jStart").value = ""; $("jEnd").value = ""; $("jBreak").value = "";
  syncTipsField();
  msg.textContent = "Сохранено. Итого за " + fmtShort(date) + ": " + usd(dayCalc(day).total);
  haptic("medium"); renderJob();
};

// ---------- Периоды: переключатели ----------
$("jvWeek").onclick = () => { jobPeriod = "week"; jobOffset = 0; lsSet("job_period", jobPeriod); renderJob(); };
$("jvMonth").onclick = () => { jobPeriod = "month"; jobOffset = 0; lsSet("job_period", jobPeriod); renderJob(); };
$("jPrev").onclick = () => { jobOffset--; renderJob(); };
$("jNext").onclick = () => { if (jobOffset < 0) { jobOffset++; renderJob(); } };

App.register("job", renderJob);

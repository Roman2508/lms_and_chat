/* Імпорт питань у банк: Moodle GIFT, Moodle XML, Google Форми (JSON з Apps Script) */
/* Парсер повертає { items, warns }. item = { n, q, t, p, cp:[шлях підкатегорій], …поля типу, st } */
const qiPlain = (h) => new DOMParser().parseFromString("<body>" + String(h || "") + "</body>", "text/html").body.textContent.replace(/\s+/g, " ").trim();
const qiTxt = (s, html) => (html ? String(s) : qx(String(s).trim()).replace(/\n/g, "<br>"));
const qiF = (x) => Math.round(parseFloat(x) * 10) / 10 || 0;
const qiNum = (s) => String(s).trim().replace(",", ".");
const qiPath = (s) => String(s).trim().replace(/^\$[a-z]+\$\/?/i, "").replace(/^top(\/|$)/i, "").split("/").map((x) => x.trim()).filter(Boolean);
/* чи питання повне: інакше імпортується як чернетка */
const qiOk = (q) => {
  if (!q.n || !qPlain(q.q)) return false;
  if (q.t == "mc") return q.a.filter((a) => a.t.trim()).length >= 2 && q.a.some((a) => +a.f > 0);
  if (q.t == "sa") return q.sa.some((a) => a.t.trim() && +a.f > 0);
  if (q.t == "num") return q.nums.some((a) => String(a.v).trim() !== "" && !isNaN(+a.v) && +a.f > 0);
  if (q.t == "mt") return q.pairs.length >= 2;
  return true;
};
const qiEs = (o = {}) => ({ fmt: "html", req: 1, minw: 0, info: "", ...o });

/* ---------- Moodle GIFT ---------- */
const qiUn = (s) => s.replace(/\\(.)/g, (m, c) => (c == "n" ? "\n" : c));
const qiCut = (s) => { for (let i = 0; i < s.length; i++) { if (s[i] == "\\") { i++; continue; } if (s[i] == "#") return s.slice(0, i); } return s; };
const qiGiftSplit = (b) => {
  let o = -1, c = -1;
  for (let i = 0; i < b.length; i++) {
    if (b[i] == "\\") { i++; continue; }
    if (b[i] == "{" && o < 0) o = i;
    else if (b[i] == "}" && o >= 0) c = i;
  }
  return o < 0 || c < 0 ? null : { pre: b.slice(0, o), ans: b.slice(o + 1, c), post: b.slice(c + 1) };
};
const qiGiftTok = (a) => {
  const t = []; let cur = null;
  for (let i = 0; i < a.length; i++) {
    const ch = a[i];
    if (ch == "\\") { if (cur) cur.s += ch + (a[i + 1] ?? ""); i++; continue; }
    if (ch == "=" || ch == "~") { cur = { k: ch, s: "" }; t.push(cur); continue; }
    if (cur) cur.s += ch;
  }
  return t;
};
const QI = {};
QI.gift = (src) => {
  const items = [], warns = [];
  let cp = [];
  const blocks = src.replace(/\r\n?/g, "\n").split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n").split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
  blocks.forEach((raw, bi) => {
    let b = raw;
    const cm = b.match(/^\$CATEGORY:\s*(.*)$/m);
    if (cm) { cp = qiPath(cm[1]); b = b.replace(cm[0], "").trim(); if (!b) return; }
    let n = "", html = false;
    const tm = b.match(/^::((?:\\:|[^:])*)::\s*/);
    if (tm) { n = qiUn(tm[1]).trim(); b = b.slice(tm[0].length); }
    const fm = b.match(/^\[(html|markdown|plain|moodle)\]\s*/i);
    if (fm) { html = fm[1].toLowerCase() == "html"; b = b.slice(fm[0].length); }
    const sp = qiGiftSplit(b);
    if (!sp) return void warns.push(`Блок ${bi + 1}: немає блоку відповідей {…} — пропущено`);
    const pre = qiUn(sp.pre).trim(), post = qiUn(sp.post).trim();
    const text = pre && post ? pre + " _____ " + post : pre || post;
    const A = sp.ans.trim();
    const q = { n: n || qiPlain(text).slice(0, 70) || "Питання " + (items.length + 1), q: qiTxt(text, html), p: 1, cp: cp.slice() };
    const L = A.replace(/#[\s\S]*$/, "").trim();
    if (!A) (q.t = "es"), (q.es = qiEs());
    else if (/^(T|F|TRUE|FALSE)$/i.test(L)) (q.t = "tf"), (q.tf = /^T/i.test(L) ? 1 : 0);
    else if (A[0] == "#") {
      q.t = "num"; q.p = 2;
      const body = A.slice(1).trim();
      const parts = body[0] == "=" ? body.split("=").filter((s) => s.trim()) : [body];
      q.nums = parts.map((s) => {
        let p = qiCut(s).trim(), f = 100;
        const w = p.match(/^%(-?[\d.]+)%\s*/);
        if (w) (f = qiF(w[1])), (p = p.slice(w[0].length));
        const rg = p.match(/^(-?[\d.,]+)\s*\.\.\s*(-?[\d.,]+)$/);
        if (rg) { const a = +qiNum(rg[1]), c = +qiNum(rg[2]); return { v: String((a + c) / 2), tol: String(Math.abs(c - a) / 2), f }; }
        const [v, tol] = p.split(":");
        return { v: qiNum(v), tol: qiNum(tol || "0"), f };
      }).filter((x) => x.v !== "" && !isNaN(+x.v));
    } else {
      const tk = qiGiftTok(A).map((x) => {
        let s = qiCut(x.s).trim(), f = null;
        const w = s.match(/^%(-?[\d.]+)%\s*/);
        if (w) (f = qiF(w[1])), (s = s.slice(w[0].length));
        return { k: x.k, s: qiUn(s).trim(), f };
      });
      if (!tk.length) return void warns.push(`«${q.n}»: не вдалося розібрати відповіді — пропущено`);
      if (tk.some((x) => x.k == "=" && x.s.includes("->"))) {
        q.t = "mt"; q.p = 4; q.shuf = 1;
        q.pairs = tk.filter((x) => x.s.includes("->")).map((x) => { const [l, ...r] = x.s.split("->"); return { l: l.trim(), r: r.join("->").trim() }; }).filter((p) => p.l && p.r);
      } else if (tk.every((x) => x.k == "=")) {
        q.t = "sa"; q.cs = 0;
        q.sa = tk.map((x) => ({ t: x.s, f: x.f ?? 100 }));
      } else {
        q.t = "mc"; q.shuf = 1;
        q.a = tk.map((x) => ({ t: x.s, f: x.f ?? (x.k == "=" ? 100 : 0) }));
        q.multi = q.a.filter((a) => a.f > 0).length > 1 ? 1 : 0;
      }
    }
    if (q.t == "es") q.p = 5;
    q.st = qiOk(q) ? "r" : "d";
    items.push(q);
  });
  return { items, warns };
};

/* ---------- Moodle XML ---------- */
QI.xml = (src) => {
  const doc = new DOMParser().parseFromString(src, "application/xml");
  if (doc.querySelector("parsererror")) throw new Error("Файл не є коректним XML Moodle");
  const items = [], warns = [];
  let cp = [];
  const kids = (e, n) => [...e.children].filter((c) => c.tagName == n);
  const one = (e, n) => kids(e, n)[0];
  const val = (e, n) => { const c = e && one(e, n); return c ? c.textContent : ""; };
  const tx = (e, n) => { const c = e && one(e, n), t = c && one(c, "text"); return t ? t.textContent : ""; };
  const at = (a) => { const t = a && one(a, "text"); return t ? t.textContent : ""; };
  [...doc.documentElement.children].filter((e) => e.tagName == "question").forEach((e, i) => {
    const ty = e.getAttribute("type");
    if (ty == "category") return void (cp = qiPath(tx(e, "category")));
    if (ty == "description") return;
    const n = qiPlain(tx(e, "name")), qc = one(e, "questiontext"), html = !qc || qc.getAttribute("format") == "html";
    const q = { n: n || "Питання " + (i + 1), q: qiTxt(tx(e, "questiontext"), html), p: parseFloat(val(e, "defaultgrade")) || 1, cp: cp.slice() };
    const ans = kids(e, "answer"), fr = (a) => qiF(a.getAttribute("fraction"));
    if (ty == "multichoice") {
      q.t = "mc"; q.shuf = val(e, "shuffleanswers").trim() == "0" ? 0 : 1;
      q.a = ans.map((a) => ({ t: qiPlain(at(a)), f: fr(a) }));
      q.multi = val(e, "single").trim() == "false" || q.a.filter((a) => a.f > 0).length > 1 ? 1 : 0;
    } else if (ty == "truefalse") {
      q.t = "tf";
      const ok = ans.find((a) => fr(a) == 100);
      q.tf = !ok || /true/i.test(at(ok)) ? 1 : 0;
    } else if (ty == "shortanswer") {
      q.t = "sa"; q.cs = val(e, "usecase").trim() == "1" ? 1 : 0;
      q.sa = ans.map((a) => ({ t: qiPlain(at(a)), f: fr(a) }));
    } else if (ty == "numerical") {
      q.t = "num";
      q.nums = ans.map((a) => ({ v: qiNum(at(a)), tol: qiNum(val(a, "tolerance") || "0"), f: fr(a) }));
    } else if (ty == "matching") {
      q.t = "mt"; q.shuf = val(e, "shuffleanswers").trim() == "0" ? 0 : 1;
      q.pairs = kids(e, "subquestion").map((s) => ({ l: qiPlain(at(s)), r: qiPlain(at(one(s, "answer"))) })).filter((p) => p.l && p.r);
    } else if (ty == "essay") {
      q.t = "es";
      q.es = qiEs({ fmt: /editor/.test(val(e, "responseformat")) ? "html" : "plain", req: val(e, "responserequired").trim() == "0" ? 0 : 1, minw: parseInt(val(e, "minwordlimit")) || 0, info: qiPlain(tx(e, "graderinfo")) });
    } else return void warns.push(`«${q.n}»: тип «${ty}» не підтримується — пропущено`);
    q.st = qiOk(q) ? "r" : "d";
    items.push(q);
  });
  return { items, warns };
};

/* ---------- Google Форми (JSON, який віддає скрипт Apps Script) ---------- */
const QI_GF_SCRIPT = `function exportForm() {
  const f = FormApp.getActiveForm();
  const g = { MULTIPLE_CHOICE: "asMultipleChoiceItem", CHECKBOX: "asCheckboxItem", LIST: "asListItem", TEXT: "asTextItem", PARAGRAPH_TEXT: "asParagraphTextItem" };
  const items = f.getItems().map((it) => {
    const ty = String(it.getType()), m = g[ty], x = m && it[m]();
    const o = { type: ty, title: it.getTitle(), help: it.getHelpText ? it.getHelpText() : "" };
    if (x) o.points = x.getPoints();
    if (x && x.getChoices) o.choices = x.getChoices().map((c) => ({ text: c.getValue(), correct: c.isCorrectAnswer() }));
    return o;
  });
  Logger.log(JSON.stringify({ form: f.getTitle(), items }));
}`;
QI.gf = (src) => {
  let d;
  const s = src.trim();
  try { d = JSON.parse(s); } catch (e) {
    try { d = JSON.parse(s.slice(s.indexOf("{"), s.lastIndexOf("}") + 1)); } catch (e2) { throw new Error("Не вдалося прочитати JSON. Скопіюйте результат скрипту повністю."); }
  }
  const arr = Array.isArray(d) ? d : d.items;
  if (!Array.isArray(arr)) throw new Error("У JSON немає списку items");
  const items = [], warns = [], skip = ["SECTION_HEADER", "PAGE_BREAK", "IMAGE", "VIDEO"];
  arr.forEach((it) => {
    const ty = it.type, title = String(it.title || "").trim(), help = String(it.help || "").trim();
    if (skip.includes(ty)) return;
    if (!title) return void warns.push("Елемент без заголовка пропущено");
    const q = { n: title.slice(0, 70), q: qiTxt(title + (help ? "\n" + help : ""), false), p: +it.points || 1, cp: [] };
    const ch = it.choices || [];
    if (ty == "MULTIPLE_CHOICE" || ty == "LIST") {
      q.t = "mc"; q.shuf = 1; q.multi = 0;
      q.a = ch.map((c) => ({ t: String(c.text), f: c.correct ? 100 : 0 }));
      if (!ch.some((c) => c.correct)) warns.push(`«${q.n}»: у формі не позначено правильну відповідь — імпортовано як чернетку`);
    } else if (ty == "CHECKBOX") {
      const k = ch.filter((c) => c.correct).length;
      q.t = "mc"; q.shuf = 1; q.multi = 1;
      q.a = ch.map((c) => ({ t: String(c.text), f: c.correct ? qiF(100 / k) : 0 }));
      if (!k) warns.push(`«${q.n}»: у формі не позначено правильні відповіді — імпортовано як чернетку`);
    } else if (ty == "TEXT") {
      q.t = "sa"; q.cs = 0; q.sa = [{ t: "", f: 100 }];
      warns.push(`«${q.n}»: Google Форми не віддають правильну відповідь на текстове питання — додайте її в редакторі`);
    } else if (ty == "PARAGRAPH_TEXT") (q.t = "es"), (q.es = qiEs());
    else return void warns.push(`«${q.n}»: тип «${ty}» не підтримується — пропущено`);
    q.st = qiOk(q) ? "r" : "d";
    items.push(q);
  });
  return { items, warns };
};

/* ---------- додати розібрані питання в банк ---------- */
const qiApply = (items, root) => {
  const sub = (path) => path.reduce((p, n) => { let c = QCAT.find((x) => x.p == p && x.n == n); if (!c) QCAT.push((c = { id: "cx" + ++qSeq, n, p })); return c.id; }, root);
  return items.map((q) => {
    const { cp, ...d } = q, id = "q" + ++qSeq;
    QBK.push({ id, gen: "", tags: "", u: 0, au: 0, m: qToday(), ...d, cat: sub(cp || []) });
    return id;
  });
};

/* ---------- модалка імпорту ----------
   o = { cat, quiz, onDone(ids, bankId) }
   cat  — банк/категорія за замовчуванням; quiz — імпорт із сторінки тесту (банк тесту створюється автоматично) */
const QI_FMT = {
  gift: { n: "Moodle GIFT", ext: ".gift,.txt", hint: "Текстовий файл GIFT (Moodle → Банк питань → Експорт → Формат GIFT)." },
  xml: { n: "Moodle XML", ext: ".xml", hint: "XML-файл (Moodle → Банк питань → Експорт → Формат Moodle XML). Категорії стануть підкатегоріями." },
  gf: { n: "Google Форми", ext: ".json,.txt", hint: "Google Форми не мають експорту питань, тому використовується короткий скрипт Apps Script (крок нижче)." },
};
const qImportModal = (o = {}) => {
  let fmt = "gift", res = null, err = "", pickSet = new Set();
  const tgDef = o.cat || (o.quiz ? (QSET.bank && QCAT.some((c) => c.id == QSET.bank) ? QSET.bank : "__quiz") : (qBanks()[0] || {}).id || "__new");
  const tgOpts = () =>
    (o.quiz && !(QSET.bank && QCAT.some((c) => c.id == QSET.bank)) ? `<optgroup label="Автоматично"><option value="__quiz">Новий банк тесту «${qx(QSET.name)}»</option></optgroup>` : "") +
    qCatOpts(tgDef) + `<optgroup label="Інше"><option value="__new">＋ Створити новий банк…</option></optgroup>`;
  const m = qModal(
    `<div class="qz-mh"><b>Імпорт питань</b><button class="qz-ib" data-x title="Закрити">${I("x")}</button></div>
     <div class="qz-mb qi"><label class="fl"><span>Куди імпортувати</span><select class="inp" data-tg>${tgOpts()}</select></label>
     <label class="fl" data-nb hidden><span>Назва нового банку</span><input class="inp" data-nbn maxlength="80" placeholder="Наприклад, «Тема 2. Протизапальні засоби»"></label>
     <div class="seg qi-fmt">${Object.entries(QI_FMT).map(([k, v]) => `<button data-f="${k}" class="${k == fmt ? "on" : ""}">${v.n}</button>`).join("")}</div>
     <div class="mu sm" data-hint></div><div data-gf hidden></div>
     <label class="qi-drop" data-drop><input type="file" data-file hidden><span>${I("dl")}Оберіть файл або перетягніть його сюди</span></label>
     <textarea class="inp qi-ta" rows="4" data-tx placeholder="…або вставте вміст сюди" spellcheck="false"></textarea>
     <div data-pv></div></div>
     <div class="qz-mf"><span class="mu sm" data-sum></span><span class="row"><button class="btn s" data-x>Скасувати</button><button class="btn p s" data-ok disabled>Імпортувати</button></span></div>`,
    "lg",
  );
  const $m = (s) => m.querySelector(s);
  $m("[data-tg]").value = tgDef;
  const drawFmt = () => {
    m.querySelectorAll("[data-f]").forEach((b) => b.classList.toggle("on", b.dataset.f == fmt));
    $m("[data-hint]").textContent = QI_FMT[fmt].hint;
    $m("[data-file]").accept = QI_FMT[fmt].ext;
    const g = $m("[data-gf]");
    g.hidden = fmt != "gf";
    g.innerHTML = fmt == "gf" ? `<ol class="qi-st sm"><li>Відкрийте свою форму → <b>Розширення → Apps Script</b>.</li><li>Вставте скрипт, запустіть <b>exportForm</b> і дозвольте доступ.</li><li>З <b>Журналу виконання</b> скопіюйте рядок JSON і вставте його нижче (або збережіть у файл .json).</li></ol><div class="qi-code"><button class="btn s" data-cp>${I("copy")}Копіювати скрипт</button><pre>${qx(QI_GF_SCRIPT)}</pre></div>` : "";
  };
  const drawPv = () => {
    const pv = $m("[data-pv]"), ok = $m("[data-ok]"), sum = $m("[data-sum]");
    if (err) { pv.innerHTML = `<div class="qi-err">${I("x")}<span>${qx(err)}</span></div>`; ok.disabled = true; sum.textContent = ""; return; }
    if (!res) { pv.innerHTML = ""; ok.disabled = true; sum.textContent = ""; return; }
    const w = res.warns.length ? `<div class="qi-w"><b>Зауваження (${res.warns.length})</b><ul>${res.warns.map((x) => `<li>${qx(x)}</li>`).join("")}</ul></div>` : "";
    pv.innerHTML = res.items.length
      ? `<div class="qi-list"><div class="qi-lh"><label class="row" style="gap:8px"><input type="checkbox" class="qz-ck" data-all ${pickSet.size == res.items.length ? "checked" : ""}><b>Знайдено питань: ${res.items.length}</b></label></div>${res.items.map((x, i) => `<label class="qi-r"><input type="checkbox" class="qz-ck" data-i="${i}" ${pickSet.has(i) ? "checked" : ""}>${qTi(x.t)}<span class="m"><b>${qx(x.n)}</b><span class="mu">${qx(qPlain(x.q).slice(0, 90))}${x.cp && x.cp.length ? " · " + qx(x.cp.join(" › ")) : ""}</span></span>${x.st == "r" ? '<span class="tag ok">Готове</span>' : '<span class="tag w">Чернетка</span>'}</label>`).join("")}</div>${w}`
      : `<div class="qi-err">${I("x")}<span>Питань не знайдено — перевірте формат.</span></div>${w}`;
    ok.disabled = !pickSet.size;
    sum.textContent = pickSet.size ? "Буде імпортовано: " + pickSet.size : "";
  };
  const parse = () => {
    const s = $m("[data-tx]").value;
    res = null; err = ""; pickSet = new Set();
    if (s.trim()) {
      try { res = QI[fmt](s); res.items.forEach((_, i) => pickSet.add(i)); } catch (e) { err = e.message; }
    }
    drawPv();
  };
  const readFile = (f) => { if (!f) return; const r = new FileReader(); r.onload = () => { $m("[data-tx]").value = r.result; parse(); }; r.readAsText(f, "utf-8"); };
  m.addEventListener("input", (e) => { if (e.target.matches("[data-tx]")) parse(); });
  m.addEventListener("change", (e) => {
    if (e.target.matches("[data-file]")) return readFile(e.target.files[0]);
    if (e.target.matches("[data-tg]")) { $m("[data-nb]").hidden = e.target.value != "__new"; return void ($m("[data-nb]").hidden || $m("[data-nbn]").focus()); }
    if (e.target.matches("[data-all]")) { pickSet = e.target.checked ? new Set(res.items.map((_, i) => i)) : new Set(); return drawPv(); }
    if (e.target.matches("[data-i]")) { e.target.checked ? pickSet.add(+e.target.dataset.i) : pickSet.delete(+e.target.dataset.i); drawPv(); }
  });
  const dr = $m("[data-drop]");
  ["dragover", "dragenter"].forEach((ev) => dr.addEventListener(ev, (e) => (e.preventDefault(), dr.classList.add("on"))));
  ["dragleave", "drop"].forEach((ev) => dr.addEventListener(ev, (e) => (e.preventDefault(), dr.classList.remove("on"))));
  dr.addEventListener("drop", (e) => readFile(e.dataTransfer.files[0]));
  m.onclick = (e) => {
    if (e.target.closest("[data-x]")) return qModClose();
    const f = e.target.closest("[data-f]");
    if (f) { fmt = f.dataset.f; drawFmt(); return parse(); }
    if (e.target.closest("[data-cp]")) { navigator.clipboard && navigator.clipboard.writeText(QI_GF_SCRIPT); return toast("Скрипт скопійовано"); }
    if (e.target.closest("[data-ok]") && res && pickSet.size) {
      let tg = $m("[data-tg]").value, bank;
      if (tg == "__new") {
        const nm = $m("[data-nbn]").value.trim();
        if (!nm) return $m("[data-nbn]").focus();
        tg = qBankNew(nm, "manual").id;
      } else if (tg == "__quiz") tg = qQuizBank();
      const ids = qiApply(res.items.filter((_, i) => pickSet.has(i)), tg);
      bank = qBankOf(tg);
      qModClose();
      toast(`Імпортовано питань: ${ids.length} → «${bank.n}»`);
      o.onDone && o.onDone(ids, tg);
    }
  };
  drawFmt();
};

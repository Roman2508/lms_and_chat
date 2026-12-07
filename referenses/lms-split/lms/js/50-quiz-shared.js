/* Тести: спільні дані й хелпери (типи, категорії, банк, модалки, превʼю) */
      /* =====================================================================
         ТЕСТИ: налаштування тесту, питання тесту, банк питань, редактор питання
         ===================================================================== */
      Object.assign(P, {
        eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
        shuffle: "M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5",
        copy: "M9 9h11v11H9zM5 15V4h11",
        more: "M5 12h.01M12 12h.01M19 12h.01",
        fld: "M3 7h6l2 2h10v10H3z",
        sort: "M8 4v16M4 16l4 4 4-4M16 20V4M12 8l4-4 4 4",
        mv: "M5 12h14M13 6l6 6-6 6",
      });
      const qx = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
      const QT = {
        mc: { n: "Вибір відповіді", d: "Одна або кілька правильних відповідей", c: "#6366f1", i: "list" },
        tf: { n: "Правда / Хибно", d: "Твердження з двома варіантами", c: "#10b981", i: "ck" },
        sa: { n: "Коротка відповідь", d: "Студент вводить слово чи фразу", c: "#f59e0b", i: "edit" },
        num: { n: "Числова відповідь", d: "Число з допустимою похибкою", c: "#0ea5e9", i: "grid" },
        mt: { n: "Відповідність", d: "Поєднати пари", c: "#ec4899", i: "link" },
        es: { n: "Есе", d: "Розгорнута відповідь, оцінює викладач", c: "#8b5cf6", i: "file" },
      };
      const QAU = ["Зубрицька Т.Р.", "Приступко О.М."];
      const QCAT = [
        { id: "c1", n: "Основний банк курсу", p: null, kind: "manual" }, /* корінь дерева = банк питань курсу; kind: manual | quiz (автоматичний банк тесту) */
        { id: "c2", n: "Тема 1. Загальна фармакологія", p: "c1" },
        { id: "c3", n: "Фармакокінетика", p: "c2" },
        { id: "c4", n: "Фармакодинаміка", p: "c2" },
        { id: "c5", n: "Тема 2. Протизапальні засоби", p: "c1" },
        { id: "c6", n: "Підсумковий контроль", p: "c1" },
      ];
      const Q_ = (id, t, n, q, cat, st, u, p, au, m, d) => ({ id, t, n, q, cat, st, u, p, au, m, gen: "", tags: "", ...d });
      const mcA = (...a) => a.map(([t, f]) => ({ t, f }));
      const QBK = [
        Q_("q1", "mc", "НПЗЗ: ібупрофен", "Який із наведених препаратів належить до нестероїдних протизапальних засобів?", "c5", "r", 2, 2, 0, "2026-09-12", { multi: 0, shuf: 1, a: mcA(["Ібупрофен", 100], ["Амоксицилін", 0], ["Омепразол", 0], ["Лоратадин", 0]) }),
        Q_("q2", "mc", "Пеніциліни", "Оберіть усі антибіотики групи пеніцилінів:", "c2", "r", 2, 2, 0, "2026-09-14", { multi: 1, shuf: 1, a: mcA(["Ампіцилін", 50], ["Амоксицилін", 50], ["Азитроміцин", 0], ["Цефтріаксон", 0]) }),
        Q_("q3", "tf", "Парафармацевтика", "Парафармацевтика — це лише лікарські засоби за рецептом.", "c2", "r", 1, 1, 1, "2026-09-15", { tf: 0 }),
        Q_("q4", "mc", "Механізм дії аспірину", "Механізм дії ацетилсаліцилової кислоти — необоротне інгібування:", "c5", "r", 2, 2, 0, "2026-09-20", { multi: 0, shuf: 1, a: mcA(["Циклооксигенази", 100], ["Фосфодіестерази", 0], ["Н⁺/К⁺-АТФази", 0], ["Ацетилхолінестерази", 0]) }),
        Q_("q5", "sa", "Скорочення ацетилсаліцилової кислоти", "Як скорочено називають ацетилсаліцилову кислоту (три літери)?", "c5", "r", 1, 1, 0, "2026-09-21", { cs: 0, sa: [{ t: "АСК", f: 100 }, { t: "ASA", f: 100 }] }),
        Q_("q6", "num", "Періоди напіввиведення", "Період напіввиведення препарату — 6 годин. Скільки періодів пройде за 24 години?", "c3", "r", 1, 2, 1, "2026-09-22", { nums: [{ v: "4", tol: "0", f: 100 }] }),
        Q_("q7", "mt", "Групи антибіотиків та препарати", "Поєднайте групу антибіотиків із представником:", "c2", "r", 1, 4, 0, "2026-09-25", { shuf: 1, pairs: [{ l: "Пеніциліни", r: "Амоксицилін" }, { l: "Макроліди", r: "Азитроміцин" }, { l: "Цефалоспорини", r: "Цефтріаксон" }, { l: "Фторхінолони", r: "Ципрофлоксацин" }] }),
        Q_("q8", "es", "Фармакокінетика і фармакодинаміка", "Поясніть різницю між фармакокінетикою та фармакодинамікою. Наведіть по одному прикладу.", "c2", "d", 0, 5, 1, "2026-10-01", { es: { fmt: "html", req: 1, minw: 50, info: "Оцінюйте за повнотою пояснення (3 б) та якістю прикладів (2 б)." } }),
        Q_("q9", "mc", "Біодоступність", "Біодоступність — це частка дози, яка:", "c3", "r", 1, 2, 0, "2026-10-02", { multi: 0, shuf: 1, a: mcA(["Досягає системного кровотоку в незмінному вигляді", 100], ["Виводиться нирками", 0], ["Зв'язується з білками плазми", 0], ["Метаболізується в печінці", 0]) }),
        Q_("q10", "tf", "Біотрансформація", "Основним органом біотрансформації більшості лікарських засобів є печінка.", "c3", "r", 1, 1, 1, "2026-10-02", { tf: 1 }),
        Q_("q11", "mc", "Агоністи рецепторів", "Речовина, що зв'язується з рецептором і викликає ефект, називається:", "c4", "r", 0, 2, 0, "2026-10-03", { multi: 0, shuf: 1, a: mcA(["Агоністом", 100], ["Антагоністом", 0], ["Інгібітором", 0], ["Модулятором", 0]) }),
        Q_("q12", "sa", "Антагоніст", "Як називають речовину, що блокує рецептор, не викликаючи ефекту?", "c4", "d", 0, 1, 1, "2026-10-03", { cs: 0, sa: [{ t: "антагоніст", f: 100 }] }),
        Q_("q13", "num", "Добова доза", "Разова доза — 0,25 г, прийом 3 рази на добу. Скільки грамів за добу?", "c4", "r", 0, 2, 0, "2026-10-04", { nums: [{ v: "0.75", tol: "0", f: 100 }] }),
        Q_("q14", "mc", "Глюкокортикоїди", "Який ефект НЕ характерний для глюкокортикоїдів?", "c5", "r", 1, 2, 1, "2026-10-05", { multi: 0, shuf: 1, a: mcA(["Протизапальний", 0], ["Імуносупресивний", 0], ["Гіпоглікемічний", 100], ["Протиалергічний", 0]) }),
        Q_("q15", "mt", "Препарат — показання", "Поєднайте препарат із основним показанням:", "c5", "d", 0, 3, 0, "2026-10-05", { shuf: 1, pairs: [{ l: "Ібупрофен", r: "Больовий синдром" }, { l: "Преднізолон", r: "Системне запалення" }, { l: "Лоратадин", r: "Алергія" }] }),
        Q_("q16", "es", "Побічні ефекти НПЗЗ", "Опишіть основні побічні ефекти НПЗЗ та способи їх профілактики.", "c5", "r", 0, 5, 0, "2026-10-06", { es: { fmt: "html", req: 1, minw: 80, info: "" } }),
        Q_("q17", "mc", "Підсумкове: класифікація ЛЗ", "Яка класифікація лікарських засобів є основою Державного реєстру?", "c6", "r", 1, 2, 0, "2026-10-07", { multi: 0, shuf: 1, a: mcA(["АТС", 100], ["МКХ-10", 0], ["Фармакопейна", 0], ["Алфавітна", 0]) }),
        Q_("q18", "tf", "Підсумкове: рецепт", "Антибіотики в Україні відпускаються лише за рецептом.", "c6", "r", 1, 1, 1, "2026-10-07", { tf: 1 }),
      ];
      let qSeq = 100;
      const QZS = { items: [], seq: 0 };
      const qItem = (o) => ({ uid: "u" + ++QZS.seq, ...o });
      QZS.items = [
        qItem({ k: "q", id: "q1", mark: 2, page: 1 }), qItem({ k: "q", id: "q2", mark: 2, page: 1 }), qItem({ k: "q", id: "q3", mark: 1, page: 1 }),
        qItem({ k: "q", id: "q4", mark: 2, page: 2 }), qItem({ k: "q", id: "q5", mark: 1, page: 2 }), qItem({ k: "q", id: "q6", mark: 2, page: 2 }),
        qItem({ k: "q", id: "q7", mark: 4, page: 3 }), qItem({ k: "q", id: "q9", mark: 2, page: 3 }), qItem({ k: "q", id: "q10", mark: 1, page: 3 }),
        qItem({ k: "r", cat: "c3", n: 1, inc: 1, mark: 3, page: 4 }),
      ];
      const QSET = {
        name: "Тест до теми 1", desc: "Тест перевіряє засвоєння матеріалу теми 1: фармакокінетика та загальні принципи дії лікарських засобів.", showDesc: 1,
        open: "2026-10-05T09:00", close: "2026-10-19T23:59", limOn: 1, limit: 20, limUnit: "min", overdue: "auto", grace: 5,
        bank: null, /* id банку цього тесту — створюється автоматично при першому додаванні питань */
        pass: 60, attempts: "2", method: "best", max: 100,
        per: "3", nav: "free", shuffleQ: 0, shuffleA: 1, behavior: "def", penalty: 10,
        pwd: "", ip: "", delay: "0", fullscreen: 0,
        review: { attempt: [1, 1, 1, 1], right: [0, 1, 1, 1], marks: [1, 1, 1, 1], spec: [0, 1, 1, 1], gen: [0, 1, 1, 1], ans: [0, 0, 1, 1] },
      };
      let QE = null; /* контекст редактора питання: {id?, t?, cat?, back, addTo?} */
      const qn = (id) => QBK.find((q) => q.id == id);
      const qCount = () => QZS.items.reduce((a, i) => a + (i.k == "r" ? i.n : 1), 0);
      const qMarks = () => QZS.items.reduce((a, i) => a + i.mark * (i.k == "r" ? i.n : 1), 0);
      const qCatName = (id) => (QCAT.find((c) => c.id == id) || { n: "—" }).n;
      /* ----- банки питань курсу: банк = корінь дерева категорій ----- */
      const qBanks = () => QCAT.filter((c) => !c.p);
      const qIsBank = (id) => QCAT.some((c) => c.id == id && !c.p);
      const qBankOf = (id) => { let c = QCAT.find((x) => x.id == id); while (c && c.p) c = QCAT.find((x) => x.id == c.p); return c; };
      const qCatPath = (id) => { const a = []; let c = QCAT.find((x) => x.id == id); while (c) (a.unshift(c.n), (c = QCAT.find((x) => x.id == c.p))); return a.join(" › ") || "—"; };
      const qQuizCat = () => (QSET.bank && QCAT.some((c) => c.id == QSET.bank) ? QSET.bank : "__quiz"); /* "__quiz" = банк тесту ще не створено */
      const qDefCat = () => (QSET.bank && QCAT.some((c) => c.id == QSET.bank) ? QSET.bank : (qBanks()[0] || {}).id);
      const qBankNew = (n, kind = "manual") => { const b = { id: "b" + ++qSeq, n, p: null, kind }; QCAT.push(b); return b; };
      /* банк тесту: створюється при першому додаванні питань у тест */
      const qQuizBank = () => {
        let b = QSET.bank && QCAT.find((c) => c.id == QSET.bank);
        if (!b) (b = qBankNew("Банк тесту «" + QSET.name + "»", "quiz")), (QSET.bank = b.id);
        return b.id;
      };
      const qCatIds = (id, rec) => [id, ...(rec ? QCAT.filter((c) => c.p == id).flatMap((c) => qCatIds(c.id, true)) : [])];
      const qCatFlat = (p = null, d = 0) => QCAT.filter((c) => c.p == p).flatMap((c) => [{ ...c, d }, ...qCatFlat(c.id, d + 1)]);
      const qCatOpts = (sel, newQuiz) =>
        (newQuiz ? `<optgroup label="Новий банк"><option value="__quiz"${sel == "__quiz" ? " selected" : ""}>Банк тесту «${qx(QSET.name)}» (створиться автоматично)</option></optgroup>` : "") +
        qBanks().map((r) => `<optgroup label="${qx(r.n)}"><option value="${r.id}"${r.id == sel ? " selected" : ""}>Корінь банку</option>${qCatFlat(r.id, 1).map((c) => `<option value="${c.id}"${c.id == sel ? " selected" : ""}>${"\u00A0\u00A0".repeat(c.d)}${qx(c.n)}</option>`).join("")}</optgroup>`).join("");
      const qPlain = (h) => String(h || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
      const qDate = (d) => d.slice(8, 10) + "." + d.slice(5, 7) + "." + d.slice(0, 4);
      const qToday = () => new Date().toISOString().slice(0, 10);
      const qTi = (t) => `<span class="qz-ti" style="--c:${QT[t].c}" title="${QT[t].n}">${I(QT[t].i)}</span>`;
      const qAvail = (cat, inc) => QBK.filter((q) => qCatIds(cat, inc).includes(q.cat) && q.st == "r").length;
      const qFr = [100, 90, 83.3, 80, 75, 70, 66.7, 60, 50, 40, 33.3, 30, 25, 20, 16.7, 14.3, 12.5, 11.1, 10, 5, 0, -5, -10, -11.1, -12.5, -14.3, -16.7, -20, -25, -30, -33.3, -40, -50, -60, -66.7, -70, -75, -80, -83.3, -90, -100];
      const qFrOpts = (v) => qFr.map((f) => `<option value="${f}"${+v == f ? " selected" : ""}>${f}%</option>`).join("");

      /* ----- модалки та спливаючі меню ----- */
      let qMod = null,
        qPopEl = null;
      const qPopClose = () => (qPopEl && qPopEl.remove(), (qPopEl = null));
      const qModClose = () => (qMod && qMod.remove(), (qMod = null));
      const qModal = (html, cls = "") => {
        qModClose();
        qMod = document.createElement("div");
        qMod.className = "qz-ov";
        qMod.innerHTML = `<div class="qz-mod ${cls}" role="dialog" aria-modal="true">${html}</div>`;
        qMod.addEventListener("mousedown", (e) => e.target === qMod && qModClose());
        document.body.appendChild(qMod);
        const f = qMod.querySelector("input,select,textarea");
        f && f.focus();
        return qMod.firstChild;
      };
      const qPop = (x, y, html, fn) => {
        qPopClose();
        qPopEl = document.createElement("div");
        qPopEl.className = "qz-pop";
        qPopEl.innerHTML = html;
        document.body.appendChild(qPopEl);
        qPopEl.style.left = Math.max(8, Math.min(x, innerWidth - qPopEl.offsetWidth - 8)) + "px";
        qPopEl.style.top = Math.max(8, Math.min(y, innerHeight - qPopEl.offsetHeight - 8)) + "px";
        qPopEl.onclick = (e) => {
          const b = e.target.closest("[data-a]");
          if (b) (qPopClose(), fn(b.dataset.a));
        };
      };
      const qPB = (a, ic, t, cls = "") => `<button data-a="${a}"${cls ? ` class="${cls}"` : ""}>${I(ic)}${t}</button>`;
      document.addEventListener("click", (e) => qPopEl && !qPopEl.contains(e.target) && !e.qKeep && qPopClose());
      addEventListener("hashchange", () => (qModClose(), qPopClose()));
      addEventListener("keydown", (e) => e.key == "Escape" && (qMod ? qModClose() : qPopClose()));
      const qConfirm = (t, d, ok, fn) => {
        const m = qModal(`<div class="qz-mh"><b>${t}</b></div><div class="qz-mb mu">${d}</div><div class="qz-mf"><span></span><span class="row"><button class="btn s" data-x>Скасувати</button><button class="btn p s" data-ok>${ok}</button></span></div>`, "sm");
        m.onclick = (e) => (e.target.closest("[data-x]") ? qModClose() : e.target.closest("[data-ok]") && (qModClose(), fn()));
      };
      const qTypePick = (done) => {
        const m = qModal(`<div class="qz-mh"><b>Оберіть тип питання</b><button class="qz-ib" data-x title="Закрити">${I("x")}</button></div><div class="qz-mb"><div class="qz-types">${Object.entries(QT).map(([k, t]) => `<button data-t="${k}"><span class="qz-ti" style="--c:${t.c}">${I(t.i)}</span><span><b>${t.n}</b><span class="mu">${t.d}</span></span></button>`).join("")}</div></div>`);
        m.onclick = (e) => {
          if (e.target.closest("[data-x]")) return qModClose();
          const b = e.target.closest("[data-t]");
          b && (qModClose(), done(b.dataset.t));
        };
      };

      /* ----- перегляд питання очима студента ----- */
      const qPrev = (q, show) => {
        const okc = (c) => (show && c ? " ok" : "");
        let h = `<div class="qz-qt">${q.q || '<span class="mu">Текст питання…</span>'}</div>`;
        if (q.t == "mc")
          h += `<div class="mu sm">${q.multi ? "Оберіть усі правильні відповіді" : "Оберіть одну відповідь"}</div>` + (q.a || []).map((a) => `<label class="qz-op${okc(+a.f > 0)}"><input type="${q.multi ? "checkbox" : "radio"}" name="pv" disabled><span>${qx(a.t) || '<i class="mu">порожній варіант</i>'}</span></label>`).join("");
        else if (q.t == "tf") h += ["Правда", "Хибно"].map((t, i) => `<label class="qz-op${okc(q.tf == 1 - i)}"><input type="radio" name="pv" disabled><span>${t}</span></label>`).join("");
        else if (q.t == "sa") h += `<input class="inp" placeholder="Ваша відповідь" disabled>` + (show ? `<div class="qz-ans">Правильно: ${(q.sa || []).filter((a) => +a.f > 0).map((a) => qx(a.t)).join(" · ")}</div>` : "");
        else if (q.t == "num") h += `<input class="inp" placeholder="Введіть число" disabled>` + (show ? `<div class="qz-ans">Правильно: ${(q.nums || []).filter((a) => +a.f > 0).map((a) => qx(a.v) + (+a.tol ? " ± " + qx(a.tol) : "")).join(" · ")}</div>` : "");
        else if (q.t == "mt") {
          const rs = (q.pairs || []).map((p) => p.r).filter(Boolean);
          h += (q.pairs || []).map((p) => `<div class="qz-mt"><div>${qx(p.l) || "…"}</div><select class="inp" disabled><option>${show ? qx(p.r) : "Оберіть…"}</option>${rs.map((r) => `<option>${qx(r)}</option>`).join("")}</select></div>`).join("");
        } else if (q.t == "es") h += `<div class="tb"><button>B</button><button><i>I</i></button><button>•</button></div><textarea class="inp" rows="5" placeholder="Ваша відповідь…" disabled></textarea>` + (q.es && q.es.minw ? `<div class="mu sm" style="margin-top:6px">Мінімум слів: ${q.es.minw}</div>` : "") + (show ? '<div class="qz-ans" style="color:var(--mu);background:var(--sf2)">Оцінюється викладачем вручну</div>' : "");
        return h;
      };
      const qPrevModal = (q) => {
        let show = 0;
        const m = qModal("");
        const draw = () => {
          m.innerHTML = `<div class="qz-mh">${qTi(q.t)}<b>${qx(q.n)}</b><span class="tag">${q.p} бал.</span><button class="qz-ib" data-x title="Закрити">${I("x")}</button></div><div class="qz-mb">${qPrev(q, show)}</div><div class="qz-mf"><label class="row" style="gap:8px"><button class="sw${show ? " on" : ""}" data-s type="button"></button><span>Показати правильні відповіді</span></label><button class="btn s" data-x>Закрити</button></div>`;
        };
        draw();
        m.onclick = (e) => (e.target.closest("[data-x]") ? qModClose() : e.target.closest("[data-s]") && ((show ^= 1), draw()));
      };

      /* ----- заголовок сторінок тесту ----- */
      const QH = (on) =>
        `<div class="row wr"><a class="ib" href="#course" title="До курсу">${I("ch", 'i" style="transform:rotate(180deg)')}</a><div><h1 style="font-size:20px" id="qh1">${qx(QSET.name)}</h1><div class="mu sm">Фармакологія · Тема 1. Загальна фармакологія</div></div><span class="sp"></span><span class="tag w">${I("eyeoff")}Сховано від студентів</span></div><div class="tabs" style="margin:12px 0 14px"><a class="${on == "set" ? "on" : ""}" href="#quizset">Налаштування</a><a class="${on == "q" ? "on" : ""}" href="#quizq">Питання <span class="tag" id="qh2">${qCount()}</span></a><a href="#quiz">Попередній перегляд</a></div>`;

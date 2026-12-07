/* Сторінка #qbank — банки питань курсу (по одному на тест + створені вручну) */
      /* =====================================================================
         СТОРІНКА 3. Банки питань курсу
         Банк = корінь дерева категорій. Банк тесту створюється автоматично
         при першому додаванні питань у тест; інші банки — вручну.
         Питання додаються вручну в редакторі або імпортом (GIFT, Moodle XML, Google Форми).
         ===================================================================== */
      let QB_AC = null; /* знімає глобальні слухачі попереднього відвідування сторінки */
      R.qbank = {
        cr: ["Курси", "Фармація", "Фармакологія", "Банки питань"],
        h: () => `<div class="row wr"><a class="ib" href="#course" title="До курсу">${I("ch", 'i" style="transform:rotate(180deg)')}</a><div><h1>Банки питань</h1><div class="mu">Фармакологія · банки цього курсу: окремий для кожного тесту та створені вручну</div></div><span class="sp"></span><button class="btn" id="qbimp">${I("dl")}Імпорт</button><button class="btn p" id="qbnew">${I("plus")}Нове питання</button></div><div class="qb" style="margin-top:16px"><div class="card qb-cats" id="qbc"></div><div id="qbr"></div></div>`,
        i() {
          QB_AC && QB_AC.abort();
          QB_AC = new AbortController();
          const sg = { signal: QB_AC.signal };
          const PAGE = 10;
          let cat = qDefCat() || null, q = "", t = "", sort = "d", asc = false, pg = 0, pageIds = [];
          const sel = new Set(), collapsed = new Set();
          const cur = () => QCAT.find((c) => c.id == cat);
          /* ---- дерево: банки (корені) та їхні категорії ---- */
          const treeH = (p = null, d = 0) =>
            QCAT.filter((c) => c.p == p).map((c) => {
              const kids = QCAT.some((x) => x.p == c.id), open = !collapsed.has(c.id), root = !c.p,
                cnt = QBK.filter((x) => qCatIds(c.id, true).includes(x.cat)).length;
              return `<div class="qb-c${root ? " bk" : ""}${c.id == cat ? " on" : ""}" data-ci="${c.id}" style="--d:${d}" tabindex="0" role="button"><button class="tw${kids && open ? " op" : ""}" data-tw="${c.id}" title="${kids ? "Розгорнути/згорнути" : ""}">${kids ? I("ch") : ""}</button>${root ? `<span class="bi">${I(c.kind == "quiz" ? "quiz" : "fld")}</span>` : ""}<span class="nm" title="${qx(c.n)}">${qx(c.n)}</span>${root && c.kind == "quiz" ? '<span class="tag a">тест</span>' : ""}<span class="cnt">${cnt}</span><button class="qz-ib" data-nc="${c.id}" title="Нова підкатегорія">${I("plus")}</button></div>${kids && open ? treeH(c.id, d + 1) : ""}`;
            }).join("");
          const drawTree = () => {
            $("#qbc").innerHTML = `<div class="qb-ch"><b>Банки курсу</b><span class="sp"></span><button class="qz-ib" data-nb title="Новий банк">${I("plus")}</button></div>${treeH() || '<div class="mu sm" style="padding:8px">Банків ще немає</div>'}`;
          };
          /* ---- таблиця питань ---- */
          const drawList = () => {
            const c = cur();
            if (!c) {
              $("#qbr").innerHTML = `<div class="card qb-empty"><b>У курсі ще немає банків питань</b><span class="mu">Банк тесту створюється автоматично, коли ви додаєте питання до тесту. Інші банки створюйте вручну й наповнюйте імпортом або в редакторі.</span><div class="row"><button class="btn p" data-b2="nb">${I("plus")}Створити банк</button><button class="btn" data-b2="imp">${I("dl")}Імпорт</button></div></div>`;
              return;
            }
            const ids = qCatIds(cat, true), hasSub = QCAT.some((x) => x.p == cat), root = !c.p;
            let list = QBK.filter((x) => ids.includes(x.cat) && (!t || x.t == t) && (!q || (x.n + " " + qPlain(x.q)).toLowerCase().includes(q.toLowerCase())));
            const sortFn = { d: (a, b) => (a.m < b.m ? 1 : -1), n: (a, b) => a.n.localeCompare(b.n), p: (a, b) => a.p - b.p };
            list.sort(sortFn[sort] || sortFn.d);
            if (!asc) list.reverse();
            const total = list.length, start = pg * PAGE;
            list = list.slice(start, start + PAGE);
            pageIds = list.map((x) => x.id);
            const pages = Math.ceil(total / PAGE);
            const th = (k, l) => `<th><button class="${sort == k ? "on" : ""}" data-s="${k}">${l}${sort == k ? (asc ? " ↑" : " ↓") : ""}</button></th>`;
            const inQ = new Set(QZS.items.filter((i) => i.k == "q").map((i) => i.id));
            const bank = qBankOf(cat), note = root ? (c.kind == "quiz" ? "Створено автоматично при першому додаванні питань у тест" : "Створено вручну") : "Категорія банку «" + qx(bank.n) + "»";
            const emptyAll = !total && !q && !t;
            $("#qbr").innerHTML = `<div class="card"><div class="qb-hd"><b>${qx(qCatPath(cat))}</b><span class="mu sm">${note}</span><span class="sp"></span><button class="btn s" data-b2="ren">${I("edit")}Перейменувати</button><button class="btn s" data-b2="rm" style="color:var(--bad)">${I("trash")}Видалити ${root ? "банк" : "категорію"}</button></div><div class="qb-bar"><div class="inp row" style="flex:1;min-width:200px;max-width:360px"><span class="mu">${I("search")}</span><input data-q placeholder="Пошук" value="${qx(q)}" style="border:0;outline:0;background:none;flex:1;min-width:0"></div><select class="inp" data-t style="width:auto"><option value="">Усі типи</option>${Object.entries(QT).map(([k, v]) => `<option value="${k}"${k == t ? " selected" : ""}>${v.n}</option>`).join("")}</select><span class="sp"></span><span class="mu sm">${total} питань${hasSub ? " · включно з підкатегоріями" : ""}</span></div><div class="qb-sel${sel.size ? " on" : ""}"><b>Обрано: ${sel.size}</b><span class="sp"></span><button class="btn s" data-b="mv">Перемістити в категорію</button><button class="btn s" data-b="cp">Дублювати</button><button class="btn s" style="color:var(--bad)" data-b="del">${I("trash")}Видалити</button></div><div style="overflow:auto"><table class="qb-t"><thead><tr><th><input type="checkbox" class="qz-ck" data-ck="all" title="Вибрати всю сторінку" aria-label="Вибрати всю сторінку"></th>${th("n", "Назва")}${th("t", "Тип")}${th("p", "Бали")}${th("d", "Змінено")}<th>Статус</th><th></th></tr></thead><tbody>${list.length ? list.map((x) => `<tr data-id="${x.id}"><td><input type="checkbox" class="qz-ck" data-ck="${x.id}" ${sel.has(x.id) ? "checked" : ""} aria-label="${qx(x.n)}"></td><td class="nm"><b>${qx(x.n)}</b><span>${qx(qCatPath(x.cat))} · ${qx(qPlain(x.q).slice(0, 72))}…</span></td><td>${qTi(x.t)}<span class="mu sm" style="margin-left:6px">${QT[x.t].n}</span></td><td>${x.p}</td><td class="mu sm">${qDate(x.m)}</td><td>${x.st == "r" ? '<span class="tag ok">Готове</span>' : '<span class="tag">Чернетка</span>'}${inQ.has(x.id) ? '<span class="tag a" style="margin-left:4px">У тесті</span>' : ""}</td><td class="row" style="gap:4px;justify-content:flex-end"><button class="qz-ib" data-a="pv" title="Переглянути">${I("eye")}</button><button class="qz-ib" data-a="ed" title="Редагувати">${I("edit")}</button><button class="qz-ib" data-a="cp" title="Дублювати">${I("copy")}</button><button class="qz-ib dng" data-a="dl" title="Видалити">${I("trash")}</button></td></tr>`).join("") : emptyAll ? `<tr><td colspan="7" style="padding:36px"><div class="qb-empty"><b>У цьому ${root ? "банку" : "розділі"} ще немає питань</b><span class="mu">Створіть питання в редакторі або завантажте з файлу Moodle (GIFT, XML) чи з Google Форм.</span><div class="row"><button class="btn p" data-b2="nq">${I("plus")}Нове питання</button><button class="btn" data-b2="imp">${I("dl")}Імпорт</button></div></div></td></tr>` : `<tr><td colspan="7" class="mu" style="padding:36px;text-align:center">Питань не знайдено</td></tr>`}</tbody></table></div><div class="qb-pg"><span class="mu sm">${total ? start + 1 : 0}–${Math.min(start + PAGE, total)} з ${total}</span><div class="pn">${Array.from({ length: pages }, (_, i) => `<button${i == pg ? ' class="on"' : ""} data-pg="${i}">${i + 1}</button>`).join("")}</div></div></div>`;
          };
          const draw = () => (drawTree(), drawList());
          /* ---- модалки ---- */
          const catModal = (title, name, done) => {
            const m = qModal(`<div class="qz-mh"><b>${title}</b></div><div class="qz-mb"><label class="fl"><span>Назва</span><input class="inp" data-v value="${qx(name)}" maxlength="80"></label></div><div class="qz-mf"><span></span><span class="row"><button class="btn s" data-x>Скасувати</button><button class="btn p s" data-ok>Зберегти</button></span></div>`, "sm");
            const ok = () => { const v = m.querySelector("[data-v]").value.trim(); v && (qModClose(), done(v)); };
            m.querySelector("[data-v]").onkeydown = (e) => e.key == "Enter" && ok();
            m.onclick = (e) => (e.target.closest("[data-x]") ? qModClose() : e.target.closest("[data-ok]") && ok());
          };
          const mvModal = (ids) => {
            const m = qModal(`<div class="qz-mh"><b>Перемістити в категорію</b><button class="qz-ib" data-x style="border:0">${I("x")}</button></div><div class="qz-mb"><label class="fl"><span>Категорія або банк</span><select class="inp" data-c>${qCatOpts(cat)}</select></label></div><div class="qz-mf"><span></span><span class="row"><button class="btn s" data-x>Скасувати</button><button class="btn p s" data-ok>Перемістити</button></span></div>`, "sm");
            m.onclick = (e) => {
              if (e.target.closest("[data-x]")) return qModClose();
              if (e.target.closest("[data-ok]")) {
                const c = m.querySelector("[data-c]").value;
                ids.forEach((id) => { const x = QBK.find((x) => x.id == id); if (x) x.cat = c; });
                sel.clear(); qModClose(); draw(); toast("Переміщено: " + ids.length);
              }
            };
          };
          const newBank = () => catModal("Новий банк питань", "", (n) => { const b = qBankNew(n, "manual"); cat = b.id; pg = 0; draw(); toast("Створено банк «" + n + "»"); });
          const rename = (id) => { const c = QCAT.find((x) => x.id == id); c && catModal(c.p ? "Перейменувати категорію" : "Перейменувати банк", c.n, (n) => { c.n = n; draw(); }); };
          const removeCat = () => {
            const c = cur(); if (!c) return;
            const ids = qCatIds(cat, true), qs = QBK.filter((x) => ids.includes(x.cat)).map((x) => x.id);
            const used = QZS.items.filter((i) => (i.k == "q" && qs.includes(i.id)) || (i.k == "r" && ids.includes(i.cat))).length;
            qConfirm(c.p ? "Видалити категорію?" : "Видалити банк?", `«${qx(c.n)}»: буде видалено питань — ${qs.length}${used ? `; елементів тесту, що на них посилаються, — ${used} (їх буде прибрано з тесту)` : ""}. Дію не можна скасувати.`, "Видалити", () => {
              const parent = c.p;
              for (let i = QBK.length - 1; i >= 0; i--) qs.includes(QBK[i].id) && QBK.splice(i, 1);
              QZS.items = QZS.items.filter((i) => !((i.k == "q" && qs.includes(i.id)) || (i.k == "r" && ids.includes(i.cat))));
              for (let i = QCAT.length - 1; i >= 0; i--) ids.includes(QCAT[i].id) && QCAT.splice(i, 1);
              if (QSET.bank && !QCAT.some((x) => x.id == QSET.bank)) QSET.bank = null;
              qNorm(); sel.clear(); pg = 0;
              cat = parent || (qBanks()[0] || {}).id || null;
              draw();
            });
          };
          const newQ = () => { if (!cat) return toast("Спершу створіть банк питань"); qTypePick((tp) => ((QE = { t: tp, cat, back: "qbank" }), (location.hash = "qedit"))); };
          const imp = () => qImportModal({ cat: cat || undefined, onDone: (ids, tg) => { cat = tg; pg = 0; sel.clear(); draw(); } });
          /* ---- обробники ---- */
          $("#qbc").onclick = (e) => {
            const tw = e.target.closest("[data-tw]"), nc = e.target.closest("[data-nc]"), c = e.target.closest("[data-ci]");
            if (e.target.closest("[data-nb]")) return newBank();
            if (nc) return catModal("Нова підкатегорія", "", (n) => { const id = "cx" + ++qSeq; QCAT.push({ id, n, p: nc.dataset.nc }); collapsed.delete(nc.dataset.nc); cat = id; pg = 0; draw(); });
            if (tw) return (collapsed.has(tw.dataset.tw) ? collapsed.delete(tw.dataset.tw) : collapsed.add(tw.dataset.tw), draw());
            if (c) { cat = c.dataset.ci; pg = 0; sel.clear(); draw(); }
          };
          $("#qbc").ondblclick = (e) => { const r = e.target.closest("[data-ci]"); r && !e.target.closest("button") && rename(r.dataset.ci); };
          const mine = (e) => document.getElementById("qbr") && document.getElementById("qbr").contains(e.target) && document.getElementById("qbc");
          document.addEventListener("input", (e) => { if (mine(e) && e.target.dataset.q !== undefined) (q = e.target.value, pg = 0, drawList()); }, sg);
          document.addEventListener("change", (e) => {
            if (!mine(e)) return;
            if (e.target.dataset.t !== undefined) (t = e.target.value, pg = 0, drawList());
            const ck = e.target.dataset.ck;
            if (ck == "all") { e.target.checked ? pageIds.forEach((id) => sel.add(id)) : pageIds.forEach((id) => sel.delete(id)); drawList(); return; }
            if (ck) (e.target.checked ? sel.add(ck) : sel.delete(ck), drawList());
          }, sg);
          document.addEventListener("click", (e) => {
            if (!mine(e)) return;
            const b2 = e.target.closest("[data-b2]");
            if (b2) { const a = b2.dataset.b2; return a == "nb" ? newBank() : a == "imp" ? imp() : a == "ren" ? rename(cat) : a == "rm" ? removeCat() : a == "nq" ? newQ() : 0; }
            if (e.target.closest("[data-s]")) return ((sort = e.target.closest("[data-s]").dataset.s), (asc = e.target.closest("[data-s]").classList.contains("on") ? !asc : false), drawList());
            if (e.target.closest("[data-pg]")) return ((pg = +e.target.closest("[data-pg]").dataset.pg), drawList());
            const row = e.target.closest("tr[data-id]"), id = row && row.dataset.id, q2 = id && QBK.find((x) => x.id == id), a = e.target.closest("[data-a]") && e.target.closest("[data-a]").dataset.a;
            if (e.target.closest("[data-b]")) {
              const b = e.target.closest("[data-b]").dataset.b;
              if (!sel.size) return;
              if (b == "mv") return mvModal([...sel]);
              if (b == "cp") { const n = sel.size; sel.forEach((id) => { const s = QBK.find((x) => x.id == id); s && QBK.push({ ...JSON.parse(JSON.stringify(s)), id: "q" + ++qSeq, n: s.n + " (копія)", st: "d" }); }); sel.clear(); drawList(); toast("Дубліковано: " + n); return; }
              if (b == "del") return qConfirm("Видалити питання?", `Буде видалено ${sel.size} питань. Якщо вони в тесті — також будуть прибрані.`, "Видалити", () => { sel.forEach((id) => { const i = QBK.findIndex((x) => x.id == id); i >= 0 && QBK.splice(i, 1); QZS.items = QZS.items.filter((i) => i.k != "q" || i.id != id); }); sel.clear(); qNorm(); draw(); });
              return;
            }
            if (!q2 || !a) return;
            if (a == "pv") return qPrevModal(q2);
            if (a == "ed") return ((QE = { id: q2.id, cat: q2.cat, back: "qbank" }), (location.hash = "qedit"));
            if (a == "cp") { QBK.push({ ...JSON.parse(JSON.stringify(q2)), id: "q" + ++qSeq, n: q2.n + " (копія)", st: "d" }); drawList(); toast("Дубліковано"); }
            if (a == "dl") return qConfirm("Видалити питання?", qx(q2.n) + " — видалення не можна скасувати.", "Видалити", () => { const i = QBK.findIndex((x) => x.id == q2.id); i >= 0 && QBK.splice(i, 1); QZS.items = QZS.items.filter((i) => i.k != "q" || i.id != q2.id); qNorm(); draw(); });
          }, sg);
          document.getElementById("qbnew").onclick = newQ;
          document.getElementById("qbimp").onclick = imp;
          draw();
        },
      };

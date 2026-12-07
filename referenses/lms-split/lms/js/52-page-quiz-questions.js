/* Сторінка #quizq — питання тесту */
      /* =====================================================================
         СТОРІНКА 2. Питання тесту (додавання, порядок, бали)
         ===================================================================== */
      const qNorm = () => {
        const map = new Map();
        let n = 0;
        QZS.items.forEach((it) => map.has(it.page) || map.set(it.page, ++n));
        QZS.items.forEach((it) => (it.page = map.get(it.page)));
      };
      const qIns = (page, items) => {
        let at = QZS.items.length;
        for (let i = QZS.items.length - 1; i >= 0; i--) if (QZS.items[i].page <= page) (at = i + 1), (i = -1);
        items.forEach((it) => (it.page = page));
        QZS.items.splice(at, 0, ...items);
        qNorm();
      };
      const qMoveTo = (uid, tuid, after) => {
        const a = QZS.items,
          i = a.findIndex((x) => x.uid == uid),
          [it] = a.splice(i, 1),
          t = a.findIndex((x) => x.uid == tuid);
        it.page = a[t].page;
        a.splice(after ? t + 1 : t, 0, it);
        qNorm();
      };
      /* вибір питань із банку (модалка) */
      const qBankPicker = (exclude, onDone) => {
        let cat = qDefCat(), rec = 1, q = "", t = "";
        const pick = new Set();
        const m = qModal(`<div class="qz-mh"><b>Додати з банку питань</b><button class="qz-ib" data-x title="Закрити">${I("x")}</button></div><div class="qz-mb"><div class="qz-tb"><select class="inp" data-c style="width:auto;max-width:260px">${qCatOpts(cat)}</select><label class="row" style="gap:6px"><button class="sw on" type="button" data-rec></button><span class="sm">з підкатегоріями</span></label><input class="inp" data-q placeholder="Пошук" style="width:180px"><select class="inp" data-t style="width:auto"><option value="">Усі типи</option>${Object.entries(QT).map(([k, v]) => `<option value="${k}">${v.n}</option>`).join("")}</select></div><div class="qz-pl" data-l></div></div><div class="qz-mf"><span class="mu" data-n></span><span class="row"><button class="btn s" data-x>Скасувати</button><button class="btn p s" data-ok disabled>Додати вибрані</button></span></div>`, "lg");
        const $m = (s) => m.querySelector(s);
        const draw = () => {
          const ids = qCatIds(cat, rec),
            l = QBK.filter((x) => x.st == "r" && ids.includes(x.cat) && (!t || x.t == t) && (!q || (x.n + " " + qPlain(x.q)).toLowerCase().includes(q.toLowerCase())));
          $m("[data-l]").innerHTML = l.length
            ? l.map((x) => { const dis = exclude.has(x.id); return `<div class="qz-r${dis ? " dis" : ""}" data-id="${x.id}"><input type="checkbox" class="qz-ck" ${pick.has(x.id) ? "checked" : ""} ${dis ? "disabled" : ""} aria-label="${qx(x.n)}">${qTi(x.t)}<div class="m"><b>${qx(x.n)}</b><span class="mu">${qx(qPlain(x.q))}</span></div>${dis ? '<span class="tag">Уже в тесті</span>' : `<span class="mu sm">${qx(qCatName(x.cat))}</span>`}<span class="tag">${x.p} бал.</span></div>`; }).join("")
            : '<div class="mu" style="padding:30px;text-align:center">У цій категорії немає готових питань</div>';
          $m("[data-n]").textContent = pick.size ? "Обрано: " + pick.size : "Оберіть питання";
          $m("[data-ok]").disabled = !pick.size;
        };
        draw();
        m.addEventListener("input", (e) => {
          if (e.target.matches("[data-q]")) q = e.target.value;
          if (e.target.matches("[data-c]")) cat = e.target.value;
          if (e.target.matches("[data-t]")) t = e.target.value;
          draw();
        });
        m.addEventListener("change", (e) => {
          const r = e.target.closest(".qz-r");
          if (r && e.target.matches(".qz-ck")) (e.target.checked ? pick.add(r.dataset.id) : pick.delete(r.dataset.id), draw());
        });
        m.onclick = (e) => {
          if (e.target.closest("[data-x]")) return qModClose();
          if (e.target.closest("[data-rec]")) return ((rec ^= 1), e.target.closest("[data-rec]").classList.toggle("on", !!rec), draw());
          const r = e.target.closest(".qz-r");
          if (r && !r.classList.contains("dis") && !e.target.matches(".qz-ck")) return (pick.has(r.dataset.id) ? pick.delete(r.dataset.id) : pick.add(r.dataset.id), draw());
          if (e.target.closest("[data-ok]") && pick.size) (qModClose(), onDone([...pick]));
        };
      };
      /* випадкове питання (модалка) */
      const qRandModal = (it, onDone) => {
        const S = it || { cat: "c3", n: 1, inc: 1, mark: 1 };
        const m = qModal(`<div class="qz-mh"><b>${it ? "Випадкові питання" : "Додати випадкове питання"}</b><button class="qz-ib" data-x title="Закрити">${I("x")}</button></div><div class="qz-mb"><div class="fg"><label class="fl w"><span>Категорія</span><select class="inp" data-c>${qCatOpts(S.cat)}</select></label><div class="w"><div class="fr"><span>Включно з підкатегоріями</span><button class="sw${S.inc ? " on" : ""}" type="button" data-inc></button></div></div><label class="fl"><span>Кількість питань</span><input class="inp" type="number" min="1" max="20" data-n value="${S.n}"></label><label class="fl"><span>Бал за кожне</span><input class="inp" type="number" min="0" step="0.5" data-mk value="${S.mark}"></label></div><div class="qz-hint" style="margin-top:12px" data-av></div></div><div class="qz-mf"><span></span><span class="row"><button class="btn s" data-x>Скасувати</button><button class="btn p s" data-ok>${it ? "Зберегти" : "Додати"}</button></span></div>`, "sm");
        const $m = (s) => m.querySelector(s);
        let inc = S.inc;
        const av = () => {
          const a = qAvail($m("[data-c]").value, inc), n = +$m("[data-n]").value || 1;
          $m("[data-av]").innerHTML = `Готових питань у категорії: <b>${a}</b>` + (a < n ? ` <span style="color:var(--warn)">— менше за потрібну кількість, студенти отримають менше питань або однакові</span>` : "");
        };
        av();
        m.addEventListener("input", av);
        m.onclick = (e) => {
          if (e.target.closest("[data-x]")) return qModClose();
          if (e.target.closest("[data-inc]")) return ((inc ^= 1), e.target.closest("[data-inc]").classList.toggle("on", !!inc), av());
          if (e.target.closest("[data-ok]")) {
            const v = { cat: $m("[data-c]").value, n: Math.max(1, Math.min(20, +$m("[data-n]").value || 1)), inc, mark: Math.max(0, +$m("[data-mk]").value || 0) };
            qModClose();
            onDone(v);
          }
        };
      };

      R.quizq = {
        cr: ["Курси", "Фармація", "Фармакологія", "Тест до теми 1", "Питання"],
        h: () => `${QH("q")}<div class="card qz-sum" id="qzs"></div><div id="qzb"></div><div id="qzl"><div id="qzp"></div><div class="qz-dl" id="qzd"></div></div>`,
        i() {
          let sel = false;
          const picked = new Set();
          const sum = () => {
            $("#qzc").textContent = qCount();
            $("#qzm").textContent = qMarks();
            $("#qh2").textContent = qCount();
          };
          const head = () => {
            $("#qzs").innerHTML = `<div><b id="qzc">${qCount()}</b><div class="mu">питань</div></div><div><b id="qzm">${qMarks()}</b><div class="mu">сума балів</div></div><label class="row" style="gap:8px"><span class="mu">Максимальна оцінка</span><input class="inp" type="number" min="1" id="qmax" value="${QSET.max}"></label><span class="sp"></span><label class="row" style="gap:8px"><button class="sw${QSET.shuffleQ ? " on" : ""}" id="qshf" type="button"></button><span>Перемішувати питання</span></label><span class="row" style="gap:6px"><span class="mu">На сторінці</span><select class="inp" id="qper" style="width:auto">${qOpt([["1", "1"], ["2", "2"], ["3", "3"], ["5", "5"], ["10", "10"], ["0", "Усі"]], QSET.per)}</select><button class="btn s" id="qrep">Змінити</button></span><button class="btn s" id="qsl">${sel ? "Готово" : "Вибрати кілька"}</button>`;
            $("#qzb").innerHTML = sel ? `<div class="card cb row" style="margin-bottom:14px;gap:10px"><b>Обрано: ${picked.size}</b><span class="sp"></span><button class="btn s" data-b="mk" ${picked.size ? "" : "disabled"}>Змінити бал</button><button class="btn s" data-b="del" ${picked.size ? "" : "disabled"} style="color:var(--bad)">${I("trash")}Видалити</button></div>` : "";
          };
          const draw = (focus) => {
            let n = 0;
            const pages = [...new Set(QZS.items.map((i) => i.page))].sort((a, b) => a - b);
            $("#qzp").innerHTML = pages
              .map((pg, pi) => {
                const its = QZS.items.filter((i) => i.page == pg);
                return `<div class="card qz-pg" data-pg="${pg}"><div class="ch"><h2>Сторінка ${pg}</h2><span class="sp"></span>${pi < pages.length - 1 ? `<button class="btn s" data-a="merge" data-pg="${pg}" title="Об'єднати зі наступною сторінкою">Об'єднати з наступною</button>` : ""}</div>${its
                  .map((it) => {
                    const idx = it.k == "r" ? (it.n > 1 ? `${n + 1}–${n + it.n}` : n + 1) : n + 1;
                    n += it.k == "r" ? it.n : 1;
                    const cb = sel ? `<input type="checkbox" class="qz-ck" data-a="pick" ${picked.has(it.uid) ? "checked" : ""} aria-label="Вибрати питання ${idx}">` : "";
                    let body;
                    if (it.k == "r") {
                      const av = qAvail(it.cat, it.inc);
                      body = `<span class="qz-ti" style="--c:#64748b">${I("shuffle")}</span><div class="m"><b>Випадкове питання · ${it.n} шт.</b><span class="mu">Категорія: ${qx(qCatName(it.cat))}${it.inc ? " (з підкатегоріями)" : ""} · у банку: ${av}${av < it.n ? " — недостатньо!" : ""}</span></div>`;
                    } else {
                      const q = qn(it.id);
                      body = `${qTi(q.t)}<div class="m"><b>${qx(q.n)}</b><span class="mu">${qx(qPlain(q.q))}</span></div>`;
                    }
                    return `<div class="qz-r" data-u="${it.uid}"><button class="qz-h" title="Перетягніть або натискайте ↑ ↓" aria-label="Перемістити питання ${idx}">${I("grip")}</button>${cb}<span class="qz-n">${idx}</span>${body}<label class="qz-mk"><input type="number" min="0" step="0.5" value="${it.mark}" data-a="mark" aria-label="Бал за питання ${idx}"></label><button class="qz-ib" data-a="prev" title="Переглянути">${I("eye")}</button><button class="qz-ib" data-a="edit" title="Редагувати">${I("edit")}</button><button class="qz-ib dng" data-a="del" title="Прибрати з тесту">${I("trash")}</button></div>`;
                  })
                  .join("")}<div class="qz-add"><button class="btn s" data-a="add" data-pg="${pg}">${I("plus")}Додати ▾</button><span class="mu sm">${its.reduce((a, i) => a + (i.k == "r" ? i.n : 1), 0)} пит. · ${its.reduce((a, i) => a + i.mark * (i.k == "r" ? i.n : 1), 0)} балів</span></div></div>`;
              })
              .join("") + `<div class="row" style="justify-content:center;margin:4px 0 18px"><button class="btn s" data-a="add" data-pg="${(pages[pages.length - 1] || 0) + 1}">${I("plus")}Додати на нову сторінку ▾</button></div>`;
            focus && ($(`[data-u="${focus}"] .qz-h`) || { focus() {} }).focus();
            sum();
          };
          const full = () => (head(), draw());
          const addMenu = (e, pg) => {
            e.qKeep = true;
            const r = e.target.closest("button").getBoundingClientRect();
            qPop(r.left, r.bottom + 4, qPB("new", "plus", "Нове питання") + qPB("bank", "book", "З банку питань") + qPB("imp", "dl", "Імпорт з файлу…") + qPB("rand", "shuffle", "Випадкове питання"), (a) => {
              if (a == "new") qTypePick((t) => ((QE = { t, cat: qQuizCat(), back: "quizq", addTo: { page: pg } }), (location.hash = "qedit")));
              else if (a == "imp")
                qImportModal({ quiz: true, onDone: (ids) => {
                  const ok = ids.filter((id) => qn(id).st == "r");
                  ok.length && qIns(pg, ok.map((id) => qItem({ k: "q", id, mark: qn(id).p })));
                  full();
                  toast(`Імпортовано ${ids.length}, додано до тесту: ${ok.length}` + (ids.length > ok.length ? " (чернетки лишились у банку)" : ""));
                } });
              else if (a == "bank")
                qBankPicker(new Set(QZS.items.filter((i) => i.k == "q").map((i) => i.id)), (ids) => {
                  qIns(pg, ids.map((id) => qItem({ k: "q", id, mark: qn(id).p })));
                  full();
                  toast("Додано питань: " + ids.length);
                });
              else qRandModal(null, (v) => (qIns(pg, [qItem({ k: "r", ...v })]), full(), toast("Додано випадкове питання")));
            });
          };
          const del = (uids) => {
            QZS.items = QZS.items.filter((i) => !uids.includes(i.uid));
            uids.forEach((u) => picked.delete(u));
            qNorm();
            full();
          };
          $("#qzp").addEventListener("click", (e) => {
            const b = e.target.closest("[data-a]");
            if (!b) return;
            const row = b.closest(".qz-r"),
              uid = row && row.dataset.u,
              it = uid && QZS.items.find((i) => i.uid == uid),
              a = b.dataset.a;
            if (a == "add") return addMenu(e, +b.dataset.pg);
            if (a == "merge") {
              const pg = +b.dataset.pg;
              QZS.items.forEach((i) => i.page > pg && (i.page = i.page - 1));
              QZS.items.forEach((i) => i.page == pg + 0 && 0);
              return (qNorm(), full());
            }
            if (!it) return;
            if (a == "del") return (del([uid]), toast("Питання прибрано з тесту"));
            if (a == "prev") return it.k == "r" ? toast("Кожен студент отримає випадкове питання з категорії «" + qCatName(it.cat) + "»") : qPrevModal(qn(it.id));
            if (a == "edit") return it.k == "r" ? qRandModal(it, (v) => (Object.assign(it, v), full())) : ((QE = { id: it.id, back: "quizq" }), (location.hash = "qedit"));
          });
          $("#qzp").addEventListener("change", (e) => {
            const row = e.target.closest(".qz-r");
            if (!row) return;
            const it = QZS.items.find((i) => i.uid == row.dataset.u);
            if (e.target.dataset.a == "mark") return ((it.mark = Math.max(0, +e.target.value || 0)), draw(), sum());
            if (e.target.dataset.a == "pick") (e.target.checked ? picked.add(it.uid) : picked.delete(it.uid), head());
          });
          /* перетягування: лінія-індикатор абсолютна, макет не зсувається */
          let drag = null, drop = null;
          const L = $("#qzl"), line = $("#qzd");
          L.addEventListener("mousedown", (e) => { const h = e.target.closest(".qz-h"); h && (h.closest(".qz-r").draggable = true); });
          L.addEventListener("dragstart", (e) => {
            const r = e.target.closest(".qz-r");
            if (!r || !r.draggable) return;
            drag = r.dataset.u;
            r.classList.add("drg");
            e.dataTransfer && ((e.dataTransfer.effectAllowed = "move"), e.dataTransfer.setData("text/plain", drag));
          });
          L.addEventListener("dragover", (e) => {
            if (!drag) return;
            const r = e.target.closest(".qz-r");
            if (!r || r.dataset.u == drag) return;
            e.preventDefault();
            const b = r.getBoundingClientRect(), lb = L.getBoundingClientRect(), after = e.clientY > b.top + b.height / 2;
            drop = { u: r.dataset.u, after };
            line.style.display = "block";
            line.style.top = (after ? b.bottom : b.top) - lb.top - 1 + "px";
          });
          const end = () => { drag = drop = null; line.style.display = "none"; $$(".qz-r.drg").forEach((r) => ((r.draggable = false), r.classList.remove("drg"))); };
          L.addEventListener("dragend", end);
          L.addEventListener("drop", (e) => { e.preventDefault(); if (drag && drop) (qMoveTo(drag, drop.u, drop.after), full()); end(); });
          L.addEventListener("keydown", (e) => {
            const h = e.target.closest(".qz-h");
            if (!h || !["ArrowUp", "ArrowDown"].includes(e.key)) return;
            e.preventDefault();
            const uid = h.closest(".qz-r").dataset.u, i = QZS.items.findIndex((x) => x.uid == uid), j = i + (e.key == "ArrowUp" ? -1 : 1);
            if (j < 0 || j >= QZS.items.length) return;
            qMoveTo(uid, QZS.items[j].uid, e.key == "ArrowDown");
            draw(uid);
          });
          $("#qzs").addEventListener("click", (e) => {
            if (e.target.closest("#qsl")) return ((sel = !sel), picked.clear(), full());
            if (e.target.closest("#qshf")) return ((QSET.shuffleQ ^= 1), e.target.closest("#qshf").classList.toggle("on", !!QSET.shuffleQ));
            if (e.target.closest("#qrep")) {
              QSET.per = $("#qper").value;
              const per = +QSET.per || 9999;
              QZS.items.forEach((it, k) => (it.page = Math.floor(k / per) + 1));
              full();
              toast("Сторінки перерозподілено");
            }
          });
          $("#qzs").addEventListener("change", (e) => e.target.id == "qmax" && ((QSET.max = Math.max(1, +e.target.value || 1)), toast("Максимальну оцінку збережено")));
          $("#qzb").addEventListener("click", (e) => {
            const b = e.target.closest("[data-b]");
            if (!b || !picked.size) return;
            if (b.dataset.b == "del") return qConfirm("Прибрати вибрані питання?", `З тесту буде прибрано питань: ${picked.size}. У банку вони залишаться.`, "Прибрати", () => del([...picked]));
            const m = qModal(`<div class="qz-mh"><b>Змінити бал для вибраних</b></div><div class="qz-mb"><label class="fl"><span>Новий бал</span><input class="inp" type="number" min="0" step="0.5" value="1" data-v></label></div><div class="qz-mf"><span></span><span class="row"><button class="btn s" data-x>Скасувати</button><button class="btn p s" data-ok>Застосувати</button></span></div>`, "sm");
            m.onclick = (ev) => {
              if (ev.target.closest("[data-x]")) return qModClose();
              if (ev.target.closest("[data-ok]")) { const v = Math.max(0, +m.querySelector("[data-v]").value || 0); QZS.items.forEach((i) => picked.has(i.uid) && (i.mark = v)); qModClose(); full(); }
            };
          });
          full();
        },
      };

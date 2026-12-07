/* Сторінка #qedit — редактор питання */
      /* =====================================================================
         СТОРІНКА 4. Редактор питання
         ===================================================================== */
      R.qedit = {
        cr: ["Курси", "Фармація", "Фармакологія", "Редактор питання"],
        h: () => {
          const ctx = QE || {},
            isNew = !ctx.id,
            q = ctx.id ? QBK.find((x) => x.id == ctx.id) : null,
            tp = ctx.t || (q && q.t) || "mc",
            tt = QT[tp];
          const defQ = {
            id: null, t: tp, n: "", q: "", cat: ctx.cat || qDefCat(), p: tt ? (tp == "es" ? 5 : tp == "mt" ? 4 : tp == "num" ? 2 : 1) : 1,
            st: "d", u: 0, au: 0, m: qToday(), gen: "", tags: "",
            multi: 0, shuf: 1, a: [{ t: "", f: 100 }, { t: "", f: 0 }, { t: "", f: 0 }, { t: "", f: 0 }],
            tf: 1, sa: [{ t: "", f: 100 }], cs: 0, nums: [{ v: "", tol: "0", f: 100 }],
            pairs: [{ l: "", r: "" }, { l: "", r: "" }, { l: "", r: "" }],
            es: { fmt: "html", req: 1, minw: 0, info: "" },
          };
          return `<div class="row wr"><a class="ib" href="#${ctx.back || "qbank"}" title="Назад">${I("ch", 'i" style="transform:rotate(180deg)')}</a><div><h1 style="font-size:20px">${isNew ? "Нове питання · " + tt.n : "Редагування: " + qx(q ? q.n : "")}</h1><div class="mu sm">Фармакологія · ${tt.d}</div></div><span class="sp"></span>${I(tt.i, `i" style="--c:${tt.c};width:28px;height:28px`)}</div><div class="qe" style="margin-top:14px"><div id="qef"></div><div class="qe-pv card" id="qepv"><div class="ch"><h2>Попередній перегляд</h2><label class="row" style="gap:6px;font-size:13px"><button class="sw" type="button" id="qesh"></button><span>Показати відповіді</span></label></div><div class="cb" id="qepvc"></div></div></div>`;
          void defQ;
        },
        i() {
          const ctx = QE || {},
            isNew = !ctx.id,
            tp = ctx.t || (ctx.id && (QBK.find((x) => x.id == ctx.id) || {}).t) || "mc",
            existing = ctx.id && QBK.find((x) => x.id == ctx.id),
            tt = QT[tp];
          const D = existing ? JSON.parse(JSON.stringify(existing)) : { id: null, t: tp, n: "", q: "", cat: ctx.cat || qDefCat(), p: tp == "es" ? 5 : tp == "mt" ? 4 : tp == "num" ? 2 : 1, st: "d", u: 0, au: 0, m: qToday(), gen: "", tags: "", multi: 0, shuf: 1, a: [{ t: "", f: 100 }, { t: "", f: 0 }, { t: "", f: 0 }, { t: "", f: 0 }], tf: 1, sa: [{ t: "", f: 100 }], cs: 0, nums: [{ v: "", tol: "0", f: 100 }], pairs: [{ l: "", r: "" }, { l: "", r: "" }, { l: "", r: "" }], es: { fmt: "html", req: 1, minw: 0, info: "" } };
          D.t = tp;
          const ansH = () => {
              if (tp == "mc")
                return `<div class="ch"><h2>Варіанти відповідей</h2><label class="row" style="gap:8px"><button class="sw${D.multi ? " on" : ""}" type="button" data-sw="multi"></button><span class="sm">Кілька правильних відповідей</span></label><label class="row" style="gap:8px"><button class="sw${D.shuf ? " on" : ""}" type="button" data-sw="shuf" style="margin-left:12px"></button><span class="sm">Перемішувати варіанти</span></label></div><div class="cb" id="qea">${D.a.map((a, i) => `<div class="qe-a" data-ai="${i}"><input class="inp" placeholder="Варіант ${i + 1}" data-at="${i}" value="${qx(a.t)}"><select class="inp" data-af="${i}" title="Оцінка">${qFrOpts(a.f)}</select><button class="qz-ib dng" data-adl="${i}" title="Видалити">${I("trash")}</button><div class="full"><input class="inp" placeholder="Відгук (необов'язково)"></div></div>`).join("")}<button class="btn s" id="qeaa" style="margin-top:8px">${I("plus")}Додати варіант</button>`;
              if (tp == "tf")
                return `<div class="ch"><h2>Правильна відповідь</h2></div><div class="cb"><label class="fl"><select class="inp" data-k="tf"><option value="1" ${D.tf == 1 ? "selected" : ""}>Правда</option><option value="0" ${D.tf == 0 ? "selected" : ""}>Хибно</option></select></label></div>`;
              if (tp == "sa")
                return `<div class="ch"><h2>Прийнятні відповіді</h2><label class="row" style="gap:8px"><button class="sw${D.cs ? " on" : ""}" type="button" data-sw="cs"></button><span class="sm">Враховувати регістр</span></label></div><div class="cb" id="qea">${D.sa.map((a, i) => `<div class="qe-a" data-ai="${i}"><input class="inp" placeholder="Відповідь ${i + 1}" data-at="${i}" value="${qx(a.t)}"><select class="inp" data-af="${i}">${qFrOpts(a.f)}</select><button class="qz-ib dng" data-adl="${i}">${I("trash")}</button></div>`).join("")}<button class="btn s" id="qeaa">${I("plus")}Додати варіант</button>`;
              if (tp == "num")
                return `<div class="ch"><h2>Числові відповіді</h2></div><div class="cb" id="qea">${D.nums.map((a, i) => `<div class="qe-a" data-ai="${i}"><label class="fl"><span>Значення</span><input class="inp" type="number" step="any" data-at="${i}" value="${qx(a.v)}"></label><label class="fl"><span>Похибка ±</span><input class="inp" type="number" min="0" step="any" data-tol="${i}" value="${qx(a.tol)}"></label><select class="inp" data-af="${i}">${qFrOpts(a.f)}</select><button class="qz-ib dng" data-adl="${i}">${I("trash")}</button></div>`).join("")}<button class="btn s" id="qeaa">${I("plus")}Додати числову відповідь</button>`;
              if (tp == "mt")
                return `<div class="ch"><h2>Пари відповідностей</h2><label class="row" style="gap:8px"><button class="sw${D.shuf ? " on" : ""}" type="button" data-sw="shuf"></button><span class="sm">Перемішувати праву колонку</span></label></div><div class="cb" id="qea">${D.pairs.map((a, i) => `<div class="qe-a" data-ai="${i}" style="grid-template-columns:1fr 1fr 28px;"><input class="inp" placeholder="Ліва частина" data-pl="${i}" value="${qx(a.l)}"><input class="inp" placeholder="Права частина" data-pr="${i}" value="${qx(a.r)}"><button class="qz-ib dng" data-adl="${i}">${I("trash")}</button></div>`).join("")}<button class="btn s" id="qeaa">${I("plus")}Додати пару</button>`;
              if (tp == "es")
                return `<div class="ch"><h2>Налаштування есе</h2></div><div class="cb fg"><label class="fl"><span>Формат відповіді</span><select class="inp" data-k="es.fmt"><option value="html" ${D.es.fmt == "html" ? "selected" : ""}>HTML-редактор</option><option value="plain" ${D.es.fmt == "plain" ? "selected" : ""}>Звичайний текст</option></select></label><label class="fl"><span>Мінімальна кількість слів</span><input class="inp" type="number" min="0" data-k="es.minw" value="${D.es.minw}"></label><div class="w"><div class="fr"><span>Обов'язкова відповідь</span><button class="sw${D.es.req ? " on" : ""}" type="button" data-sw="es.req"></button></div></div><label class="fl w"><span>Порада для перевіряючого</span><textarea class="inp" rows="2" data-k="es.info">${qx(D.es.info)}</textarea></label></div>`;
              return "";
            };
            /* попередній перегляд очима студента (#qepvc) */
            const pv = () => {
              const box = document.getElementById("qepvc");
              if (!box) return;
              const sh = document.getElementById("qesh");
              box.innerHTML = qPrev({ ...D, t: tp }, !!(sh && sh.classList.contains("on")));
            };
            /* перевірка перед збереженням як «Готове» */
            const validate = () => {
              const e = [];
              if (!String(D.n).trim()) e.push("Вкажіть назву питання");
              if (!qPlain(D.q)) e.push("Введіть текст питання");
              if (D.p === "" || !(+D.p >= 0)) e.push("Вкажіть бал за питання (число від 0)");
              if (tp == "mc") {
                const f = D.a.filter((a) => a.t.trim());
                if (f.length < 2) e.push("Потрібно щонайменше два заповнені варіанти відповіді");
                if (!f.some((a) => +a.f > 0)) e.push("Позначте принаймні одну правильну відповідь (оцінка більше 0%)");
              }
              if (tp == "sa" && !D.sa.some((a) => a.t.trim() && +a.f > 0)) e.push("Додайте принаймні одну прийнятну відповідь");
              if (tp == "num" && !D.nums.some((a) => String(a.v).trim() !== "" && !isNaN(+a.v) && +a.f > 0)) e.push("Вкажіть принаймні одне числове значення");
              if (tp == "mt" && D.pairs.filter((x) => x.l.trim() && x.r.trim()).length < 2) e.push("Потрібно щонайменше дві повні пари відповідностей");
              return e;
            };
            const drawAns = () => { const c = document.getElementById("qef2"); if (c) { c.innerHTML = ansH(); pv(); } };
            const drawF = () => {
            let ans = ansH();
            $("#qef").innerHTML = `<div class="card"><div class="ch"><h2>Питання</h2><span class="tag" style="--c:${tt.c};background:color-mix(in srgb,var(--c) 15%,var(--sf));color:var(--c)">${tt.n}</span></div><div class="cb fg"><label class="fl w"><span>Назва питання <span class="mu">(тільки у банку, студентам не видно)</span></span><input class="inp" data-k="n" value="${qx(D.n)}"></label><label class="fl w"><span>Текст питання</span><div class="tb"><button type="button">B</button><button type="button"><i>I</i></button><button type="button">${I("link", 'i" style="width:14px')}</button></div><textarea class="inp" rows="3" data-k="q">${qx(D.q)}</textarea></label></div></div><div class="card" id="qef2">${ans}</div><div class="card"><div class="ch"><h2>Метадані</h2></div><div class="cb fg"><label class="fl"><span>Категорія</span><select class="inp" data-k="cat">${qCatOpts(D.cat, ctx.addTo && qQuizCat() == "__quiz")}</select></label><label class="fl"><span>Бал за питання</span><input class="inp" type="number" min="0" step="0.5" data-k="p" value="${D.p}"></label><label class="fl"><span>Статус</span><select class="inp" data-k="st"><option value="r" ${D.st == "r" ? "selected" : ""}>Готове</option><option value="d" ${D.st == "d" ? "selected" : ""}>Чернетка</option></select></label><label class="fl w"><span>Теги (через кому)</span><input class="inp" data-k="tags" value="${qx(D.tags)}" placeholder="анатомія, тема 1"></label><label class="fl w"><span>Загальний відгук</span><textarea class="inp" rows="2" data-k="gen">${qx(D.gen)}</textarea></label></div></div><div class="qe-bar" id="qebar"><span id="qeerr"></span><span class="sp"></span><button class="btn s" data-a="draft">Зберегти як чернетку</button><button class="btn p" data-a="save">Зберегти та додати до банку</button></div>`;
            pv();
          };
          drawF();
          const ev2 = (k, v) => {
              const p = k.split(".");
              if (p.length == 2) D[p[0]][p[1]] = v;
              else D[k] = v;
              pv();
            };
            $("#qef").addEventListener("input", (e) => {
              const k = e.target.dataset.k;
              if (k) ev2(k, e.target.value);
              const ai = e.target.dataset.at;
              if (ai !== undefined) { const col = tp == "num" ? D.nums : tp == "sa" ? D.sa : D.a; col[ai].t = e.target.value; pv(); }
              const tol = e.target.dataset.tol;
              if (tol !== undefined) { D.nums[tol].tol = e.target.value; pv(); }
              const pl = e.target.dataset.pl;
              if (pl !== undefined) { D.pairs[pl].l = e.target.value; pv(); }
              const pr = e.target.dataset.pr;
              if (pr !== undefined) { D.pairs[pr].r = e.target.value; pv(); }
            });
            $("#qef").addEventListener("change", (e) => {
              const k = e.target.dataset.k;
              if (k) ev2(k, e.target.value);
              const af = e.target.dataset.af;
              if (af !== undefined) { const col = tp == "num" ? D.nums : tp == "sa" ? D.sa : D.a; col[af].f = +e.target.value; pv(); }
            });
            $("#qef").addEventListener("click", (e) => {
              const sw = e.target.closest("[data-sw]"), adl = e.target.closest("[data-adl]"), aa = e.target.closest("#qeaa");
              if (sw) { const k = sw.dataset.sw.split("."); if (k.length == 2) D[k[0]][k[1]] ^= 1, sw.classList.toggle("on", !!D[k[0]][k[1]]); else D[k[0]] ^= 1, sw.classList.toggle("on", !!D[k[0]]); pv(); }
              if (adl) { const i = +adl.dataset.adl; if (tp == "mc") D.a.splice(i, 1); else if (tp == "sa") D.sa.splice(i, 1); else if (tp == "num") D.nums.splice(i, 1); else if (tp == "mt") D.pairs.splice(i, 1); drawAns(); return; }
              if (aa) { if (tp == "mc") D.a.push({ t: "", f: 0 }); else if (tp == "sa") D.sa.push({ t: "", f: 0 }); else if (tp == "num") D.nums.push({ v: "", tol: "0", f: 100 }); else if (tp == "mt") D.pairs.push({ l: "", r: "" }); drawAns(); return; }
              const a = e.target.closest("[data-a]");
              if (!a) return;
              const errs = validate();
              if (a.dataset.a == "draft") { D.st = "d"; } else if (errs.length) { return void ($("#qeerr").innerHTML = `<div class="qe-errs">${I("x")}<span>Виправте помилки:</span><ul>${errs.map((e) => `<li>${e}</li>`).join("")}</ul></div>`); } else { D.st = "r"; }
              D.m = qToday();
              if (D.cat == "__quiz") D.cat = qQuizBank(); /* перше питання в тесті → автоматично створюється банк тесту */
              if (isNew) { D.id = "q" + ++qSeq; QBK.push(JSON.parse(JSON.stringify(D))); if (ctx.addTo) { qIns(ctx.addTo.page, [qItem({ k: "q", id: D.id, mark: D.p })]); } toast(D.st == "r" ? "Питання збережено в банку «" + qBankOf(D.cat).n + "»" : "Збережено як чернетку"); } else { Object.assign(existing, JSON.parse(JSON.stringify(D))); toast(D.st == "r" ? "Зміни збережено" : "Збережено як чернетку"); }
              location.hash = ctx.back || "qbank";
            });
            $("#qesh").onclick = function () { this.classList.toggle("on"); pv(); };
        },
      };

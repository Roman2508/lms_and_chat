/* Сторінка #tasks */
      let imS = "f";
      /* =====================================================================
         Вкладка «Завдання»: лише діяльності, які оцінює викладач (тип «завдання»).
         Тести оцінюються автоматично, лекції/методичні матеріали не оцінюються — їх тут немає.
         Дерево береться з CT2, тож нові завдання з режиму редагування з'являються самі.
         ===================================================================== */
      const TSK_TOTAL = 42; /* студентів на курсі */
      const TSK_DEMO = { "Лабораторна 1. Рецептура": [9, 0] }; /* демо: [здали, оцінено] */
      const tskStat = (n) => {
        let sub = 0,
          gr = 0;
        if (/^Практична 1\./.test(n.n)) {
          /* пов'язано з екраном «Роботи студентів»: його вибірка (GS) + решта потоку (демо), числа оновлюються після оцінювання */
          const t = GS.filter((x) => x.s == "t").length,
            g = GS.filter((x) => x.s == "g").length;
          sub = t + g + 30;
          gr = g + 21;
        } else if (TSK_DEMO[n.n]) [sub, gr] = TSK_DEMO[n.n];
        return { total: TSK_TOTAL, sub, gr, todo: sub - gr };
      };
      const tskGroups = () => {
        const out = [],
          walk = (nodes, path) => {
            const own = nodes.filter((n) => n.t == "assign");
            if (own.length) out.push({ path, items: own });
            nodes.filter((n) => n.t == "sec").forEach((x) => walk(x.ch || [], [...path, x.n]));
          };
        walk(CT2, []);
        return out;
      };
      R.tasks = {
        cr: ["Курси", "Фармація", "Фармакологія", "Завдання"],
        h: () => `${CTB("tasks")}<div class="row wr" style="margin-bottom:14px"><div><h1>Завдання</h1><div class="mu">Діяльності, які оцінює викладач · тести оцінюються автоматично</div></div><div class="sp"></div><div class="seg" id="tkf"><button class="on" data-f="all">Усі</button><button data-f="todo">Потрібно оцінити</button></div></div><div id="tkl"></div>`,
        i() {
          let f = "all";
          const row = (n) => {
            const st = tskStat(n),
              hid = !!n.hid,
              pc = (v) => (st.total ? (v / st.total) * 100 : 0);
            const tags = (hid ? '<span class="tag">Приховано</span>' : "") + (n.lock ? '<span class="tag w">' + I("eyeoff") + "Сховано від студентів</span>" : "");
            const stats = hid
              ? '<span class="mu sm tsk-na">Недоступне студентам — здач ще немає</span>'
              : `<div class="tsk-c"><div class="tsk-s"><div><b>${st.total}</b><span>мають здати</span></div><div><b>${st.sub}</b><span>здали</span></div><div class="todo"><b>${st.todo}</b><span>потрібно оцінити</span></div></div><div class="tsk-bar" title="Оцінено: ${st.gr} · Очікують оцінки: ${st.todo} · Не здали: ${st.total - st.sub}"><i class="g" style="width:${pc(st.gr)}%"></i><i class="w" style="width:${pc(st.todo)}%"></i></div></div>`;
            const btn = hid || !st.sub ? `<button class="btn s" disabled>Немає робіт</button>` : st.todo ? `<a class="btn p s" href="#grading">${I("ck")}Оцінювати · ${st.todo}</a>` : `<a class="btn s" href="#grading">Відкрити роботи</a>`;
            return `<div class="it tsk-r${hid ? " hid" : ""}" data-nid="${n.id}"><span class="t" style="--c:${TYC.assign[0]}">${I("assign")}</span><a class="m" href="${n.h || "#assignment"}"><b class="nm">${n.n}</b><span class="mu sm">${n.m || ""}</span></a>${tags}${stats}${btn}</div>`;
          };
          const draw = () => {
            const gs = tskGroups()
              .map((g) => ({ ...g, items: f == "todo" ? g.items.filter((n) => !n.hid && tskStat(n).todo > 0) : g.items }))
              .filter((g) => g.items.length);
            const all = tskGroups().flatMap((g) => g.items),
              todo = all.filter((n) => !n.hid).reduce((a, n) => a + tskStat(n).todo, 0);
            $("#tkl").innerHTML =
              (all.length ? `<div class="mu sm tsk-sum">Завдань: <b>${all.length}</b> · Потрібно оцінити робіт: <b>${todo}</b></div>` : "") +
              (gs.length
                ? gs.map((g) => `<div class="card tsk-g"><div class="ch"><h2>${g.path.length ? g.path[g.path.length - 1] : "Курс"}</h2>${g.path.length > 1 ? `<span class="mu sm">${g.path.slice(0, -1).join(" › ")}</span>` : ""}</div>${g.items.map(row).join("")}</div>`).join("")
                : `<div class="card"><div class="cb mu" style="text-align:center;padding:36px">${all.length ? "Усі здані роботи оцінено" : "У курсі ще немає завдань, які оцінює викладач"}</div></div>`);
          };
          $("#tkf").onclick = (e) => {
            const b = e.target.closest("[data-f]");
            if (!b) return;
            f = b.dataset.f;
            $$("#tkf button").forEach((x) => x.classList.toggle("on", x == b));
            draw();
          };
          draw();
        },
      };

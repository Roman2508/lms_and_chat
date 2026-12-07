/* Сторінка #participants (+ запис на курс) */
      const PT = [
        [
          "Мартін Анастасія Миколаївна",
          "PH9-24-1",
          "s",
          "g",
          "01.09.2026",
          "Сьогодні",
          "a",
        ],
        [
          "Мельник Ірина Сергіївна",
          "PH9-24-1",
          "s",
          "g",
          "01.09.2026",
          "Вчора",
          "a",
        ],
        [
          "Мельничук Валерія Олександрівна",
          "PH9-24-1",
          "s",
          "g",
          "01.09.2026",
          "2 дні тому",
          "a",
        ],
        [
          "Нагорська Катерина Юріївна",
          "PH9-24-1",
          "s",
          "g",
          "01.09.2026",
          "Сьогодні",
          "a",
        ],
        [
          "Нечипорук Софія Романівна",
          "PH9-24-2",
          "s",
          "g",
          "01.09.2026",
          "3 дні тому",
          "a",
        ],
        [
          "П'янков Тимофій Федорович",
          "PH9-24-2",
          "s",
          "m",
          "14.09.2026",
          "12 днів тому",
          "p",
        ],
        [
          "Пузій Вероніка Андріївна",
          "PH9-24-2",
          "s",
          "g",
          "01.09.2026",
          "Вчора",
          "a",
        ],
        [
          "Руденький Єлисей Андрійович",
          "PH9-24-2",
          "s",
          "z",
          "03.09.2026",
          "Сьогодні",
          "a",
        ],
        [
          "Свитка Тетяна Андріївна",
          "PH9-24-3",
          "s",
          "g",
          "01.09.2026",
          "4 дні тому",
          "a",
        ],
        [
          "Сидорчук Анна Миколаївна",
          "PH9-24-3",
          "s",
          "g",
          "01.09.2026",
          "Сьогодні",
          "a",
        ],
        [
          "Ущапівська Анастасія Олександрівна",
          "PH9-24-3",
          "s",
          "g",
          "01.09.2026",
          "Вчора",
          "a",
        ],
        [
          "Філіпюк Поліна Вадимівна",
          "PH9-24-3",
          "s",
          "m",
          "10.09.2026",
          "5 днів тому",
          "a",
        ],
        ["Зубрицька Т.Р.", "—", "t", "m", "25.08.2026", "Сьогодні", "a"],
        ["Приступко О.М.", "—", "x", "m", "25.08.2026", "Вчора", "a"],
      ];
      const CD = [
        ["Лук'янчук Олена Петрівна", "PH9-24-2"],
        ["Гончар Максим Сергійович", "PH9-24-2"],
        ["Іванчук Дарина Олегівна", "PH9-24-3"],
        ["Коваль Назар Іванович", "PH9-25-1"],
        ["Кравець Софія Дмитрівна", "PH9-25-1"],
        ["Мазур Андрій Вікторович", "PH9-25-2"],
        ["Олійник Юлія Романівна", "LD7-23-1"],
        ["Ткачук Богдан Петрович", "LD7-23-1"],
      ];
      const RL = {
          s: ["Студент", ""],
          t: ["Викладач", "a"],
          x: ["Асистент", "w"],
        },
        MT = { g: "За групою", m: "Вручну", z: "Самозапис" };
      let pf = { q: "", r: "all", g: "all", s: "all" };
      const psel = new Set();
      R.participants = {
        cr: ["Курси", "Фармація", "Фармакологія", "Учасники"],
        h: () => `${CTB("participants")}<div class="row wr" style="margin-bottom:14px"><div><h1>Учасники</h1><div class="mu">Фармакологія · 2026/2027</div></div><div class="sp"></div><button class="btn" id="mt1">Способи зарахування</button><button class="btn p" id="en">${I("plus")}Зарахувати користувачів</button></div>
<div class="stt" id="ps"></div><div class="card"><div class="cb row wr" style="padding:12px 14px"><div class="inp row" style="width:260px"><span class="mu">${I("search")}</span><input id="pq" placeholder="Пошук учасника…" style="border:0;outline:0;background:none;flex:1;min-width:0"></div>
<select class="inp" id="pr" style="width:150px"><option value="all">Усі ролі</option><option value="s">Студенти</option><option value="t">Викладачі</option><option value="x">Асистенти</option></select><select class="inp" id="pg" style="width:150px"><option value="all">Усі групи</option>${["PH9-24-1", "PH9-24-2", "PH9-24-3"].map((g) => `<option>${g}</option>`).join("")}</select><select class="inp" id="pst" style="width:160px"><option value="all">Усі статуси</option><option value="a">Активні</option><option value="p">Призупинені</option></select></div><div id="pb2"></div><div style="overflow:auto"><table class="pt" id="ptb"></table></div></div>`,
        i() {
          const d = () => {
            const L = PT.filter(
                (r) =>
                  r[0].toLowerCase().includes(pf.q.toLowerCase()) &&
                  (pf.r == "all" || r[2] == pf.r) &&
                  (pf.g == "all" || r[1] == pf.g) &&
                  (pf.s == "all" || r[6] == pf.s),
              ),
              c = (k) => PT.filter((r) => r[2] == k).length;
            $("#ps").innerHTML = [
              ["Усього учасників", PT.length],
              ["Студентів", c("s")],
              ["Викладачів та асистентів", c("t") + c("x")],
              [
                "Активні за 7 днів",
                PT.filter((r) => !/днів/.test(r[5]) || parseInt(r[5]) < 8)
                  .length,
              ],
            ]
              .map(
                (a) =>
                  `<div class="card"><b>${a[1]}</b><span class="mu sm">${a[0]}</span></div>`,
              )
              .join("");
            $("#pb2").innerHTML = psel.size
              ? `<div class="bk">Вибрано: ${psel.size}<span class="sp"></span><button class="btn s" data-b="1">Змінити роль</button><button class="btn s" data-b="2">Призупинити</button><button class="btn s" data-b="3" style="color:var(--bad)">Відрахувати</button></div>`
              : "";
            $("#ptb").innerHTML =
              `<thead><tr><th style="width:36px"><input type="checkbox" id="pa" ${L.length && L.every((r) => psel.has(r[0])) ? "checked" : ""}></th><th>Учасник</th><th>Група</th><th>Роль</th><th>Спосіб зарахування</th><th>Зараховано</th><th>Остання активність</th><th>Статус</th><th></th></tr></thead><tbody>${L.map((r) => `<tr><td><input type="checkbox" class="pk" data-n="${r[0]}" ${psel.has(r[0]) ? "checked" : ""}></td><td><span class="row"><i class="ini">${ini(r[0])}</i><b style="font-weight:600">${r[0]}</b></span></td><td>${r[1]}</td><td><span class="tag ${RL[r[2]][1]}">${RL[r[2]][0]}</span></td><td class="mu">${MT[r[3]]}</td><td class="mu">${r[4]}</td><td class="mu">${r[5]}</td><td><span class="tag ${r[6] == "a" ? "ok" : "w"}">${r[6] == "a" ? "Активний" : "Призупинений"}</span></td><td><a class="btn s" href="${CHAT_URL}#user=${encodeURIComponent(r[0])}" title="Написати в чаті" style="display:inline-flex;align-items:center;margin-right:4px">${I("msg")}</a><button class="btn s" data-m="1">···</button></td></tr>`).join("") || '<tr><td colspan="9" class="mu" style="text-align:center;padding:40px">Нікого не знайдено</td></tr>'}</tbody>`;
            const pa = $("#pa");
            pa.onchange = () => {
              L.forEach((r) =>
                pa.checked ? psel.add(r[0]) : psel.delete(r[0]),
              );
              d();
            };
            $$(".pk").forEach(
              (k) =>
                (k.onchange = () => {
                  k.checked ? psel.add(k.dataset.n) : psel.delete(k.dataset.n);
                  d();
                }),
            );
            $$("[data-b],[data-m]").forEach(
              (b) =>
                (b.onclick = () =>
                  toast("Дію буде підключено пізніше (лише UI)")),
            );
          };
          $("#pq").oninput = (e) => {
            pf.q = e.target.value;
            d();
          };
          [
            ["pr", "r"],
            ["pg", "g"],
            ["pst", "s"],
          ].forEach(
            (a) =>
              ($("#" + a[0]).onchange = (e) => {
                pf[a[1]] = e.target.value;
                d();
              }),
          );
          $("#mt1").onclick = () => enroll(2);
          $("#en").onclick = () => enroll(0);
          d();
        },
      };
      function enroll(tab) {
        let sel = new Set(),
          gsel2 = "",
          cq = "";
        const o = document.createElement("div");
        o.className = "ov r";
        document.body.append(o);
        const dts = `<div class="fg" style="margin-top:16px"><label class="fl"><span>Роль</span><select class="inp"><option>Студент</option><option>Асистент</option><option>Викладач</option></select></label><label class="fl"><span>Дата початку</span><input class="inp" type="date" value="2026-10-15"></label><label class="fl w"><span>Дата завершення <small style="display:inline">(необов'язково)</small></span><input class="inp" type="date"></label></div>`;
        const lst = () =>
          CD.filter((c) => c[0].toLowerCase().includes(cq.toLowerCase()))
            .map(
              (c) =>
                `<label class="cd${sel.has(c[0]) ? " on" : ""}"><input type="checkbox" data-c="${c[0]}" ${sel.has(c[0]) ? "checked" : ""}><i class="ini">${ini(c[0])}</i><span class="m"><b>${c[0]}</b><span class="mu sm">${c[1]}</span></span></label>`,
            )
            .join("") ||
          '<div class="mu" style="text-align:center;padding:24px">Нікого не знайдено</div>';
        const r = () => {
          const n = tab == 0 ? sel.size : tab == 1 ? (gsel2 ? 1 : 0) : 0;
          o.innerHTML = `<div class="dw"><div class="dh"><h2 style="flex:1">Зарахувати користувачів</h2><button class="ib" id="x">${I("x")}</button></div><div class="db"><div class="seg" style="margin-bottom:16px">${["Користувачі", "Група цілком", "Самозапис"].map((t, i) => `<button data-t="${i}" class="${tab == i ? "on" : ""}" style="flex:1">${t}</button>`).join("")}</div>
 ${
   tab == 0
     ? `<div class="inp row"><span class="mu">${I("search")}</span><input id="cq" value="${cq}" placeholder="Ім'я або група…" style="border:0;outline:0;background:none;flex:1;min-width:0"></div><div id="cl2" style="margin-top:10px;max-height:300px;overflow:auto">${lst()}</div>${dts}`
     : tab == 1
       ? `<div class="mu sm" style="margin-bottom:8px">Усі студенти групи будуть зараховані на курс</div>${[
           ["PH9-24-1", "Фармація · 2 курс", 14],
           ["PH9-24-2", "Фармація · 2 курс", 13],
           ["PH9-25-1", "Фармація · 1 курс", 24],
           ["LD7-23-1", "Лабораторна діагностика · 3 курс", 20],
         ]
           .map(
             (g) =>
               `<label class="cd${gsel2 == g[0] ? " on" : ""}"><input type="radio" name="g" data-g="${g[0]}" ${gsel2 == g[0] ? "checked" : ""}><span class="m"><b>${g[0]}</b><span class="mu sm">${g[1]}</span></span><span class="tag">${g[2]} студ.</span></label>`,
           )
           .join(
             "",
           )}<div class="fr" style="margin-top:8px"><span>Автоматично зараховувати нових студентів групи</span><button class="sw on"></button></div>${dts}`
       : `<div class="fr"><span><b>Дозволити самозапис</b><div class="mu sm">Студенти зможуть зараховуватись самостійно</div></span><button class="sw on"></button></div><label class="fl" style="margin-top:12px"><span>Ключ зарахування</span><input class="inp" value="PHARM-2026"></label><label class="fl" style="margin-top:12px"><span>Посилання для запрошення</span><div class="row"><input class="inp" readonly value="lms.pharm.zt.ua/join/ph-2026"><button class="btn" id="cp">Копіювати</button></div></label><div class="fr"><span>Лише для студентів груп PH9-24-*</span><button class="sw"></button></div>`
 }</div>
 <div class="df">${tab < 2 ? `<span class="mu sm sp">Вибрано: ${tab == 0 ? sel.size : gsel2 || "—"}</span>` : ""}<button class="btn" id="cn">Скасувати</button><button class="btn p" id="ok" ${tab < 2 && !n ? "disabled" : ""}>${tab < 2 ? "Зарахувати" : "Зберегти"}</button></div></div>`;
          $("#x").onclick = $("#cn").onclick = () => o.remove();
          o.onclick = (e) => {
            if (e.target == o) o.remove();
          };
          $$(".ov [data-t]").forEach(
            (b) =>
              (b.onclick = () => {
                tab = +b.dataset.t;
                r();
              }),
          );
          $$(".ov .sw").forEach(
            (b) => (b.onclick = () => b.classList.toggle("on")),
          );
          $$(".ov [data-c]").forEach(
            (k) =>
              (k.onchange = () => {
                k.checked ? sel.add(k.dataset.c) : sel.delete(k.dataset.c);
                r();
              }),
          );
          $$(".ov [data-g]").forEach(
            (k) =>
              (k.onchange = () => {
                gsel2 = k.dataset.g;
                r();
              }),
          );
          const q = $(".ov #cq");
          if (q) {
            q.oninput = () => {
              cq = q.value;
              $("#cl2").innerHTML = lst();
              $$(".ov [data-c]").forEach(
                (k) =>
                  (k.onchange = () => {
                    k.checked ? sel.add(k.dataset.c) : sel.delete(k.dataset.c);
                    r();
                  }),
              );
            };
          }
          const cp = $("#cp");
          if (cp) cp.onclick = () => toast("Посилання скопійовано");
          $("#ok").onclick = () => {
            o.remove();
            toast(
              tab < 2
                ? "Зарахування — лише UI-макет, дані не змінено"
                : "Налаштування самозапису збережено (макет)",
            );
          };
        };
        r();
      }

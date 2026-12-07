/* Сторінка #mycourses */
      const MY = ALL.filter((c, i) => i % 4 == 0).map((c, i) => {
        const st = c[4] == "d" || i % 7 == 6 ? "d" : i % 5 == 3 ? "f" : "p";
        return {
          c,
          st,
          pr: st == "d" ? 100 : st == "f" ? 0 : Math.min(c[2], 95),
          last: [
            "Сьогодні",
            "Вчора",
            "3 дні тому",
            "Тиждень тому",
            "2 тижні тому",
            "Місяць тому",
          ][i % 6],
          ri: i % 6,
          dl:
            st == "p"
              ? [
                  "Практична 1 · 12 жовт.",
                  "Тест до теми 1 · 15 жовт.",
                  "Практична 2 · 26 жовт.",
                  "Лабораторна 1 · 19 жовт.",
                ][i % 4]
              : "—",
          fav: i % 3 == 0,
        };
      });
      let mf = "all",
        mq = "",
        ms = "last";
      const star = (x) =>
        `<button class="fv${x.fav ? " on" : ""}" data-fv="${x.c[0]}" title="В обране">★</button>`;
      const mcard = (x) => {
        const c = x.c;
        return `<a class="cc card" href="#course"><div class="cvw">${cv(c[6], c[5])}${star(x)}${x.st != "p" ? `<span class="st ${x.st == "d" ? "dn" : ""}">${x.st == "d" ? "Завершено" : "Майбутній"}</span>` : ""}</div><div class="cb"><div class="mu sm">${c.cat}</div><h3>${c[0]}</h3><div class="tc" title="${c[1]}">${c[1]}</div><div class="pr"><div class="bar ${x.pr == 100 ? "ok" : ""}"><i style="width:${x.pr}%"></i></div><b>${x.pr}%</b></div><div class="mu sm row">${I("clock", 'i" style="width:14px;height:14px')}${x.dl}</div></div></a>`;
      };
      const mrow = (x) => {
        const c = x.c;
        return `<a class="lr c" href="#course">${cv(c[6], c[5])}<div class="m"><b>${c[0]}</b><span class="mu sm">${c.cat}</span></div><span class="tc" title="${c[1]}">${c[1]}</span><span class="mu sm" style="width:170px">${x.dl}</span><div class="pr"><div class="bar ${x.pr == 100 ? "ok" : ""}"><i style="width:${x.pr}%"></i></div><b>${x.pr}%</b></div><span class="mu sm" style="width:100px">${x.last}</span><span style="position:relative;width:28px;height:28px">${star(x).replace("position:absolute", "")}</span></a>`;
      };
      R.mycourses = {
        cr: ["Мої курси"],
        h: () => `<div class="row wr"><div><h1>Мої курси</h1><div class="mu" id="msub"></div></div><div class="sp"></div><div class="inp row" style="width:260px"><span class="mu">${I("search")}</span><input id="mq" placeholder="Пошук серед моїх курсів…" style="border:0;outline:0;background:none;flex:1;min-width:0"></div>${VM}</div>
<div class="row wr" style="margin-top:12px">${[
          ["all", "Усі"],
          ["p", "В процесі"],
          ["f", "Майбутні"],
          ["d", "Завершені"],
          ["fav", "★ Обрані"],
        ]
          .map(
            (a) =>
              `<button class="chip${mf == a[0] ? " on" : ""}" data-f="${a[0]}">${a[1]}</button>`,
          )
          .join(
            "",
          )}<span class="sp"></span><select class="inp" id="msr" style="width:210px"><option value="last">Остання активність</option><option value="name"${ms == "name" ? " selected" : ""}>За назвою</option></select></div><div id="mcn"></div>`,
        i() {
          const d = () => {
            const L = MY.filter(
                (x) =>
                  (mf == "all" || (mf == "fav" ? x.fav : x.st == mf)) &&
                  (x.c[0] + " " + x.c[1])
                    .toLowerCase()
                    .includes(mq.toLowerCase()),
              ).sort((a, b) =>
                ms == "name" ? a.c[0].localeCompare(b.c[0], "uk") : a.ri - b.ri,
              ),
              ct =
                !mq && mf == "all"
                  ? L.filter((x) => x.st == "p").slice(0, 3)
                  : [];
            $("#msub").textContent =
              `Курсів: ${MY.length} · в процесі: ${MY.filter((x) => x.st == "p").length}`;
            $("#mcn").innerHTML =
              (ct.length
                ? `<div class="sec"><h2>Продовжити навчання</h2></div><div class="cards">${ct.map(mcard).join("")}</div><div class="sec"><h2>Усі мої курси</h2><span class="tag">${L.length}</span></div>`
                : '<div style="height:16px"></div>') +
              (L.length
                ? vm == "cards"
                  ? `<div class="cards">${L.map(mcard).join("")}</div>`
                  : `<div class="card">${L.map(mrow).join("")}</div>`
                : emp.replace("Курсів не знайдено", "Нічого не знайдено"));
          };
          vmi(d);
          $("#mq").value = mq;
          $("#mq").oninput = (e) => {
            mq = e.target.value;
            d();
          };
          $("#msr").onchange = (e) => {
            ms = e.target.value;
            d();
          };
          $$("[data-f]").forEach(
            (b) =>
              (b.onclick = () => {
                mf = b.dataset.f;
                $$("[data-f]").forEach((x) => x.classList.toggle("on", x == b));
                d();
              }),
          );
          $("#mcn").onclick = (e) => {
            const f = e.target.closest("[data-fv]");
            if (!f) return;
            e.preventDefault();
            const x = MY.find((y) => y.c[0] == f.dataset.fv);
            x.fav = !x.fav;
            d();
          };
          d();
        },
      };

/* Дані й картки курсів (C), фільтри/пошук, перемикач список/картки */
      const GR = [
        ["#6366f1", "#8b5cf6"],
        ["#0ea5e9", "#6366f1"],
        ["#10b981", "#0ea5e9"],
        ["#f59e0b", "#ef4444"],
        ["#ec4899", "#8b5cf6"],
        ["#14b8a6", "#22c55e"],
        ["#f97316", "#ec4899"],
        ["#3b82f6", "#06b6d4"],
        ["#84cc16", "#10b981"],
        ["#f43f5e", "#f97316"],
        ["#a855f7", "#3b82f6"],
        ["#eab308", "#84cc16"],
        ["#0d9488", "#2563eb"],
        ["#475569", "#1e293b"],
        ["#b91c1c", "#7c2d12"],
        ["#0e7490", "#164e63"],
        ["#d946ef", "#6366f1"],
        ["#fb923c", "#facc15"],
        ["#2dd4bf", "#38bdf8"],
        ["#4d7c0f", "#065f46"],
      ];
      const cv = (g, ic, cl = "") =>
        `<div class="cv ${cl}" style="background:linear-gradient(135deg,${GR[g % GR.length][0]},${GR[g % GR.length][1]})">${cl == "hv" ? '<i class="dc a"></i><i class="dc b"></i><svg class="wv" viewBox="0 0 200 120" preserveAspectRatio="none"><path d="M0 92Q50 62 100 86T200 72V120H0Z" fill="#fff" opacity=".12"/></svg>' : `<svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice"><circle cx="175" cy="18" r="60" fill="#fff" opacity=".13"/><circle cx="15" cy="112" r="48" fill="#fff" opacity=".1"/><path d="M0 92Q50 62 100 86T200 72V120H0Z" fill="#fff" opacity=".12"/></svg>`}${I(ic, "i ci")}</div>`;
      const CN = {
          ph: "Фармація",
          ld: "Лабораторна діагностика",
          gn: "Загальноосвітні дисципліни",
        },
        CC = { ph: "#6366f1", ld: "#0ea5e9", gn: "#f59e0b" };
      const C = [
        ["Фармакологія", "ph", "Зубрицька Т.Р.", 68, 42, "p", "pill", 0],
        ["Технологія ліків", "ph", "Зубрицька Т.Р.", 45, 40, "p", "flask", 2],
        [
          "Фармацевтична хімія",
          "ph",
          "Приступко О.М.",
          82,
          38,
          "p",
          "flask",
          1,
        ],
        [
          "Фармакогнозія з основами ботаніки",
          "ph",
          "Сенькiв Н.М.",
          100,
          36,
          "d",
          "leaf",
          5,
        ],
        ["Клінічна біохімія", "ld", "Приступко О.М.", 30, 24, "p", "dna", 7],
        ["Мікробіологія", "ld", "Сенькiв Н.М.", 12, 24, "p", "bug", 4],
        ["Інформатика", "gn", "Пташник Р.В.", 55, 110, "p", "code", 3],
        [
          "Ділова англійська мова",
          "gn",
          "Процюк І.Є.",
          74,
          98,
          "p",
          "globe",
          8,
        ],
        ["Соціологія", "gn", "Музичук В.В.", 100, 95, "d", "users", 6],
      ];
      const ini = (n) =>
        n
          .split(" ")
          .map((x) => x[0])
          .join("")
          .slice(0, 2);
      const card = (c) =>
        `<a class="cc card" href="#course"><div class="cvw">${cv(c[7], c[6])}<span class="st ${c[5] == "d" ? "dn" : ""}">${c[5] == "d" ? "Завершено" : "В процесі"}</span></div><div class="cb"><div class="mu sm">${CN[c[1]]}</div><h3>${c[0]}</h3><div class="row mu sm"><i class="ini">${ini(c[2])}</i>${c[2]}</div><div class="pr"><div class="bar ${c[3] == 100 ? "ok" : ""}"><i style="width:${c[3]}%"></i></div><b>${c[3]}%</b></div><div class="mu sm row">${I("users", 'i" style="width:14px;height:14px')}${c[4]} студентів</div></div></a>`;
      const lrow = (c) =>
        `<a class="lr" href="#course">${cv(c[7], c[6])}<div class="m"><b>${c[0]}</b><span class="mu sm">${c[2]}</span></div><span class="tag" style="color:${CC[c[1]]}">${CN[c[1]]}</span><div class="pr"><div class="bar ${c[3] == 100 ? "ok" : ""}"><i style="width:${c[3]}%"></i></div><b>${c[3]}%</b></div><span class="mu sm" style="width:70px">${c[4]} студ.</span>${I("ch")}</a>`;
      let vm = "list",
        fq = "",
        fs = "all",
        tm;
      const crs = () =>
        C.filter(
          (c) =>
            (fs == "all" || c[5] == fs) &&
            c[0].toLowerCase().includes(fq.toLowerCase()),
        );
      const tools = `<div class="row wr"><div class="inp row" style="width:250px"><span class="mu">${I("search")}</span><input id="fq" placeholder="Пошук курсу…" style="border:0;outline:0;background:none;flex:1;min-width:0"></div><div class="seg" id="vm"><button data-v="cards" title="Картки">${I("grid")}</button><button data-v="list" title="Список">${I("list")}</button></div></div>`;
      function toolsInit(draw) {
        const f = $("#fq");
        f.value = fq;
        f.oninput = () => {
          fq = f.value;
          draw();
        };
        $$("#vm button").forEach((b) => {
          b.classList.toggle("on", b.dataset.v == vm);
          b.onclick = () => {
            vm = b.dataset.v;
            $$("#vm button").forEach((x) => x.classList.toggle("on", x == b));
            draw();
          };
        });
      }
      const view = (cs) =>
        vm == "cards"
          ? `<div class="cards">${cs.map(card).join("")}</div>`
          : `<div class="card">${cs.map(lrow).join("")}</div>`;

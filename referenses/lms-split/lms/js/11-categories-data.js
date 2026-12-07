/* Дерево категорій (TR), підрахунки, ALL, рендер дерева */
      const TN = {
        z: "Зубрицька Т.Р.",
        p: "Приступко О.М.",
        s: "Сенькiв Н.М.",
        k: "Косяченко Н.М.",
        zn: "Завадська Н.П.",
        pt: "Пташник Р.В.",
        pi: "Процюк І.Є.",
        m: "Музичук В.В.",
        kz: "Козаченко Р.О.",
        sk: "Скорик В.Г.",
        b: "Бобкова І.А.",
      };
      const tt = (...k) => k.map((x) => TN[x]).join(", "),
        IC = ["pill", "flask", "leaf", "dna", "bug", "code", "globe", "users"];
      const hs = (x) => {
        let h = 7;
        for (const c of x) h = (h * 31 + c.charCodeAt(0)) >>> 0;
        return h;
      };
      const mk = (a) => {
        const h = hs(a[0]),
          d = h % 6 == 0;
        return [
          a[0],
          a[1],
          d ? 100 : h % 96,
          18 + (h % 90),
          d ? "d" : "p",
          IC[h % 8],
          (h >>> 3) % GR.length,
        ];
      };
      const LL = (a) => a.map(mk),
        FM = (d, z) =>
          [
            d.length && { n: "Денна форма", c: LL(d) },
            z.length && { n: "Заочна форма", c: LL(z) },
          ].filter(Boolean);
      const TR = [
        {
          n: "Фармація",
          ch: [
            {
              n: "Фармакологія",
              ch: FM(
                [
                  ["Фармакологія. 2 курс", tt("z", "p")],
                  ["Клінічна фармакологія", tt("z")],
                  ["Фармакологія. Практикум", tt("z", "k")],
                ],
                [["Фармакологія (заочна форма)", tt("z")]],
              ),
            },
            {
              n: "Технологія ліків",
              ch: FM(
                [
                  ["Технологія ліків. Частина 1", tt("z")],
                  ["Технологія ліків. Частина 2", tt("z", "s")],
                  ["Промислова технологія ліків", tt("p")],
                ],
                [["Технологія ліків (заочна форма)", tt("z")]],
              ),
            },
            {
              n: "Фармацевтична хімія",
              ch: FM(
                [
                  ["Неорганічна хімія", tt("p")],
                  ["Органічна хімія", tt("p", "s")],
                  ["Аналітична хімія", tt("p")],
                  ["Фармацевтична хімія. 3 курс", tt("p", "z")],
                ],
                [["Фармацевтична хімія (заочна форма)", tt("p")]],
              ),
            },
            {
              n: "Фармакогнозія",
              ch: FM(
                [
                  ["Фармакогнозія з основами ботаніки", tt("s")],
                  ["Ботаніка", tt("s")],
                ],
                [["Фармакогнозія (заочна форма)", tt("s")]],
              ),
            },
            {
              n: "Організація та економіка фармації",
              ch: FM(
                [
                  ["Організація та економіка фармації", tt("zn", "k")],
                  ["Менеджмент і маркетинг у фармації", tt("k")],
                ],
                [
                  [
                    "Організація фармацевтичної справи (заочна форма)",
                    tt("zn"),
                  ],
                ],
              ),
            },
          ],
        },
        {
          n: "Лабораторна діагностика",
          ch: [
            {
              n: "Клінічна біохімія",
              ch: FM(
                [
                  ["Клінічна біохімія", tt("p")],
                  ["Біохімія крові", tt("p", "s")],
                ],
                [["Клінічна біохімія (заочна форма)", tt("p")]],
              ),
            },
            {
              n: "Мікробіологія",
              ch: FM(
                [
                  ["Мікробіологія", tt("s")],
                  ["Санітарна мікробіологія", tt("s", "z")],
                  ["Вірусологія", tt("s")],
                ],
                [["Мікробіологія (заочна форма)", tt("s")]],
              ),
            },
            {
              n: "Гематологія та імунологія",
              ch: FM(
                [
                  ["Гематологія", tt("p")],
                  ["Імунологія", tt("z", "p")],
                ],
                [],
              ),
            },
            {
              n: "Виробнича практика",
              c: LL([
                ["Практика в клінічній лабораторії", tt("p", "s")],
                ["Практика в санепідстанції", tt("s")],
              ]),
            },
          ],
        },
        {
          n: "Загальноосвітні дисципліни",
          ch: [
            {
              n: "Гуманітарні",
              c: LL([
                ["Соціологія", tt("m")],
                ["Історія України", tt("b")],
                ["Філософія", tt("m", "b")],
                ["Основи права", tt("b")],
              ]),
            },
            {
              n: "Мови",
              ch: [
                {
                  n: "Англійська мова",
                  ch: FM(
                    [
                      ["Ділова англійська мова", tt("pi")],
                      ["Англійська для фармацевтів", tt("pi", "m")],
                    ],
                    [["Ділова англійська мова (заочна форма)", tt("pi")]],
                  ),
                },
                {
                  n: "Українська мова",
                  c: LL([
                    ["Українська мова за професійним спрямуванням", tt("b")],
                  ]),
                },
              ],
            },
            {
              n: "Природничі та точні",
              ch: [
                {
                  n: "Інформатика",
                  ch: FM(
                    [
                      ["Інформатика", tt("pt")],
                      ["Комп'ютерні технології у фармації", tt("pt", "s")],
                    ],
                    [["Інформатика (заочна форма)", tt("pt")]],
                  ),
                },
                {
                  n: "Математика",
                  c: LL([
                    ["Вища математика", tt("sk")],
                    ["Статистика для медиків", tt("sk", "pt")],
                  ]),
                },
              ],
            },
            {
              n: "Економіка",
              c: LL([
                ["Економічна теорія", tt("kz")],
                ["Основи підприємництва", tt("kz", "k")],
              ]),
            },
          ],
        },
      ];
      const CT = ["#6366f1", "#0ea5e9", "#f59e0b"],
        col = new Set();
      const tot = (n) =>
          (n.c || []).length + (n.ch || []).reduce((a, x) => a + tot(x), 0),
        nn = (n) => 1 + (n.ch || []).reduce((a, x) => a + nn(x), 0),
        ap = (n, p, a) => {
          a.push(p);
          (n.ch || []).forEach((x, i) => ap(x, p + "." + i, a));
          return a;
        };
      const TOT = TR.reduce((a, n) => a + tot(n), 0),
        NC = TR.reduce((a, n) => a + nn(n), 0),
        AP = TR.flatMap((n, i) => ap(n, "" + i, []));
      AP.forEach((x) => col.add(x));
      const mt = (c) =>
        !fq || (c[0] + " " + c[1]).toLowerCase().includes(fq.toLowerCase());
      const cnt = (n) =>
          (n.c || []).filter(mt).length +
          (n.ch || []).reduce((a, x) => a + cnt(x), 0),
        fl = (n) => [...(n.c || []).filter(mt), ...(n.ch || []).flatMap(fl)],
        ALL = [],
        gb = (c) => `linear-gradient(135deg,${GR[c[6]][0]},${GR[c[6]][1]})`;
      const walk = (n, a = []) => {
        const b = [...a, n.n];
        (n.c || []).forEach((c) => {
          c.cat = b.slice(-2).join(" · ");
          ALL.push(c);
        });
        (n.ch || []).forEach((x) => walk(x, b));
      };
      TR.forEach((n) => walk(n));
      const VM = `<div class="seg" id="vm"><button data-v="cards" title="Картки">${I("grid")}</button><button data-v="list" title="Список">${I("list")}</button></div>`;
      const vmi = (d) =>
        $$("#vm button").forEach((b) => {
          b.classList.toggle("on", b.dataset.v == vm);
          b.onclick = () => {
            vm = b.dataset.v;
            $$("#vm button").forEach((x) => x.classList.toggle("on", x == b));
            d();
          };
        });
      const brow = (c, d) =>
        `<div class="tr" style="--d:${d}"><span class="tn"><i class="dot" style="background:${gb(c)}">${I(c[5])}</i><a href="#course" title="${c[0]}">${c[0]}</a></span><span class="tc" title="${c[1]}">${c[1]}</span></div>`;
      const card3 = (c) =>
        `<a class="cc card" href="#course"><div class="cvw">${cv(c[6], c[5])}</div><div class="cb"><h3>${c[0]}</h3><div class="tc" title="${c[1]}">${c[1]}</div></div></a>`;
      const cl3 = (cs, d) =>
        !cs.length
          ? ""
          : vm == "cards"
            ? `<div class="cg" style="--d:${d}"><div class="cards sm">${cs.map(card3).join("")}</div></div>`
            : cs.map((c) => brow(c, d)).join("");
      function tn(n, d, p) {
        const k = cnt(n);
        if (!k) return "";
        const cl = !fq && col.has(p);
        return `<div class="bn e${Math.min(d, 2)}${cl ? " cl" : ""}"><div class="tr cr" style="--d:${d}"><span class="tn"><button class="ar" data-t="${p}" title="Розгорнути / згорнути">${I("cv", "i cv2")}</button><a class="nl" href="#category" data-p="${p}" title="Відкрити категорію">${n.n}</a><span class="tag">${fq ? k + " з " + tot(n) : k}</span></span><span class="tc"></span></div><div class="bb"><div>${(n.ch || []).map((x, i) => tn(x, d + 1, p + "." + i)).join("")}${cl3((n.c || []).filter(mt), d + 1)}</div></div></div>`;
      }
      const body = (ns, pre, dc) =>
        `<div class="card">${vm == "list" ? '<div class="tr hd"><span>Назва</span><span class="tc">Викладачі</span></div>' : ""}${cl3(dc, 0)}${ns.map((n, i) => tn(n, 0, pre + i)).join("")}</div>`;
      const tgl = () => (e) => {
        const a = e.target.closest(".ar");
        if (!a || fq) return;
        const m = a.closest(".bn");
        m.classList.toggle("cl");
        m.classList.contains("cl")
          ? col.add(a.dataset.t)
          : col.delete(a.dataset.t);
      };
      const emp =
        '<div class="cb mu" style="text-align:center;padding:50px">Курсів не знайдено</div>';

/* Сторінка #grading */
      const GS = [
        ["Мартін Анастасія", "t", 0, "12 жовт., 18:42", null, 2],
        ["Мельник Ірина", "g", 0, "11 жовт., 21:05", 92, 1],
        ["Мельничук Валерія", "t", 0, "12 жовт., 23:51", null, 1],
        ["Нагорська Катерина", "t", 1, "13 жовт., 08:10", null, 1],
        ["Нечипорук Софія", "g", 0, "10 жовт., 14:30", 85, 2],
        ["П'янков Тимофій", "a", 0, "", null, 0],
        ["Пузій Вероніка", "g", 0, "11 жовт., 19:22", 78, 1],
        ["Руденький Єлисей", "t", 0, "12 жовт., 20:15", null, 1],
        ["Свитка Тетяна", "t", 0, "12 жовт., 22:03", null, 2],
        ["Сидорчук Анна", "a", 0, "", null, 0],
      ].map((a) => ({
        n: a[0],
        s: a[1],
        late: a[2],
        time: a[3],
        g: a[4],
        d: a[4],
        fc: a[5],
        cm: [],
      }));
      const FI = {
          docx: ["#2563eb", "DOC", "Документ Word"],
          pdf: ["#dc2626", "PDF", "PDF-документ"],
          xlsx: ["#16a34a", "XLS", "Таблиця Excel"],
          pptx: ["#ea580c", "PPT", "Презентація"],
          jpg: ["#8b5cf6", "IMG", "Зображення"],
        },
        fico = (t) =>
          `<span class="fi2" style="--c:${FI[t][0]}">${FI[t][1]}</span>`;
      const FT = [
          ["docx", "pdf"],
          ["docx"],
          ["pdf"],
          ["docx"],
          ["docx", "xlsx"],
          [],
          ["pptx"],
          ["docx"],
          ["jpg", "pdf"],
          [],
        ],
        FSZ = {
          docx: "248 КБ",
          pdf: "412 КБ",
          xlsx: "86 КБ",
          pptx: "2,4 МБ",
          jpg: "1,1 МБ",
        };
      GS.forEach((s, i) => {
        const ln = s.n.split(" ")[0];
        s.files = FT[i].map((t) => [
          {
            docx: "Практична_1_",
            pdf: "Таблиця_груп_ЛЗ_",
            xlsx: "Розрахунки_",
            pptx: "Презентація_",
            jpg: "Схема_",
          }[t] +
            ln +
            "." +
            t,
          t,
          FSZ[t],
        ]);
        s.fc = s.files.length;
      });
      GS[0].cm = ["Добре структуровано, перевірте розділ 2."];
      let gi = 0,
        rf = 0,
        zm = 100,
        gf = "all",
        gso = "st";
      const gk = new Set(),
        SN = { t: "Здано", a: "Призначено", g: "Оцінено" };
      R.grading = {
        cr: [
          "Курси",
          "Фармація",
          "Фармакологія",
          "Практична 1",
          "Роботи студентів",
        ],
        h: () =>
          `${AH(1)}<div class="gst" id="gst"></div><div class="gl3"><div class="card" id="gl"></div><div id="gw"></div><div class="g" id="gp"></div></div>`,
        i() {
          const sn = (s) =>
            s.fl == "e"
              ? "Звільнено"
              : s.fl == "m"
                ? "Відсутнє"
                : s.s == "g"
                  ? "Оцінено · повернено"
                  : s.s == "a"
                    ? "Призначено"
                    : s.late
                      ? "Здано із запізненням"
                      : "Здано";
          const lst = () => {
            const idx = GS.map((_, i) => i).filter(
              (i) => gf == "all" || GS[i].s == gf,
            );
            let h = "";
            const it = (i) => {
              const s = GS[i];
              return `<div class="sb${i == gi ? " on" : ""}" data-i="${i}"><input type="checkbox" class="gk" data-i="${i}" ${gk.has(i) ? "checked" : ""}><i class="ini">${ini(s.n)}</i><div class="m"><b>${s.n}</b><span class="sm ${s.late && s.s == "t" ? "rd" : "mu"}">${sn(s)}</span></div>${s.s == "g" ? `<b class="gr">${s.g}/100</b>` : s.fc ? `<span class="mu sm row" style="gap:3px">${I("file", 'i" style="width:14px;height:14px')}${s.fc}</span>` : ""}</div>`;
            };
            if (gso == "st")
              ["t", "a", "g"].forEach((k) => {
                const l = idx.filter((i) => GS[i].s == k);
                if (l.length)
                  h +=
                    `<div class="gh2">${SN[k]} · ${l.length}</div>` +
                    l.map(it).join("");
              });
            else
              h = [...idx]
                .sort((a, b) => GS[a].n.localeCompare(GS[b].n, "uk"))
                .map(it)
                .join("");
            return `<div class="row" style="padding:10px 14px;border-bottom:1px solid var(--bd)"><input type="checkbox" id="gall" style="accent-color:var(--ac);width:16px;height:16px" ${idx.length && idx.every((i) => gk.has(i)) ? "checked" : ""}><b class="sp">Усі студенти</b><select class="inp" id="gso" style="width:128px;height:32px"><option value="st">За статусом</option><option value="n"${gso == "n" ? " selected" : ""}>За ім'ям</option></select></div>${gk.size ? `<div class="bk"><span class="sp">Вибрано: ${gk.size}</span><button class="btn s" id="gbr">Повернути</button></div>` : ""}${h}`;
          };
          const wk = () => {
            const s = GS[gi];
            $("#gw").innerHTML =
              `<div class="card"><div class="ch"><i class="ini">${ini(s.n)}</i><h2>${s.n}</h2><span class="tag ${s.s == "g" ? "ok" : s.late ? "b" : s.s == "a" ? "" : "a"}">${sn(s)}</span></div>${s.s == "a" ? `<div class="cb mu" style="text-align:center;padding:60px 20px"><h3>Роботу ще не здано</h3><p>Студент не завантажив жодного файлу.</p><button class="btn" id="gn">Надіслати нагадування</button></div>` : `<div class="cb"><div class="mu sm">Здано: ${s.time}${s.late ? ' · <span class="rd">пізніше терміну</span>' : ""}</div>${s.files.map((f, k) => `<div class="at" data-fi="${k}"><div class="th">${fico(f[1])}</div><div class="m"><b>${f[0]}</b><span class="mu sm">${FI[f[1]][2]} · ${f[2]}</span></div></div>`).join("")}<div class="doc" data-fi="0" style="margin-top:14px;cursor:pointer" title="Відкрити на весь екран"><b>Таблиця груп лікарських засобів</b><i style="width:92%"></i><i style="width:84%"></i><i style="width:96%"></i><i style="width:58%"></i><i style="width:88%"></i><i style="width:72%"></i></div><div class="cm"><b>Коментар студента:</b> Додала джерела окремим файлом.</div></div>`}</div>`;
            $("#gp").innerHTML =
              `<div class="card"><div class="ch"><h2>Оцінка</h2>${s.s == "g" ? '<span class="tag ok">Повернено</span>' : ""}</div><div class="cb"><div class="row"><input class="inp" id="gv" type="number" min="0" max="100" value="${s.d ?? ""}" placeholder="—" style="width:90px;font-size:18px;font-weight:700;text-align:center" ${s.s == "a" ? "disabled" : ""}><span class="mu">/ 100</span><span class="sp"></span></div><button class="btn p" id="gr" style="width:100%;margin-top:12px" ${s.s == "a" ? "disabled" : ""}>${s.s == "g" ? "Скасувати повернення" : "Повернути"}</button></div></div>
 <div class="card"><div class="ch"><h2>Приватні коментарі</h2><a class="btn s" href="${CHAT_URL}#user=${encodeURIComponent(s.n)}" style="margin-left:auto;display:inline-flex;align-items:center;gap:6px">${I("msg")}Відкрити в чаті</a></div><div class="cb"><div id="lcT" data-s="${s.n}">${LCh(s.n)}</div><div class="row" style="margin-top:12px"><input class="inp" id="gc" placeholder="Коментар для ${s.n.split(" ")[1] || s.n}…"><button class="btn p" id="gs2" title="Надіслати">${I("ch")}</button></div></div></div>`;
            const g = $("#gv");
            g.oninput = () => (s.d = g.value === "" ? null : +g.value);
            const sc = () => {
              const v = $("#gc").value.trim();
              if (v) {
                LC.comment(s.n, v);
                wk();
              }
            };
            $("#gs2").onclick = sc;
            $("#gc").onkeydown = (e) => {
              if (e.key == "Enter") sc();
            };
            const back = () => {
              gk.delete(gi);
            };
            $("#gr").onclick = () => {
              if (s.s == "g") {
                s.s = "t";
                s.g = null;
              } else {
                if (s.d == null || s.d < 0 || s.d > 100)
                  return toast("Вкажіть оцінку від 0 до 100");
                s.g = s.d;
                s.s = "g";
                LC.grade(s.n, s.g);
                toast("Оцінку повернуто студенту");
                const n = GS.findIndex((x, i) => i > gi && x.s == "t");
                if (n >= 0) gi = n;
              }
              all();
            };
            const gn = $("#gn");
            if (gn) gn.onclick = () => toast("Нагадування надіслано");
            $$("#gw [data-fi]").forEach(
              (e) =>
                (e.onclick = () => {
                  rf = +e.dataset.fi || 0;
                  location.hash = "review";
                }),
            );
          };
          const st = () => {
            $("#gst").innerHTML = [
              ["all", "Усі", GS.length],
              ["t", "Здано", GS.filter((s) => s.s == "t").length],
              ["a", "Призначено", GS.filter((s) => s.s == "a").length],
              ["g", "Оцінено", GS.filter((s) => s.s == "g").length],
            ]
              .map(
                (a) =>
                  `<button class="gc${gf == a[0] ? " on" : ""}" data-f="${a[0]}"><b>${a[2]}</b><span>${a[1]}</span></button>`,
              )
              .join("");
            $$("[data-f]").forEach(
              (b) =>
                (b.onclick = () => {
                  gf = b.dataset.f;
                  all();
                }),
            );
          };
          const ls = () => {
            $("#gl").innerHTML = lst();
            $$(".sb").forEach(
              (e) =>
                (e.onclick = (ev) => {
                  if (ev.target.classList.contains("gk")) return;
                  gi = +e.dataset.i;
                  ls();
                  wk();
                }),
            );
            $$(".gk").forEach(
              (k) =>
                (k.onchange = () => {
                  k.checked ? gk.add(+k.dataset.i) : gk.delete(+k.dataset.i);
                  ls();
                }),
            );
            $("#gso").onchange = (e) => {
              gso = e.target.value;
              ls();
            };
            $("#gall").onchange = (e) => {
              GS.forEach((s, i) => {
                if (gf == "all" || s.s == gf)
                  e.target.checked ? gk.add(i) : gk.delete(i);
              });
              ls();
            };
            const b = $("#gbr");
            if (b)
              b.onclick = () => {
                let n = 0;
                gk.forEach((i) => {
                  const s = GS[i];
                  if (s.s == "t" && s.d != null) {
                    s.g = s.d;
                    s.s = "g";
                    LC.grade(s.n, s.g);
                    n++;
                  }
                });
                gk.clear();
                toast(
                  n
                    ? `Повернено робіт: ${n}`
                    : "У вибраних немає виставлених оцінок",
                );
                all();
              };
          };
          const all = () => {
            st();
            ls();
            wk();
          };
          all();
        },
      };

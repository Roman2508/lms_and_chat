/* Сторінка #review */
      const PV = (f, s) => {
        if (!f)
          return `<div class="mu" style="text-align:center;padding:120px 20px"><h3>${s.n} ще не здав(ла) роботу</h3><p>Файлів для перегляду немає</p></div>`;
        const t = f[1];
        if (t == "docx" || t == "pdf")
          return `<div class="pg"><h4>Практична робота № 1</h4><p class="c">Тема: Класифікація лікарських засобів · ${s.n}</p><table class="dt"><tr><th>Група</th><th>Механізм дії</th><th>Показання</th><th>Приклади</th></tr><tr><td>НПЗЗ</td><td>Інгібування циклооксигенази</td><td>Біль, запалення, гарячка</td><td>Ібупрофен, диклофенак</td></tr><tr><td>Пеніциліни</td><td>Пригнічення синтезу клітинної стінки</td><td>Бактеріальні інфекції</td><td>Амоксицилін, ампіцилін</td></tr><tr><td>Антигістамінні</td><td>Блокада H1-рецепторів</td><td>Алергічні реакції</td><td>Лоратадин, цетиризин</td></tr></table><i class="ln" style="width:96%"></i><i class="ln" style="width:90%"></i><i class="ln" style="width:94%"></i><i class="ln" style="width:62%"></i><h5>1. Фармакологічна класифікація</h5><i class="ln" style="width:92%"></i><i class="ln" style="width:97%"></i><i class="ln" style="width:70%"></i></div><div class="pg"><h5>2. Висновки</h5><i class="ln" style="width:95%"></i><i class="ln" style="width:88%"></i><i class="ln" style="width:93%"></i><i class="ln" style="width:55%"></i><h5>Перелік джерел</h5><p>1. Машковський М. Д. Лекарственные средства. — М.: Новая волна, 2019.<br>2. Державний реєстр лікарських засобів України.</p></div>`;
        if (t == "xlsx")
          return `<div class="pg" style="padding:24px;min-height:0"><table class="dt">${"<tr><th></th><th>A</th><th>B</th><th>C</th><th>D</th></tr>"}${[
            ["Препарат", "Доза, мг", "Разів на добу", "Добова, мг"],
            ["Ібупрофен", 400, 3, 1200],
            ["Парацетамол", 500, 4, 2000],
            ["Амоксицилін", 500, 3, 1500],
            ["Лоратадин", 10, 1, 10],
            ["Омепразол", 20, 1, 20],
          ]
            .map(
              (r, i) =>
                `<tr><th>${i + 1}</th>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`,
            )
            .join("")}</table></div>`;
        if (t == "pptx")
          return [
            [
              "Класифікація лікарських засобів",
              "НПЗЗ · Пеніциліни · Антигістамінні",
            ],
            [
              "Механізми дії",
              "Інгібування ЦОГ · Блокада H1-рецепторів · Синтез клітинної стінки",
            ],
            ["Висновки", "Раціональний вибір препарату залежить від показань"],
          ]
            .map(
              (x) =>
                `<div class="sl"><h4>${x[0]}</h4><ul>${x[1]
                  .split(" · ")
                  .map((b) => `<li>${b}</li>`)
                  .join("")}</ul></div>`,
            )
            .join("");
        return `<div class="pg" style="padding:24px;min-height:0;text-align:center"><svg viewBox="0 0 400 220" style="width:100%"><rect width="400" height="220" fill="#eef2ff"/><circle cx="200" cy="110" r="46" fill="#6366f1"/>${[
          [70, 50],
          [330, 50],
          [70, 170],
          [330, 170],
        ]
          .map(
            (c) =>
              `<circle cx="${c[0]}" cy="${c[1]}" r="26" fill="#a5b4fc"/><path d="M200 110L${c[0]} ${c[1]}" stroke="#818cf8" stroke-width="3"/>`,
          )
          .join(
            "",
          )}</svg><p class="c">Схема взаємодії груп препаратів</p></div>`;
      };
      R.review = {
        full: 1,
        cr: ["Перегляд роботи"],
        h: () => '<div id="rvw" style="display:contents"></div>',
        i() {
          const chip = (s) =>
            s.s == "g" && s.g != null
              ? `<span class="tag ok" style="font-size:13px;padding:4px 12px">Оцінка: ${s.g}/100</span>`
              : s.d != null
                ? `<span class="tag" style="font-size:13px;padding:4px 12px">Чернетка: ${s.d}/100</span>`
                : "";
          const rr = () => {
            const s = GS[gi],
              f = s.files[rf] || null;
            $("#rvw").innerHTML =
              `<div class="rh"><button class="ib" id="rp" title="Попередній студент" ${gi ? "" : "disabled"}>${I("ch", 'i" style="transform:rotate(180deg)')}</button><select class="inp" id="rsel" style="width:240px;height:38px">${GS.map((x, i) => `<option value="${i}"${i == gi ? " selected" : ""}>${x.n}</option>`).join("")}</select><button class="ib" id="rn" title="Наступний студент" ${gi < GS.length - 1 ? "" : "disabled"}>${I("ch")}</button>${f ? `<span class="rfn">${fico(f[1])}<b title="${f[0]}">${f[0]}</b></span>` : ""}<span class="sp"></span><span id="rch">${chip(s)}</span><button class="btn p" id="rret" ${s.s == "a" ? "disabled" : ""}>Повернути</button><div class="mw2"><button class="ib" id="rdots" title="Інші дії">···</button><div class="menu" id="rmenu" hidden><button data-a="all">Повернути всі</button><button data-a="e">Звільнити</button><button data-a="m">Позначити як відсутнє</button></div></div><button class="ib" id="rx" title="Закрити (Esc)">${I("x")}</button></div>
 <div class="rb2"><div class="pvw"><div id="pvc" style="zoom:${zm / 100}">${PV(f, s)}</div><div class="zm"><button id="zo">−</button><span class="sm" id="zv" style="min-width:42px;text-align:center">${zm}%</span><button id="zi">+</button></div></div>
 <aside class="rs"><div class="rsh"><h2 style="font-size:18px">Оцінка й відгук</h2><div class="mu" style="margin:6px 0 14px">${s.s == "a" ? "Не здано" : `Здано ${s.time}`}${s.late ? ' · <span class="rd">пізніше терміну</span>' : ""} ${s.fl ? `<span class="tag w">${s.fl == "e" ? "Звільнено" : "Відсутнє"}</span>` : ""}</div></div>
 ${s.files.length ? `<div class="rfl"><div class="lbl2">Завантажені файли (${s.files.length})</div><div class="fls">${s.files.map((x, k) => `<div class="fl2${k == rf ? " on" : ""}" data-k="${k}">${fico(x[1])}<div class="m"><b>${x[0]}</b><span class="mu sm">${FI[x[1]][2]} · ${x[2]}</span></div></div>`).join("")}</div></div>` : ""}
 <div class="gr2"><label class="fl"><span>Оцінка</span><div class="row"><input class="inp" id="rg" type="number" min="0" max="100" value="${s.d ?? ""}" placeholder="—" ${s.s == "a" ? "disabled" : ""} style="width:100px;font-size:17px;font-weight:700;text-align:center"><span class="mu">/ 100</span></div></label></div>
 <div class="cmw"><div class="row" style="margin:0 0 8px"><h3 style="margin:0">Приватні коментарі</h3><a class="btn s" href="${CHAT_URL}#user=${encodeURIComponent(s.n)}" style="margin-left:auto;display:inline-flex;align-items:center;gap:6px">${I("msg")}Відкрити в чаті</a></div><div class="cml" id="cml"><div id="lcT" data-s="${s.n}">${LCh(s.n)}</div></div><div class="cmf"><textarea class="inp" id="rc2" rows="3" placeholder="Коментар для ${s.n.split(" ")[1] || s.n}…"></textarea><div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn p s" id="rsd">Надіслати</button></div></div></div></aside></div>`;
            {
              const c = $("#cml");
              c.scrollTop = c.scrollHeight;
            }
            $("#rp").onclick = () => {
              gi--;
              rf = 0;
              rr();
            };
            $("#rn").onclick = () => {
              gi++;
              rf = 0;
              rr();
            };
            $("#rsel").onchange = (e) => {
              gi = +e.target.value;
              rf = 0;
              rr();
            };
            $("#rx").onclick = () => (location.hash = "grading");
            $$(".fl2").forEach(
              (e) =>
                (e.onclick = () => {
                  rf = +e.dataset.k;
                  rr();
                }),
            );
            $("#rg").oninput = (e) => {
              s.d = e.target.value === "" ? null : +e.target.value;
              $("#rch").innerHTML = chip(s);
            };
            $("#rret").onclick = () => {
              if (s.d == null || s.d < 0 || s.d > 100)
                return toast("Вкажіть оцінку від 0 до 100");
              s.g = s.d;
              s.s = "g";
              LC.grade(s.n, s.g);
              delete s.fl;
              toast("Оцінку повернуто студенту");
              rr();
            };
            const sd = () => {
              const v = $("#rc2").value.trim();
              if (v) {
                LC.comment(s.n, v);
                rr();
              }
            };
            $("#rsd").onclick = sd;
            $("#rc2").onkeydown = (e) => {
              if (e.key == "Enter" && (e.ctrlKey || e.metaKey)) sd();
            };
            const mn = $("#rmenu");
            $("#rdots").onclick = (e) => {
              e.stopPropagation();
              mn.hidden = !mn.hidden;
            };
            mn.onclick = (e) => {
              const a = e.target.dataset.a;
              if (!a) return;
              if (a == "all") {
                let n = 0;
                GS.forEach((x) => {
                  if (x.s == "t" && x.d != null) {
                    x.g = x.d;
                    x.s = "g";
                    LC.grade(x.n, x.g);
                    n++;
                  }
                });
                toast(
                  n
                    ? `Повернено робіт: ${n}`
                    : "Немає робіт з виставленою оцінкою",
                );
              } else {
                s.fl = a;
                toast(
                  a == "e"
                    ? "Студента звільнено від завдання"
                    : "Позначено як відсутнє",
                );
              }
              rr();
            };
            const z = (v) => {
              zm = Math.max(50, Math.min(200, zm + v));
              $("#pvc").style.zoom = zm / 100;
              $("#zv").textContent = zm + "%";
            };
            $("#zo").onclick = () => z(-10);
            $("#zi").onclick = () => z(10);
          };
          rr();
        },
      };

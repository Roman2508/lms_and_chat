/* Сторінка #quizset — налаштування тесту */
      /* =====================================================================
         СТОРІНКА 1. Налаштування тесту
         ===================================================================== */
      const qSecs = [["g", "Загальні"], ["t", "Час"], ["m", "Оцінка"], ["l", "Структура"], ["b", "Поведінка питань"], ["r", "Перегляд результатів"], ["a", "Доступ"]];
      const qOpt = (arr, v) => arr.map(([k, t]) => `<option value="${k}"${String(k) == String(v) ? " selected" : ""}>${t}</option>`).join("");
      const qFld = (l, c, hint = "", cls = "", k = "") => `<label class="fl ${cls}"><span>${l}</span>${c}${hint ? `<small>${hint}</small>` : ""}${k ? `<div class="qz-err" data-e="${k}"></div>` : ""}</label>`;
      const qTg = (k, l, on, hint = "") => `<div class="fr" data-t="${k}"><span>${l}${hint ? `<small>${hint}</small>` : ""}</span><button type="button" class="sw${on ? " on" : ""}" aria-label="${l}"></button></div>`;
      R.quizset = {
        cr: ["Курси", "Фармація", "Фармакологія", "Тест до теми 1", "Налаштування"],
        h: () => {
          const S = QSET,
            rv = [["attempt", "Спроба"], ["right", "Правильно / неправильно"], ["marks", "Бали"], ["spec", "Відгук до відповіді"], ["gen", "Загальний відгук"], ["ans", "Правильна відповідь"]],
            cols = ["Під час спроби", "Одразу після", "Пізніше, поки тест відкритий", "Після закриття"];
          return `${QH("set")}<div class="qz-set"><div class="card qz-nav" id="qsn">${qSecs.map(([k, t], i) => `<a data-k="${k}" class="${i ? "" : "on"}">${t}</a>`).join("")}</div>
<form class="qz-form" id="qsf" onsubmit="return false">
<div class="card" id="qs-g"><div class="ch"><h2>Загальні</h2></div><div class="cb fg">${qFld("Назва тесту", `<input class="inp" data-k="name" value="${qx(S.name)}">`, "", "w", "name")}${qFld("Опис", `<textarea class="inp" rows="3" data-k="desc">${qx(S.desc)}</textarea>`, "", "w")}<div class="w">${qTg("showDesc", "Показувати опис на сторінці курсу", S.showDesc)}</div></div></div>
<div class="card" id="qs-t"><div class="ch"><h2>Час</h2></div><div class="cb fg">${qFld("Відкрити з", `<input class="inp" type="datetime-local" data-k="open" value="${S.open}">`)}${qFld("Закрити після", `<input class="inp" type="datetime-local" data-k="close" value="${S.close}">`, "", "", "close")}<div class="w">${qTg("limOn", "Обмежити час на спробу", S.limOn)}</div>${qFld("Тривалість", `<div class="row" style="gap:8px"><input class="inp" type="number" min="1" data-k="limit" value="${S.limit}" style="width:100px"><select class="inp" data-k="limUnit" style="width:auto">${qOpt([["min", "хвилин"], ["h", "годин"]], S.limUnit)}</select></div>`, "", "", "limit")}${qFld("Коли час вичерпано", `<select class="inp" data-k="overdue">${qOpt([["auto", "Спроба надсилається автоматично"], ["grace", "Додатковий час для надсилання"], ["zero", "Незавершена спроба не зараховується"]], S.overdue)}</select>`)}<div id="qs-grace" class="w">${qFld("Додатковий час, хвилин", `<input class="inp" type="number" min="1" data-k="grace" value="${S.grace}" style="width:120px">`)}</div></div></div>
<div class="card" id="qs-m"><div class="ch"><h2>Оцінка</h2></div><div class="cb fg">${qFld("Максимальна оцінка", `<input class="inp" type="number" min="1" data-k="max" value="${S.max}">`, "", "", "max")}${qFld("Прохідний бал", `<input class="inp" type="number" min="0" data-k="pass" value="${S.pass}">`, "Поріг, нижче якого тест не зараховується", "", "pass")}${qFld("Кількість спроб", `<select class="inp" data-k="attempts">${qOpt([["0", "Необмежено"], ["1", "1"], ["2", "2"], ["3", "3"], ["5", "5"]], S.attempts)}</select>`)}${qFld("Підсумкова оцінка за спроби", `<select class="inp" data-k="method">${qOpt([["best", "Найвища оцінка"], ["avg", "Середня оцінка"], ["first", "Перша спроба"], ["last", "Остання спроба"]], S.method)}</select>`)}</div></div>
<div class="card" id="qs-l"><div class="ch"><h2>Структура</h2></div><div class="cb fg">${qFld("Питань на сторінці", `<select class="inp" data-k="per">${qOpt([["1", "1"], ["2", "2"], ["3", "3"], ["5", "5"], ["10", "10"], ["0", "Усі на одній"]], S.per)}</select>`, "Застосовується під час перепагінації у вкладці «Питання»")}${qFld("Навігація", `<select class="inp" data-k="nav">${qOpt([["free", "Вільна — можна повертатися до питань"], ["seq", "Послідовна — без повернення назад"]], S.nav)}</select>`)}<div class="w">${qTg("shuffleQ", "Перемішувати порядок питань", S.shuffleQ, "Кожен студент бачить питання в іншому порядку")}</div></div></div>
<div class="card" id="qs-b"><div class="ch"><h2>Поведінка питань</h2></div><div class="cb fg"><div class="w">${qTg("shuffleA", "Перемішувати варіанти відповідей", S.shuffleA, "Працює для питань із вибором та відповідністю")}</div>${qFld("Режим оцінювання", `<select class="inp" data-k="behavior">${qOpt([["def", "Відкладене оцінювання (результат після завершення)"], ["imm", "Негайний відгук після кожної відповіді"], ["adp", "Адаптивний режим (кілька спроб на питання)"]], S.behavior)}</select>`, "", "w")}<div id="qs-pen" class="w">${qFld("Штраф за кожну повторну спробу, %", `<input class="inp" type="number" min="0" max="100" data-k="penalty" value="${S.penalty}" style="width:120px">`, "Лише для адаптивного режиму", "", "penalty")}</div></div></div>
<div class="card" id="qs-r"><div class="ch"><h2>Перегляд результатів</h2></div><div class="cb"><div class="qz-hint" style="margin-bottom:8px">Що студент бачить у різні моменти після спроби</div><div style="overflow:auto"><table class="qz-rv"><thead><tr><th></th>${cols.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${rv.map(([k, t]) => `<tr><td>${t}</td>${cols.map((_, j) => `<td><input type="checkbox" data-r="${k}:${j}" ${S.review[k][j] ? "checked" : ""} aria-label="${t}: ${cols[j]}"></td>`).join("")}</tr>`).join("")}</tbody></table></div></div></div>
<div class="card" id="qs-a"><div class="ch"><h2>Доступ</h2></div><div class="cb fg">${qFld("Пароль до тесту", `<input class="inp" data-k="pwd" value="${qx(S.pwd)}" placeholder="Без пароля" autocomplete="off">`)}${qFld("Пауза між спробами", `<select class="inp" data-k="delay">${qOpt([["0", "Без паузи"], ["600", "10 хвилин"], ["3600", "1 година"], ["86400", "1 доба"]], S.delay)}</select>`)}${qFld("Дозволені IP-адреси", `<textarea class="inp" rows="2" data-k="ip" placeholder="Напр. 192.168.1.0/24 — по одній у рядку">${qx(S.ip)}</textarea>`, "Порожньо — без обмежень", "w")}<div class="w">${qTg("fullscreen", "Вимагати повноекранний режим", S.fullscreen, "Вихід із повноекранного режиму фіксується в журналі спроби")}</div></div></div>
<div class="save" id="qsv"><span id="qsm">Є незбережені зміни</span><span class="row"><button class="btn s" id="qsc" type="button">Скасувати</button><button class="btn s" id="qss" type="button">Зберегти</button><button class="btn p s" id="qso" type="button">Зберегти й перейти до питань</button></span></div>
</form></div>`;
        },
        i() {
          const D = JSON.parse(JSON.stringify(QSET)),
            dirty = () => JSON.stringify(D) != JSON.stringify(QSET);
          const validate = () => {
            const e = {};
            if (!D.name.trim()) e.name = "Вкажіть назву тесту";
            if (D.open && D.close && D.close <= D.open) e.close = "Час закриття має бути пізніше за час відкриття";
            if (D.limOn && !(+D.limit >= 1)) e.limit = "Вкажіть тривалість не менше 1";
            if (!(+D.max >= 1)) e.max = "Максимальна оцінка має бути не менше 1";
            if (+D.pass > +D.max) e.pass = "Прохідний бал не може перевищувати максимальну оцінку";
            if (+D.pass < 0) e.pass = "Прохідний бал не може бути від'ємним";
            if (D.behavior == "adp" && !(+D.penalty >= 0 && +D.penalty <= 100)) e.penalty = "Штраф — від 0 до 100%";
            return e;
          };
          const paint = () => {
            const e = validate(),
              bad = Object.keys(e).length;
            $$("#qsf .qz-err").forEach((n) => {
              n.textContent = e[n.dataset.e] || "";
              n.classList.toggle("on", !!e[n.dataset.e]);
            });
            $$("#qsf [data-k]").forEach((n) => n.classList.toggle("bad", !!e[n.dataset.k]));
            $("#qs-grace").style.display = D.overdue == "grace" ? "" : "none";
            $("#qs-pen").style.display = D.behavior == "adp" ? "" : "none";
            ["limit", "limUnit"].forEach((k) => ($(`[data-k=${k}]`).disabled = !D.limOn));
            $("#qsv").classList.toggle("on", dirty());
            $("#qsm").textContent = bad ? "Виправте помилки у формі: " + Object.values(e)[0] : "Є незбережені зміни";
            $("#qss").disabled = $("#qso").disabled = !!bad;
          };
          const save = () => {
            Object.assign(QSET, JSON.parse(JSON.stringify(D)));
            $("#qh1").textContent = QSET.name;
            paint();
            toast("Налаштування тесту збережено");
          };
          $("#qsf").addEventListener("input", (e) => {
            const k = e.target.dataset.k;
            if (k) D[k] = e.target.type == "number" ? e.target.value : e.target.value;
            const r = e.target.dataset.r;
            if (r) D.review[r.split(":")[0]][+r.split(":")[1]] = e.target.checked ? 1 : 0;
            paint();
          });
          $("#qsf").addEventListener("change", (e) => {
            const k = e.target.dataset.k;
            if (k) D[k] = e.target.value;
            const r = e.target.dataset.r;
            if (r) D.review[r.split(":")[0]][+r.split(":")[1]] = e.target.checked ? 1 : 0;
            paint();
          });
          $$("#qsf .fr .sw").forEach(
            (b) =>
              (b.onclick = () => {
                const k = b.closest(".fr").dataset.t;
                D[k] = D[k] ? 0 : 1;
                b.classList.toggle("on", !!D[k]);
                paint();
              }),
          );
          $("#qss").onclick = save;
          $("#qso").onclick = () => (save(), (location.hash = "quizq"));
          $("#qsc").onclick = () => go();
          $("#qsn").onclick = (e) => {
            const a = e.target.closest("[data-k]");
            if (!a) return;
            const t = $("#qs-" + a.dataset.k);
            t && t.scrollIntoView && t.scrollIntoView({ behavior: "smooth", block: "start" });
            $$("#qsn a").forEach((x) => x.classList.toggle("on", x == a));
          };
          const spy = () => {
            if (!$("#qsf")) return removeEventListener("scroll", spy);
            let cur = qSecs[0][0];
            qSecs.forEach(([k]) => {
              const t = $("#qs-" + k);
              t && t.getBoundingClientRect().top < 140 && (cur = k);
            });
            $$("#qsn a").forEach((x) => x.classList.toggle("on", x.dataset.k == cur));
          };
          addEventListener("scroll", spy, { passive: true });
          paint();
          $("#qsv").classList.remove("on");
        },
      };

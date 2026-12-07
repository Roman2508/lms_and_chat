/* Сторінка #assignment */
      const AH = (on, x = "") =>
        `<div class="row wr"><a class="ib" href="#course" title="До курсу">${I("ch", 'i" style="transform:rotate(180deg)')}</a><div><h1 style="font-size:20px">Практична 1. Класифікація лікарських засобів</h1><div class="mu sm">Фармакологія · Термін здачі: 12 жовт., 23:59</div></div>${x}</div><div class="tabs" style="margin:12px 0 14px"><a class="${on ? "" : "on"}" href="#assignment">Умова завдання</a><a class="${on ? "on" : ""}" href="#grading">Роботи студентів</a></div>`;
      const as = { f: [], t: "", s: 0 };
      R.assignment = {
        cr: ["Курси", "Фармація", "Фармакологія", "Практична 1"],
        h: () => `${AH(0, '<span class="sp"></span><span class="tag w" id="as1"></span>')}<div class="g two"><div class="g">
<div class="card"><div class="ch"><h2>Завдання</h2></div><div class="cb"><p style="margin-top:0">Складіть порівняльну таблицю основних груп лікарських засобів за фармакологічною класифікацією. Для кожної групи вкажіть механізм дії, показання, основні побічні ефекти та 2–3 приклади препаратів.</p><ul class="mu"><li>Обсяг — від 2 до 4 сторінок</li><li>Формат — DOCX або PDF</li><li>Обов'язково додайте перелік використаних джерел</li></ul><div class="fc">${I("file")}<div class="m"><b>Методичні вказівки.pdf</b><div class="mu sm">380 КБ</div></div><button class="btn s">${I("dl")}Завантажити</button></div></div></div>
<div class="card"><div class="ch"><h2>Ваше подання</h2><span class="tag" id="as2"></span></div><div class="cb" id="ab"></div></div>
<div class="card"><div class="ch"><h2>Відгук викладача</h2></div><div class="cb mu" style="text-align:center;padding:26px">Роботу ще не оцінено — відгук і бал з'являться тут</div></div></div>
<aside class="g"><div class="card"><div class="ch"><h2>Інформація</h2></div><dl class="cb kv" style="margin:0"><dt>Відкрито</dt><dd>5 жовтня, 09:00</dd><dt>Термін здачі</dt><dd>12 жовтня, 23:59</dd><dt>Залишилось</dt><dd><span class="tag w">${I("clock", 'i" style="width:13px')}2 дні 4 год</span></dd><dt>Макс. бал</dt><dd>100</dd><dt>Спроб</dt><dd>1</dd></dl></div>
<div class="card"><div class="ch"><h2>Критерії оцінювання</h2></div><div class="cb" style="padding:6px 18px">${[
          ["Повнота охоплення груп", 40],
          ["Правильність класифікації", 40],
          ["Оформлення і джерела", 20],
        ]
          .map(
            (r) => `<div class="rb"><span>${r[0]}</span><b>${r[1]}</b></div>`,
          )
          .join("")}</div></div></aside></div>`,
        i() {
          const d = () => {
            const lock = as.s;
            $("#as1").className = "tag " + (lock ? "ok" : "w");
            $("#as1").textContent = lock ? "Подано для оцінювання" : "Не здано";
            $("#as2").className = "tag " + (lock ? "ok" : "");
            $("#as2").textContent = lock ? "Подано" : "Чернетка";
            $("#ab").innerHTML =
              `<div class="dz" id="dz" style="${lock ? "display:none" : ""}">${I("up", 'i" style="width:26px;height:26px')}<div><b>Перетягніть файли сюди</b> або натисніть, щоб вибрати</div><div class="sm">Макс. 3 файли · до 20 МБ</div></div>${as.f.map((f, i) => `<div class="fc">${I("file")}<div class="m"><b>${f}</b><div class="mu sm">${lock ? "Подано" : "Завантажено"}</div></div>${lock ? "" : `<button class="btn s" data-r="${i}">${I("trash")}</button>`}</div>`).join("")}
<label class="fl" style="margin-top:14px"><span>Коментар до подання</span><textarea class="inp" rows="3" id="atx" ${lock ? "disabled" : ""}>${as.t}</textarea></label><div class="row" style="margin-top:14px;justify-content:flex-end">${lock ? '<button class="btn" id="ae">Редагувати подання</button>' : '<button class="btn p" id="asub">Здати роботу</button>'}</div>`;
            const z = $("#dz");
            if (z)
              z.onclick = () => {
                if (as.f.length < 3) {
                  as.f.push(
                    [
                      "Практична_1_Мартін.docx",
                      "Таблиця_груп_ЛЗ.pdf",
                      "Джерела.docx",
                    ][as.f.length],
                  );
                  d();
                }
              };
            $$("[data-r]").forEach(
              (b) =>
                (b.onclick = () => {
                  as.f.splice(+b.dataset.r, 1);
                  d();
                }),
            );
            const t = $("#atx");
            t.oninput = () => (as.t = t.value);
            const s = $("#asub");
            if (s)
              s.onclick = () => {
                if (!as.f.length && !as.t.trim())
                  return toast("Додайте файл або коментар");
                as.s = 1;
                d();
                toast("Роботу здано");
              };
            const e = $("#ae");
            if (e)
              e.onclick = () => {
                as.s = 0;
                d();
              };
          };
          d();
        },
      };

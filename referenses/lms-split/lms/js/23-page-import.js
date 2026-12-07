/* Сторінка #import (імпорт з Moodle) */
      R.import = {
        cr: ["Курси", "Фармація", "Фармакологія", "Імпорт"],
        h: () => `${CTB("import")}<div class="row wr" style="margin-bottom:14px"><div><h1>Імпорт</h1><div class="mu">Фармакологія · перенесення структури курсу та матеріалів</div></div></div>
<div class="g two"><div class="g"><div class="card"><div class="ch"><h2>1. Джерело</h2></div><div class="cb g"><div class="seg" id="ims" style="width:max-content"><button class="on" data-s="f">Файл резервної копії (.mbz)</button><button data-s="u">Напряму з Moodle</button></div>
<div class="dz" id="imf">${I("up", 'i" style="width:26px;height:26px')}<div><b>Перетягніть файл .mbz</b> або натисніть, щоб вибрати</div><div class="sm">До 500 МБ</div></div>
<div class="fg" id="imu" style="display:none"><label class="fl w"><span>Адреса курсу в Moodle</span><input class="inp" placeholder="https://moodle.example.edu/course/view.php?id=123"></label><label class="fl w"><span>Токен доступу (веб-сервіс Moodle)</span><input class="inp" type="password" placeholder="••••••••••••"></label></div></div></div>
<div class="card"><div class="ch"><h2>2. Що імпортувати</h2></div><div class="cb">${["Структура курсу (теми та їхні елементи)", "Матеріали та файли", "Тести та банк питань", "Завдання", "Форуми", "Налаштування курсу"].map((t) => `<label class="fr"><span>${t}</span><input type="checkbox" checked style="accent-color:var(--ac);width:16px;height:16px"></label>`).join("")}
<div class="fl" style="margin-top:14px"><span>Вкладені розділи (підтеми) з Moodle</span><label class="row" style="margin:6px 0"><input type="radio" name="sub" checked style="accent-color:var(--ac)">Перенести елементи в тему, назву підтеми зберегти як текстовий напис</label><label class="row"><input type="radio" name="sub" style="accent-color:var(--ac)">Створити з кожної підтеми окрему тему</label></div></div></div>
<div class="card"><div class="ch"><h2>3. Попередній перегляд</h2><span class="tag a">6 тем · 42 елементи · 87 файлів</span></div><div>${[
          ["Вступ", 3],
          ["Тема 1. Загальна фармакологія", 14, "є підтеми: 2"],
          ["Тема 2. Протизапальні засоби", 11],
          ["Тема 3. Антибактеріальні засоби", 9, "є підтеми: 1"],
          ["Тема 4. Серцево-судинні засоби", 3],
          ["Підсумковий контроль", 2],
        ]
          .map(
            (r) =>
              `<div class="it"><span class="m"><b>${r[0]}</b></span>${r[2] ? `<span class="tag w">${r[2]}</span>` : ""}<span class="tag">${r[1]} елем.</span></div>`,
          )
          .join("")}</div></div>
<div id="imp" class="card cb" style="display:none"></div><div class="row" style="justify-content:flex-end"><a class="btn" href="#course">Скасувати</a><button class="btn p" id="imb">Імпортувати</button></div></div>
<aside class="g"><div class="card"><div class="ch"><h2>Як це працює</h2></div><div class="cb mu sm" style="display:grid;gap:10px"><div>Структура курсу в системі має <b>два рівні</b>: теми (акордіони) та їхні елементи. Підтеми з Moodle переносяться згідно з обраним правилом.</div><div>Папки Moodle імпортуються як окремі елементи «Папка».</div><div>Наявний вміст курсу не видаляється: імпортовані теми додаються в кінець.</div></div></div></aside></div>`,
        i() {
          $$("#ims button").forEach(
            (b) =>
              (b.onclick = () => {
                $$("#ims button").forEach((x) =>
                  x.classList.toggle("on", x == b),
                );
                const f = b.dataset.s == "f";
                $("#imf").style.display = f ? "" : "none";
                $("#imu").style.display = f ? "none" : "";
              }),
          );
          $("#imf").onclick = () => toast("Вибір файлу — лише UI");
          $("#imb").onclick = () => {
            const bx = $("#imp"),
              st = [
                "Читання архіву",
                "Створення тем",
                "Імпорт елементів",
                "Перенесення файлів",
              ];
            let v = 0;
            bx.style.display = "";
            $("#imb").disabled = true;
            tm = setInterval(() => {
              v += 4;
              const k = Math.min(3, Math.floor(v / 26));
              bx.innerHTML =
                v >= 100
                  ? `<div class="row"><span class="t" style="color:var(--ok)">${I("ck")}</span><div><b>Імпорт завершено</b><div class="mu sm">Додано 6 тем, 42 елементи, 87 файлів</div></div><span class="sp"></span><a class="btn p s" href="#course">До курсу</a></div>`
                  : `<div class="row"><b class="sp">${st[k]}…</b><span class="mu sm">${v}%</span></div><div class="bar" style="margin-top:10px"><i style="width:${v}%"></i></div>`;
              if (v >= 100) {
                clearInterval(tm);
                toast("Імпорт — лише UI-макет");
              }
            }, 90);
          };
        },
      };

/* Сторінка #settings */
      const tg = (l, on) =>
        `<div class="fr"><span>${l}</span><button class="sw${on ? " on" : ""}"></button></div>`;
      R.settings = {
        cr: ["Курси", "Фармація", "Фармакологія", "Налаштування"],
        h: () => `${CTB("settings")}<div class="row wr" style="margin-bottom:14px"><div><h1>Налаштування курсу</h1><div class="mu">Фармакологія · зміни застосовуються після збереження</div></div></div>
<div class="g" style="grid-template-columns:200px 1fr;align-items:start"><div class="card" style="position:sticky;top:12px;padding:8px">${["Загальні", "Опис і зображення", "Формат курсу", "Вигляд", "Завершення", "Групи"].map((t, i) => `<a class="it" style="border:0;border-radius:10px;${i ? "" : "background:var(--acs);color:var(--ac);font-weight:600"}">${t}</a>`).join("")}</div>
<form class="g" id="sf" onsubmit="return false">
<div class="card"><div class="ch"><h2>Загальні</h2></div><div class="cb fg"><label class="fl w"><span>Повна назва курсу</span><input class="inp" value="Фармакологія"></label><label class="fl"><span>Коротка назва</span><input class="inp" value="PHARM-2026"></label><label class="fl"><span>Категорія</span><select class="inp">${Object.values(
          CN,
        )
          .map((n, i) => `<option${i ? "" : " selected"}>${n}</option>`)
          .join(
            "",
          )}</select></label><label class="fl"><span>Дата початку</span><input class="inp" type="date" value="2026-09-01"></label><label class="fl"><span>Дата завершення</span><input class="inp" type="date" value="2027-01-31"></label>
<div class="w">${tg("Показувати курс у каталозі", 1)}</div></div></div>
<div class="card"><div class="ch"><h2>Опис і зображення</h2></div><div class="cb g"><div><div class="fl"><span>Опис курсу</span></div><div class="tb"><button>B</button><button><i>I</i></button><button>•</button><button>${I("link", 'i" style="width:15px')}</button></div><textarea class="inp" rows="4">Курс охоплює загальну та спеціальну фармакологію: фармакокінетику, фармакодинаміку, класифікацію та застосування основних груп лікарських засобів.</textarea></div>
<div><div class="fl"><span>Обкладинка курсу</span></div><div class="row" style="align-items:flex-start;gap:20px;flex-wrap:wrap"><div id="cpv" style="width:230px;border-radius:14px;overflow:hidden;flex:none">${cv(ccol, "pill")}</div><div class="sp" style="min-width:260px"><div class="seg" id="cmode" style="width:max-content;margin-bottom:12px"><button type="button" class="on" data-m="c">Кольоровий шаблон</button><button type="button" data-m="i">Власне зображення</button></div>
<div id="cpal" class="swg">${GR.map((g, i) => `<button type="button" class="swc${i == ccol ? " on" : ""}" data-c="${i}" title="Шаблон ${i + 1}" style="background:linear-gradient(135deg,${g[0]},${g[1]})">${I("ck")}</button>`).join("")}</div>
<div class="dz" id="cimg" style="display:none">${I("img")}<div><b>Перетягніть зображення або натисніть</b></div><div class="sm">PNG, JPG · рекомендовано 1200×600</div></div><small style="display:block;color:var(--mu);font-size:11.5px;margin-top:8px">Колір використовується, коли власне зображення не завантажено</small></div></div></div></div></div></div>
<div class="card"><div class="ch"><h2>Формат і вигляд</h2></div><div class="cb"><div class="fg"><label class="fl"><span>Формат курсу</span><select class="inp"><option>Теми</option><option>Тижні</option></select></label><label class="fl"><span>Кількість тем</span><input class="inp" type="number" value="10" min="1"></label></div>${tg("Показувати оцінки студентам", 1)}${tg("Показувати приховані теми як згорнуті", 0)}</div></div>
<div class="card"><div class="ch"><h2>Завершення та групи</h2></div><div class="cb">${tg("Відстеження виконання елементів", 1)}<div class="fg" style="margin-top:6px"><label class="fl"><span>Режим груп</span><select class="inp"><option>Без груп</option><option>Окремі групи</option><option>Видимі групи</option></select></label><label class="fl"><span>Теги</span><input class="inp" value="фармація, 2 курс"></label></div></div></div>
<div class="save" id="sv"><span>Є незбережені зміни</span><span class="row"><button class="btn s" id="sc">Скасувати</button><button class="btn p s" id="ss">Зберегти зміни</button></span></div></form></div>`,
        i() {
          const m = () => $("#sv").classList.add("on");
          let pend = ccol;
          $$("#sf input,#sf select,#sf textarea").forEach(
            (e) => (e.oninput = m),
          );
          $$("#sf .sw").forEach(
            (b) =>
              (b.onclick = () => {
                b.classList.toggle("on");
                m();
              }),
          );
          $$(".swc").forEach(
            (b) =>
              (b.onclick = () => {
                pend = +b.dataset.c;
                $$(".swc").forEach((x) => x.classList.toggle("on", x == b));
                $("#cpv").innerHTML = cv(pend, "pill");
                m();
              }),
          );
          $$("#cmode button").forEach(
            (b) =>
              (b.onclick = () => {
                $$("#cmode button").forEach((x) =>
                  x.classList.toggle("on", x == b),
                );
                const c = b.dataset.m == "c";
                $("#cpal").style.display = c ? "" : "none";
                $("#cimg").style.display = c ? "none" : "";
              }),
          );
          $("#cimg").onclick = () => {
            toast("Завантаження зображення — лише UI");
            m();
          };
          $("#sc").onclick = () => go();
          $("#ss").onclick = () => {
            ccol = pend;
            $("#sv").classList.remove("on");
            toast("Налаштування збережено");
          };
        },
      };

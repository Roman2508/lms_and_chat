/* Дані курсу (CT2), дерево, переміщення, drag&drop, меню «+» */
      const TYC = {
        file: ["#3b82f6", "file"],
        url: ["#06b6d4", "link"],
        page: ["#14b8a6", "book"],
        assign: ["#f97316", "assign"],
        quiz: ["#8b5cf6", "quiz"],
        forum: ["#ec4899", "msg"],
        folder: ["#f59e0b", "file"],
      };
      const I_ = (t, n, m, h, x) => ({ t, n, m, h, ...x }),
        S_ = (n, ...ch) => ({ t: "sec", n, ch });
      const CT2 = [
        S_(
          "Вступ",
          I_("file", "Силабус курсу", "PDF · 240 КБ", 0, { dn: 1 }),
          I_("forum", "Оголошення", "Форум новин курсу", 0, { dn: 1 }),
          I_("url", "Вступне відео", "Зовнішнє посилання", 0, { dn: 1 }),
        ),
        S_(
          "Тема 1. Загальна фармакологія",
          I_(
            "label",
            "Матеріали теми відкриваються після проходження вступного тесту.",
          ),
          S_(
            "Лекції",
            I_(
              "file",
              "Лекція 1. Всмоктування та розподіл",
              "PDF · 1,2 МБ",
              0,
              { dn: 1 },
            ),
            I_(
              "page",
              "Конспект: біотрансформація та виведення",
              "Сторінка · 12 хв",
              0,
              { dn: 1 },
            ),
            I_("file", "Лекція 2. Механізми дії", "PDF · 980 КБ"),
          ),
          S_(
            "Практичні заняття",
            I_(
              "assign",
              "Практична 1. Класифікація лікарських засобів",
              "Термін: 12 жовт., 23:59",
              "#assignment",
            ),
            I_(
              "assign",
              "Практична 1.2 (чернетка)",
              "Термін не встановлено",
              "#assignment",
              { hid: 1 },
            ),
            I_("folder", "Збірка задач", "Папка · 4 файли"),
          ),
          I_("url", "Довідник лікарських засобів", "Зовнішнє посилання"),
          I_("quiz", "Тест до теми 1", "10 питань · 20 хв", "#quiz", {
            lock: 1,
          }),
        ),
        S_(
          "Тема 2. Протизапальні засоби",
          S_(
            "Лекції",
            I_("file", "Лекція 3. НПЗЗ", "PDF · 980 КБ"),
            I_("page", "Конспект: глюкокортикоїди", "Сторінка · 9 хв"),
          ),
          I_(
            "assign",
            "Лабораторна 1. Рецептура",
            "Термін: 26 жовт., 23:59",
            "#assignment",
          ),
          I_("quiz", "Контрольний тест", "15 питань · 30 хв", "#quiz"),
        ),
        S_(
          "Підсумковий контроль",
          I_("forum", "Консультація перед екзаменом", "Форум"),
          I_("quiz", "Екзаменаційний тест", "30 питань · 60 хв", "#quiz", {
            lock: 1,
          }),
        ),
      ];
      let _u = 0;
      const uid = () => "n" + ++_u,
        asg = (n) => {
          n.id = uid();
          (n.ch || []).forEach(asg);
          return n;
        };
      CT2.forEach(asg);
      const done = new Set(),
        cc = new Set();
      let ccol = 0;
      const eachN = (a, f) =>
        a.forEach((n) => {
          f(n);
          n.ch && eachN(n.ch, f);
        });
      eachN(CT2, (n) => {
        n.dn && done.add(n.id);
      });
      /* find -> {n, arr, i, par}; par = батьківський вузол (null для теми верхнього рівня) */
      const find = (id, a = CT2, par = null) => {
        for (let i = 0; i < a.length; i++) {
          const n = a[i];
          if (n.id == id) return { n, arr: a, i, par };
          if (n.ch) {
            const r = find(id, n.ch, n);
            if (r) return r;
          }
        }
        return null;
      };
      const secs = (a = CT2) =>
          a.flatMap((n) => (n.t == "sec" ? [n.id, ...secs(n.ch)] : [])),
        lv = (n) =>
          n.t == "sec" ? n.ch.flatMap(lv) : n.t == "label" ? [] : [n.id];
      /* Перенесення вузла. Правила: тема — лише на верхній рівень; підкатегорія — лише в тему; матеріал — в тему або підкатегорію. Вкладеність максимум дворівнева. */
      const mv = (id, par, idx) => {
        const a = find(id);
        if (!a) return false;
        const sec = a.n.t == "sec";
        if (par == "root") {
          if (!sec || a.par) return false;
        } else {
          const P = find(par);
          if (!P || P.n.t != "sec" || a.n.id == par) return false;
          if (sec && (!a.par || P.par)) return false;
        }
        const dest = par == "root" ? CT2 : find(par).n.ch;
        a.arr.splice(a.i, 1);
        if (dest === a.arr && a.i < idx) idx--;
        dest.splice(idx, 0, a.n);
        return true;
      };
      const DN = {
        file: ["Нова лекція", "Файл"],
        page: ["Нова сторінка", "Сторінка"],
        assign: ["Нове завдання", "Термін не встановлено", "#assignment"],
        quiz: ["Новий тест", "Питань: 0", "#quiz"],
        url: ["Нове посилання", "Зовнішнє посилання"],
        forum: ["Новий форум", "Форум"],
        folder: ["Нова папка", "Папка · 0 файлів"],
        label: ["Новий напис", ""],
      };
      const MAT = [
        ["file", "Лекція / файл"],
        ["page", "Сторінка"],
        ["assign", "Завдання"],
        ["quiz", "Тест"],
        ["url", "Посилання"],
        ["forum", "Форум"],
        ["folder", "Папка"],
        ["label", "Напис"],
      ];
      /* картка курсу + вкладки: показуються на всіх сторінках курсу, тому картка не зникає при перемиканні */
      const CHERO = () =>
        `<div class="hero card">${cv(ccol, "pill", "hv")}<div class="tx"><h1>Фармакологія</h1><div class="row" style="margin-top:6px"><i class="ini">ЗТ</i>Зубрицька Т.Р., Приступко О.М. · 42 студенти</div></div></div>`;
      const CTB = (a, m = 0) =>
        `${CHERO()}<div class="tabs" style="margin-top:${m}px">${[
          ["course", "Курс"],
          ["participants", "Учасники"],
          ["gb", "Журнал"],
          ["tasks", "Завдання"],
          ["settings", "Налаштування"],
          ["import", "Імпорт"],
        ]
          .map(
            (t) =>
              `<a class="${a == t[0] ? "on" : ""}" href="#${R[t[0]] ? t[0] : "course"}">${t[1]}</a>`,
          )
          .join("")}</div>`;
      /* «+» між елементами: par — id контейнера (root | id теми | id підкатегорії), i — позиція вставки, ctx: t = теми, s = всередині теми, m = всередині підкатегорії */
      const slot = (par, i, ctx, end, empty) =>
        `<div class="ins${ctx == "t" ? " t" : ""}${ctx == "t" && !i ? " f" : ""}${end ? " end" : ""}${empty ? " empty" : ""}" data-par="${par}" data-idx="${i}" data-ctx="${ctx}">${empty ? `<button class="ae" data-add>${I("plus")}${ctx == "t" ? "Додати тему" : "Додати елемент"}</button>` : `<div class="iz"><button class="ib2" data-add title="Додати">${I("plus")}</button></div>`}</div>`;
      const lst = (a, par, ctx, d) =>
        a
          .map((c, i) => (ctx == "t" || i ? slot(par, i, ctx) : "") + cx(c, d))
          .join("") + slot(par, a.length, ctx, 1, !a.length);
      const dh = `<span class="dh" title="Перетягнути">${I("grip")}</span>`,
        ed = `<span class="ed" data-ren title="Перейменувати">${I("edit")}</span>`;
      function cx(n, d) {
        if (n.t == "label")
          return `<div class="lb" data-nid="${n.id}">${dh}<span class="nm sp">${n.n}</span>${ed}</div>`;
        if (n.t == "sec") {
          const L = lv(n),
            dn = L.filter((k) => done.has(k)).length,
            ctx = d ? "m" : "s";
          return `<div class="cs d${d}${cc.has(n.id) ? " cl" : ""}" data-sp="${n.id}" data-nid="${n.id}"><div class="csh">${dh}<button class="ar" data-c="${n.id}">${I("cv", "i cv2")}</button><span class="sp nm">${n.n}</span><span class="tag ${L.length && dn == L.length ? "ok" : ""}">${dn}/${L.length}</span>${ed}</div>${n.ch.length ? slot(n.id, 0, ctx) : ""}<div class="cb2"><div>${lst(n.ch, n.id, ctx, d + 1)}</div></div></div>`;
        }
        const t = TYC[n.t];
        return `<div class="it${n.hid ? " hid" : ""}" data-nid="${n.id}">${dh}<span class="t" style="--c:${t[0]}">${I(t[1])}</span><a class="m" href="${n.h || "#course"}"><b class="nm">${n.n}</b><span class="mu sm">${n.m || ""}</span></a>${n.hid ? '<span class="tag">Приховано</span>' : ""}${n.lock ? '<span class="tag w">' + I("eyeoff") + "Сховано від студентів</span>" : ""}${ed}<button class="ck${done.has(n.id) ? " on" : ""}" data-k="${n.id}">${I("ck")}</button></div>`;
      }
      const ixr = () =>
        CT2.map(
          (s) =>
            `<a class="ixl" data-ix="${s.id}">${s.n}</a>` +
            s.ch
              .filter((c) => c.t == "sec")
              .map(
                (c) =>
                  `<a class="ixl" data-ix="${c.id}" style="padding-left:22px;font-size:12.5px">${c.n}</a>`,
              )
              .join(""),
        ).join("");
      let am = null,
        amS = null;
      const closeAm = () => {
        am && am.remove();
        am = null;
        amS && amS.classList.remove("on");
        amS = null;
      };
      document.addEventListener("click", (e) => {
        if (am && !am.contains(e.target) && !e.target.closest("[data-add]"))
          closeAm();
      });
      document.addEventListener("keydown", (e) => {
        e.key == "Escape" && closeAm();
      });
      addEventListener("hashchange", closeAm);
      document.addEventListener(
        "scroll",
        (e) => {
          am && !am.contains(e.target) && closeAm();
        },
        true,
      );

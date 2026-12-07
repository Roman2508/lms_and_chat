/* Ядро: тема, іконки, хелпери ($, I), навігація, реєстр сторінок R, toast */
      try {
        const t = localStorage.getItem("lms.theme");
        if (t) document.documentElement.dataset.theme = t;
      } catch (e) {}
      const P = {
        eyeoff: "M17.9 17.9A10.5 10.5 0 0 1 12 19c-6.4 0-10-7-10-7a18 18 0 0 1 4.1-4.9M9.9 5.2A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a18 18 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2M3 3l18 18",
        grip: "M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01",
        book: "M4 19V6a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zM8 8h7M8 12h5",
        pill: "M10.5 20.5l-7-7a4.9 4.9 0 0 1 7-7l7 7a4.9 4.9 0 0 1-7 7zM8.5 8.5l7 7",
        flask: "M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3",
        leaf: "M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19l8-8",
        dna: "M7 3c0 6 10 6 10 12s-10 6-10 6M17 3c0 6-10 6-10 12M8.5 7h7M8.5 17h7",
        bug: "M9 9h6v8a3 3 0 0 1-6 0zM9 13H4M15 13h5M9 9L7 5M15 9l2-4",
        code: "M8 8l-5 4 5 4M16 8l5 4-5 4M14 5l-4 14",
        globe:
          "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
        users:
          "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a7 7 0 0 1 4 6",
        search: "M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM21 21l-5-5",
        grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
        list: "M4 6h16M4 12h16M4 18h16",
        ch: "M9 6l6 6-6 6",
        cv: "M6 9l6 6 6-6",
        ck: "M5 12l5 5 9-10",
        clock: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
        file: "M6 3h9l4 4v14H6zM9 12h7M9 16h7",
        link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
        msg: "M4 5h16v11H9l-5 4z",
        assign: "M5 4h14v16H5zM9 9h6M9 13h6M9 17h3",
        quiz: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17v.2",
        flag: "M5 21V4M5 5h12l-2 4 2 4H5",
        up: "M12 16V4M7 9l5-5 5 5M5 20h14",
        x: "M6 6l12 12M18 6L6 18",
        plus: "M12 5v14M5 12h14",
        dl: "M12 4v11M7 11l5 5 5-5M5 20h14",
        edit: "M4 20h4L19 9l-4-4L4 16z",
        home: "M4 11l8-7 8 7v9H4z",
        trash: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13",
        img: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9.5v.1",
      };
      const I = (k, c = "i") =>
        `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${P[k]}"/></svg>`;
      const $ = (s) => document.querySelector(s),
        $$ = (s) => [...document.querySelectorAll(s)];
      const CHAT_URL = "chat.html"; /* чат — окремий файл */
      const NV = [
        [
          "LMS",
          [
            ["courses", "Список курсів", "book"],
            ["mycourses", "Мої курси", "home"],
            ["category", "Категорія", "grid"],
          ],
        ],
        ["Спілкування", [["chat", "Чат", "msg"]]],
        [
          "Курс «Фармакологія»",
          [
            ["course", "Курс", "book"],
            ["participants", "Учасники", "users"],
            ["tasks", "Завдання курсу", "assign"],
            ["qbank", "Банк питань", "book"],
            ["settings", "Налаштування курсу", "edit"],
            ["import", "Імпорт", "dl"],
            ["assignment", "Завдання", "assign"],
            ["quiz", "Тестування", "quiz"],
            ["grading", "Перевірка робіт", "ck"],
            ["quizset", "Налаштування тесту", "edit"],
            ["quizq", "Питання тесту", "list"],
            ["review", "Перегляд роботи", "file"],
          ],
        ],
      ];
      nav.innerHTML = NV.map(
        (g) =>
          `<div class="lbl">${g[0]}</div>` +
          g[1]
            .map(
              (a) =>
                `<a href="${a[0] == "chat" ? CHAT_URL : "#" + a[0]}" data-r="${a[0]}">${I(a[2])}${a[1]}${a[0] == "chat" ? '<em class="lc-nbd" id="lcNavBadge" hidden></em>' : ""}</a>`,
            )
            .join(""),
      ).join("");
      sbt.innerHTML = I("list");
      sbt.onclick = () => {
        const a = $(".app");
        innerWidth <= 820
          ? a.classList.toggle("open")
          : a.classList.toggle("hide");
      };
      const R = {}; /* реєстр сторінок: R.<hash> = {cr, h, i} */
      function toast(t) {
        const e = document.createElement("div");
        e.className = "md";
        e.style.cssText =
          "position:fixed;left:50%;bottom:28px;transform:translateX(-50%);width:auto;padding:12px 20px;z-index:50";
        e.textContent = t;
        document.body.append(e);
        setTimeout(() => e.remove(), 2000);
      }

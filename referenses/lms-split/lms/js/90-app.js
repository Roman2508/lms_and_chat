/* Запуск: бейдж чату, роутер go(), перемикач теми */
      /* ===== зв'язок з чатом =====
         Чат живе в окремому файлі (CHAT_URL). Лічильник непрочитаних приходить
         через localStorage ("lms.chat.unread"), який оновлює chat.html. */
      lcHdrBtn.innerHTML = I("msg") + '<em class="lc-cbd" id="lcHdrBadge" hidden></em>';
      const lcSync = () => {
        let n = 5;
        try {
          const v = localStorage.getItem("lms.chat.unread");
          if (v !== null) n = +v || 0;
        } catch (e) {}
        const t = n > 99 ? "99+" : n;
        [lcNavBadge, lcHdrBadge].forEach((e) => {
          e.hidden = !n;
          e.textContent = t;
        });
      };
      addEventListener("storage", (e) => e.key == "lms.chat.unread" && lcSync());
      addEventListener("pageshow", lcSync);
      lcSync();
      function go() {
        if (location.hash == "#chat") return location.replace(CHAT_URL);
        clearInterval(tm);
        const k = R[location.hash.slice(1)]
            ? location.hash.slice(1)
            : "courses",
          r = R[k];
        v.innerHTML = r.h();
        r.i && r.i();
        $$("#nav a").forEach((a) => a.classList.toggle("on", a.dataset.r == k));
        document.body.classList.toggle("rv", !!r.full);
        $(".app").classList.remove("open");
        const c = typeof r.cr == "function" ? r.cr() : r.cr;
        cr.innerHTML = c
          .map((t, i) => {
            const a = Array.isArray(t);
            return i == c.length - 1
              ? `<b>${a ? t[0] : t}</b>`
              : `<a href="#${i ? "category" : "courses"}"${a ? ` data-p="${t[1]}"` : ""}>${a ? t[0] : t}</a><span>/</span>`;
          })
          .join("");
        scrollTo(0, 0);
      }
      document.addEventListener("click", () => {
        const m = document.getElementById("rmenu");
        if (m) m.hidden = true;
      });
      addEventListener("keydown", (e) => {
        if (e.key == "Escape" && location.hash == "#review")
          location.hash = "grading";
      });
      addEventListener("hashchange", go);
      go();
      th.onclick = () => {
        const r = document.documentElement,
          d = r.dataset.theme
            ? r.dataset.theme == "dark"
            : matchMedia("(prefers-color-scheme:dark)").matches;
        r.dataset.theme = d ? "light" : "dark";
        try {
          localStorage.setItem("lms.theme", r.dataset.theme);
        } catch (e) {}
      };

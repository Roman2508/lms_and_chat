/* Міст LMS ↔ чат (LC) */
      /* =====================================================================
         Міст LMS ↔ чат (chat.html). Приватні коментарі до завдань і повернені
         оцінки йдуть у чат; відповіді студента з чату показуються тут.
         Обмін — через localStorage: "lms.chat.outbox" (LMS → чат) та
         "lms.chat.v1" (стан чату, лише читання).
         ===================================================================== */
      const LC = (() => {
        const OUT = "lms.chat.outbox",
          ST = "lms.chat.v1",
          FILE = decodeURIComponent(location.pathname.split("/").pop() || "") || "index.html",
          AS = { kind: "assignment", id: "as1", courseId: "pharm", title: "Практична 1. Класифікація лікарських засобів", href: FILE + "#review" };
        const rd = (k, d) => {
          try {
            const v = JSON.parse(localStorage.getItem(k));
            return v == null ? d : v;
          } catch (e) {
            return d;
          }
        };
        const out = (ev) => {
          const q = rd(OUT, []);
          q.push({ id: "e" + Date.now() + Math.random().toString(36).slice(2, 6), ts: Date.now(), ctx: AS, ...ev });
          try {
            localStorage.setItem(OUT, JSON.stringify(q));
          } catch (e) {}
        };
        const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
        const hm = (ts) => {
          if (!ts) return "";
          const d = new Date(ts),
            p = (x) => String(x).padStart(2, "0");
          return d.toDateString() == new Date().toDateString() ? p(d.getHours()) + ":" + p(d.getMinutes()) : p(d.getDate()) + "." + p(d.getMonth() + 1);
        };
        const legacy = (name) => ((typeof GS != "undefined" && GS.find((x) => x.n == name)) || {}).cm || [];
        /* тред «студент ↔ викладач» щодо цього завдання: коментарі, відповіді на них, оцінки */
        const thread = (name) => {
          const st = rd(ST, null),
            items = [],
            seen = new Set();
          if (st && st.dir) {
            const uid = Object.keys(st.dir).find((id) => st.dir[id].n == name || st.dir[id].s == name),
              ch = uid && st.chats.find((c) => c.type == "direct" && c.members.includes(uid));
            if (ch) {
              const inT = new Set();
              st.msgs
                .filter((m) => m.chatId == ch.id && !m.deleted)
                .sort((a, b) => a.ts - b.ts)
                .forEach((m) => {
                  const c = m.ctx;
                  if (c && c.id == AS.id) inT.add(m.id);
                  else if (m.replyTo && inT.has(m.replyTo)) inT.add(m.id);
                  else return;
                  c && c.evt && seen.add(c.evt);
                  items.push(
                    c && c.kind == "grade"
                      ? { k: "grade", text: m.text, ts: m.ts }
                      : { k: "msg", mine: m.author == st.me, text: m.text || (m.voice ? "🎤 Голосове повідомлення" : ""), ts: m.ts },
                  );
                });
            }
          }
          rd(OUT, [])
            .filter((e) => e.student == name && !seen.has(e.id))
            .forEach((e) =>
              items.push(e.k == "grade" ? { k: "grade", text: "Роботу оцінено: " + e.score + " / " + e.max, ts: e.ts, pending: 1 } : { k: "msg", mine: true, text: e.text, ts: e.ts, pending: 1 }),
            );
          legacy(name).forEach((t) => items.some((i) => i.mine && i.text == t) || items.push({ k: "msg", mine: true, text: t, ts: 0 }));
          return items.sort((a, b) => a.ts - b.ts);
        };
        const html = (name) => {
          const first = name.split(" ")[1] || name,
            items = thread(name);
          return items.length
            ? items
                .map((i) => {
                  const t = hm(i.ts) + (i.pending ? (hm(i.ts) ? " · " : "") + "ще не в чаті" : "");
                  return i.k == "grade"
                    ? `<div class="mu sm" style="text-align:center;margin:8px 0">🏅 ${esc(i.text)}${t ? " · " + t : ""}</div>`
                    : `<div class="cm"${i.mine ? "" : ' style="background:var(--acs)"'}><div class="mu sm">${i.mine ? "Ви" : esc(first)}${t ? " · " + t : ""}</div>${esc(i.text)}</div>`;
                })
                .join("")
            : '<div class="mu sm">Коментарів ще немає</div>';
        };
        const refresh = () => {
          const el = document.getElementById("lcT");
          if (!el) return;
          el.innerHTML = html(el.dataset.s);
          const box = el.closest("#cml");
          box && (box.scrollTop = box.scrollHeight);
        };
        addEventListener("storage", (e) => (e.key == ST || e.key == OUT) && refresh());
        return {
          comment: (student, text) => out({ k: "comment", student, text }),
          grade: (student, score) => out({ k: "grade", student, score, max: 100 }),
          html,
          thread,
          refresh,
        };
      })();
      const LCh = (name) => LC.html(name);

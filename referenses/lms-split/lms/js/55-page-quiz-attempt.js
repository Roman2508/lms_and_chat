/* Сторінка #quiz — проходження тесту */
      const QZ = [
        {
          t: "s",
          p: 2,
          q: "Який із наведених препаратів належить до нестероїдних протизапальних засобів?",
          o: ["Ібупрофен", "Амоксицилін", "Омепразол", "Лоратадин"],
          a: [0],
        },
        {
          t: "m",
          p: 2,
          q: "Оберіть усі антибіотики групи пеніцилінів:",
          o: ["Ампіцилін", "Амоксицилін", "Азитроміцин", "Цефтріаксон"],
          a: [0, 1],
        },
        {
          t: "s",
          p: 1,
          q: "Парафармацевтика — це лише лікарські засоби за рецептом.",
          o: ["Правда", "Хибно"],
          a: [1],
        },
        {
          t: "s",
          p: 2,
          q: "Механізм дії ацетилсаліцилової кислоти — необоротне інгібування:",
          o: [
            "Циклооксигенази",
            "Фосфодіестерази",
            "Н⁺/К⁺-АТФази",
            "Ацетилхолінестерази",
          ],
          a: [0],
        },
        {
          t: "i",
          p: 2,
          q: "Яка максимальна добова доза парацетамолу для дорослого (у грамах)?",
          a: "4",
        },
      ];
      let qs;
      const fm = (s) =>
        String(Math.floor(s / 60)).padStart(2, "0") +
        ":" +
        String(s % 60).padStart(2, "0");

      R.quiz = {
        cr: ["Курси", "Фармація", "Фармакологія", "Тест до теми 1"],
        h: () =>
          `<div class="row wr"><div><h1>Тест до теми 1</h1><div class="mu">Фармакологія · спроба 1 з 2</div></div><div class="sp"></div><span class="tm" id="tm">${I("clock")}<span id="tv"></span></span></div><div class="g two" style="margin-top:16px"><div id="qb"></div><aside class="card cb" id="qa"></aside></div>`,
        i() {
          qs = {
            i: 0,
            a: QZ.map(() => []),
            x: QZ.map(() => ""),
            f: QZ.map(() => 0),
            e: 0,
            t: 1182,
          };
          const ans = (i) => qs.a[i].length || qs.x[i].trim();
          const r = () => {
            const q = QZ[qs.i],
              i = qs.i;
            $("#qb").innerHTML =
              `<div class="card cb"><div class="row"><span class="tag a">Питання ${i + 1} з ${QZ.length}</span><span class="mu sm">${q.p} бали</span><span class="sp"></span><button class="btn s" id="qf">${I("flag")}${qs.f[i] ? "Зняти позначку" : "Позначити"}</button></div><h2 style="margin:16px 0 4px;font-size:19px;line-height:1.4">${q.q}</h2>${q.t == "m" ? '<div class="mu sm">Оберіть усі правильні відповіді</div>' : ""}${q.t == "i" ? `<input class="inp" id="qi" style="margin-top:14px;max-width:240px" placeholder="Ваша відповідь" value="${qs.x[i]}">` : q.o.map((o, k) => `<div class="qo ${q.t}${qs.a[i].includes(k) ? " on" : ""}" data-k="${k}"><i>${qs.a[i].includes(k) ? I("ck") : ""}</i>${o}</div>`).join("")}
 <div class="row" style="margin-top:22px"><button class="btn" id="qp" ${i ? "" : "disabled"}>← Назад</button><span class="sp"></span>${i < QZ.length - 1 ? '<button class="btn p" id="qx">Далі →</button>' : '<button class="btn p" id="qe">Завершити спробу</button>'}</div></div>`;
            $("#qa").innerHTML =
              `<h3 style="margin-bottom:12px">Навігація</h3><div class="qn">${QZ.map((_, k) => `<button data-n="${k}" class="${ans(k) ? "an " : ""}${k == i ? "cu " : ""}${qs.f[k] ? "fg2" : ""}">${k + 1}</button>`).join("")}</div><div class="mu sm" style="margin-top:14px;display:grid;gap:4px"><span>● Відповідь надано · <b>${QZ.filter((_, k) => ans(k)).length}</b> з ${QZ.length}</span><span style="color:var(--warn)">● Позначено · ${qs.f.filter(Boolean).length}</span></div><button class="btn p" style="width:100%;margin-top:14px" id="qe2">Завершити спробу</button>`;
            $("#qf").onclick = () => {
              qs.f[i] ^= 1;
              r();
            };
            $$(".qo").forEach(
              (o) =>
                (o.onclick = () => {
                  const k = +o.dataset.k;
                  if (q.t == "m") {
                    const a = qs.a[i];
                    a.includes(k) ? a.splice(a.indexOf(k), 1) : a.push(k);
                  } else qs.a[i] = [k];
                  r();
                }),
            );
            const qi = $("#qi");
            if (qi)
              qi.oninput = () => {
                qs.x[i] = qi.value;
                $$(".qn button")[i].classList.toggle("an", !!qi.value.trim());
              };
            $$(".qn button").forEach(
              (b) =>
                (b.onclick = () => {
                  qs.i = +b.dataset.n;
                  r();
                }),
            );
            const n = $("#qx"),
              p = $("#qp");
            if (n)
              n.onclick = () => {
                qs.i++;
                r();
              };
            p.onclick = () => {
              qs.i--;
              r();
            };
            $$("#qe,#qe2").forEach((b) => b && (b.onclick = fin));
          };
          const fin = () => {
            const u = QZ.filter((_, k) => !ans(k)).length,
              o = document.createElement("div");
            o.className = "ov";
            o.innerHTML = `<div class="md"><h2>Завершити спробу?</h2><p class="mu">Відповідей надано: <b>${QZ.length - u}</b> з ${QZ.length}.${u ? ` <span style="color:var(--warn)">Без відповіді: ${u}.</span>` : ""} Після завершення змінити відповіді не можна.</p><div class="row" style="justify-content:flex-end"><button class="btn" id="mc">Повернутись</button><button class="btn p" id="mo">Завершити</button></div></div>`;
            document.body.append(o);
            $("#mc").onclick = () => o.remove();
            $("#mo").onclick = () => {
              o.remove();
              res();
            };
          };
          const res = () => {
            qs.e = 1;
            let sc = 0,
              mx = 0;
            const L = QZ.map((q, k) => {
              mx += q.p;
              const ok =
                q.t == "i"
                  ? qs.x[k].trim() == q.a
                  : JSON.stringify([...qs.a[k]].sort()) == JSON.stringify(q.a);
              if (ok) sc += q.p;
              return [q.q, ok];
            });
            const pc = Math.round((sc / mx) * 100);
            $("#tm").remove();
            $(".two").innerHTML =
              `<div class="card cb" style="grid-column:1/-1"><div class="row wr" style="gap:24px"><div class="ring" style="--p:${pc};margin:0"><b>${pc}%</b></div><div><h2 style="font-size:22px">Спробу завершено</h2><div class="mu">Результат: <b>${sc}</b> з ${mx} балів</div></div><span class="sp"></span><a class="btn" href="#course">До курсу</a></div><div style="margin-top:16px">${L.map((l, k) => `<div class="it"><span class="t" style="--c:${l[1] ? "#16a34a" : "#dc2626"}">${I(l[1] ? "ck" : "x")}</span><span class="m"><b>${k + 1}. ${l[0]}</b></span><span class="tag ${l[1] ? "ok" : "b"}">${l[1] ? "Правильно" : "Неправильно"}</span></div>`).join("")}</div></div>`;
          };
          $("#tv").textContent = fm(qs.t);
          tm = setInterval(() => {
            if (qs.e) return;
            qs.t--;
            const e = $("#tv");
            if (!e) return;
            e.textContent = fm(qs.t);
            $("#tm").classList.toggle("lo", qs.t < 300);
            if (qs.t <= 0) res();
          }, 1000);
          r();
        },
      };

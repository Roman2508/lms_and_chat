/* Сторінка #course (перегляд + редагування) */
      R.course = {
        cr: ["Курси", "Фармація", "Фармакологія"],
        h: () => `${CTB("course")}
<div class="g two"><div><div class="row wr" style="margin-bottom:12px"><button class="btn s" id="ca">Згорнути все</button><span class="sp"></span><span class="mu sm">Режим редагування</span><button class="sw on" id="em"></button></div><div id="cs" class="edit">${lst(CT2, "root", "t", 0)}</div></div>
<aside class="g" style="position:sticky;top:12px;align-self:start"><div class="card cb" style="text-align:center"><h3 style="margin-bottom:12px">Ваш прогрес</h3><div class="ring" id="rg"><b id="rp"></b></div><div class="mu sm" id="rc" style="margin-top:10px"></div></div>
<div class="card"><div class="ch"><h2>Зміст курсу</h2></div><div id="ixb" style="padding:8px;max-height:340px;overflow:auto">${ixr()}</div></div></aside></div>`,
        i() {
          const cs = $("#cs");
          const up = () => {
            const A = CT2.flatMap(lv),
              k = A.filter((x) => done.has(x)).length,
              pc = A.length ? Math.round((k / A.length) * 100) : 0;
            rg.style.setProperty("--p", pc);
            rp.textContent = pc + "%";
            rc.textContent = `Виконано ${k} з ${A.length} елементів`;
          };
          const rd = () => {
            cs.innerHTML = lst(CT2, "root", "t", 0);
            ixb.innerHTML = ixr();
            up();
          };
          up();
          const tags = (el) => {
            for (
              let s = el.closest(".cs");
              s;
              s = s.parentElement.closest(".cs")
            ) {
              const L = lv(find(s.dataset.nid).n),
                dn = L.filter((y) => done.has(y)).length,
                t = s.querySelector(":scope>.csh .tag");
              t.textContent = dn + "/" + L.length;
              t.classList.toggle("ok", L.length > 0 && dn == L.length);
            }
          };
          /* перейменування прямо в тексті */
          const rename = (id) => {
            const el = cs.querySelector(`[data-nid="${id}"] .nm`);
            if (!el || el.isContentEditable) return;
            const old = el.textContent;
            el.contentEditable = "true";
            el.focus();
            const r = document.createRange();
            r.selectNodeContents(el);
            const sel = getSelection();
            sel.removeAllRanges();
            sel.addRange(r);
            const fin = (ok) => {
                el.removeEventListener("blur", onb);
                el.removeAttribute("contenteditable");
                const t = el.textContent.replace(/\s+/g, " ").trim(),
                  nv = ok && t ? t : old;
                el.textContent = nv;
                find(id).n.n = nv;
                ixb.innerHTML = ixr();
              },
              onb = () => fin(true);
            el.addEventListener("blur", onb);
            el.onkeydown = (e) => {
              if (e.key == "Enter") {
                e.preventDefault();
                el.blur();
              } else if (e.key == "Escape") {
                e.preventDefault();
                fin(false);
              }
            };
            el.onpaste = (e) => {
              e.preventDefault();
              document.execCommand(
                "insertText",
                false,
                e.clipboardData.getData("text/plain"),
              );
            };
          };
          /* додавання */
          const add = (par, idx, kind) => {
            const arr = par == "root" ? CT2 : find(par).n.ch;
            if (kind == "sec" && par != "root" && find(par).par) return;
            let n;
            if (kind == "sec")
              n = {
                t: "sec",
                n: par == "root" ? "Нова тема" : "Нова підкатегорія",
                ch: [],
              };
            else {
              const D = DN[kind];
              n = { t: kind, n: D[0], m: D[1], h: D[2] };
            }
            asg(n);
            arr.splice(idx, 0, n);
            if (par != "root") cc.delete(par);
            rd();
            const el = cs.querySelector(`[data-nid="${n.id}"]`);
            el && el.scrollIntoView({ block: "nearest", behavior: "smooth" });
            rename(n.id);
          };
          const mbt = (k, ic, c, t) =>
            `<button data-a="${k}"><i style="--c:${c}">${I(ic)}</i>${t}</button>`;
          const openAm = (btn, s) => {
            closeAm();
            const ctx = s.dataset.ctx,
              par = s.dataset.par,
              idx = +s.dataset.idx;
            am = document.createElement("div");
            am.className = "am";
            am.innerHTML =
              (ctx == "t"
                ? `<div class="ah">Структура</div>${mbt("sec", "list", "#f59e0b", "Тема (акордіон)")}`
                : ctx == "s"
                  ? `<div class="ah">Структура</div>${mbt("sec", "list", "#f59e0b", "Підкатегорія (акордіон)")}<hr><div class="ah">Матеріал</div>`
                  : `<div class="ah">Матеріал</div>`) +
              (ctx == "t"
                ? ""
                : MAT.map((m) =>
                    mbt(
                      m[0],
                      TYC[m[0]] ? TYC[m[0]][1] : "file",
                      TYC[m[0]] ? TYC[m[0]][0] : "#64748b",
                      m[1],
                    ),
                  ).join(""));
            document.body.appendChild(am);
            const r = btn.getBoundingClientRect();
            am.style.left =
              Math.min(
                Math.max(8, r.left + r.width / 2 - 122),
                innerWidth - 252,
              ) + "px";
            let top = r.bottom + 6;
            if (top + am.offsetHeight > innerHeight - 8)
              top = Math.max(8, r.top - am.offsetHeight - 6);
            am.style.top = top + "px";
            amS = s;
            s.classList.add("on");
            am.onclick = (e) => {
              const b = e.target.closest("[data-a]");
              if (!b) return;
              closeAm();
              add(par, idx, b.dataset.a);
            };
          };
          cs.onclick = (e) => {
            const ad = e.target.closest("[data-add]");
            if (ad) {
              openAm(ad, ad.closest(".ins"));
              return;
            }
            const rn = e.target.closest("[data-ren]");
            if (rn) {
              rename(rn.closest("[data-nid]").dataset.nid);
              return;
            }
            if (e.target.closest('[contenteditable="true"]')) {
              e.preventDefault();
              return;
            }
            const k = e.target.closest(".ck"),
              a = e.target.closest(".ar");
            if (k) {
              const x = k.dataset.k;
              done.has(x) ? done.delete(x) : done.add(x);
              k.classList.toggle("on");
              up();
              tags(k);
            } else if (a) {
              const m = a.closest(".cs");
              m.classList.toggle("cl");
              m.classList.contains("cl")
                ? cc.add(a.dataset.c)
                : cc.delete(a.dataset.c);
            }
          };
          /* drag & drop: тягнемо за «ручку», кидаємо на лінію вставки */
          let dnd = null,
            armed = null,
            over = null,
            dw = {};
          const okFor = (s, k) =>
            k == "topic"
              ? s.dataset.ctx == "t"
              : k == "sub"
                ? s.dataset.ctx == "s"
                : s.dataset.ctx != "t";
          const markOk = () =>
            $$("#cs .ins").forEach((s) =>
              s.classList.toggle("ok", !!dnd && okFor(s, dnd.kind)),
            );
          const dwc = () => {
            clearTimeout(dw.t);
            dw = {};
          };
          const endDrag = () => {
            dwc();
            cs.classList.remove("dg", "dg-topic", "dg-sub", "dg-mat");
            $$("#cs .ok,#cs .over,#cs .dragging").forEach((x) =>
              x.classList.remove("ok", "over", "dragging"),
            );
            if (armed) {
              armed.draggable = false;
              armed = null;
            }
            dnd = null;
            over = null;
          };
          cs.addEventListener("mousedown", (e) => {
            const h = e.target.closest(".dh");
            if (!h) return;
            armed = h.closest("[data-nid]");
            armed.draggable = true;
            document.addEventListener(
              "mouseup",
              () => {
                if (!dnd && armed) {
                  armed.draggable = false;
                  armed = null;
                }
              },
              { once: true },
            );
          });
          cs.addEventListener("dragstart", (e) => {
            if (!armed || e.target !== armed) return;
            closeAm();
            const f = find(armed.dataset.nid),
              n = f.n;
            dnd = {
              id: n.id,
              kind: n.t == "sec" ? (f.par ? "sub" : "topic") : "mat",
            };
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", n.n);
            e.dataTransfer.setDragImage(
              armed.matches(".cs") ? armed.querySelector(":scope>.csh") : armed,
              16,
              16,
            );
            const el = armed;
            setTimeout(() => {
              if (!dnd) return;
              cs.classList.add("dg", "dg-" + dnd.kind);
              el.classList.add("dragging");
              markOk();
            }, 0);
          });
          cs.addEventListener("dragover", (e) => {
            if (!dnd) return;
            const s = e.target.closest(".ins.ok");
            if (s) {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              if (over !== s) {
                over && over.classList.remove("over");
                over = s;
                s.classList.add("over");
              }
              dwc();
              return;
            }
            if (over) {
              over.classList.remove("over");
              over = null;
            }
            const h = e.target.closest(".csh"),
              sc =
                h &&
                h.parentElement; /* затримка над згорнутою секцією — розгортаємо */
            if (
              sc &&
              sc.classList.contains("cl") &&
              dnd.kind != "topic" &&
              (dnd.kind == "mat" || sc.classList.contains("d0"))
            ) {
              if (dw.id != sc.dataset.nid) {
                clearTimeout(dw.t);
                dw = {
                  id: sc.dataset.nid,
                  t: setTimeout(() => {
                    sc.classList.remove("cl");
                    cc.delete(sc.dataset.nid);
                    dw = {};
                    setTimeout(markOk, 0);
                  }, 500),
                };
              }
            } else dwc();
          });
          cs.addEventListener("dragleave", (e) => {
            if (!cs.contains(e.relatedTarget) && over) {
              over.classList.remove("over");
              over = null;
            }
          });
          cs.addEventListener("drop", (e) => {
            if (!dnd) return;
            const s = e.target.closest(".ins.ok");
            if (!s) return;
            e.preventDefault();
            const id = dnd.id,
              ok = mv(id, s.dataset.par, +s.dataset.idx);
            endDrag();
            ok && rd();
          });
          cs.addEventListener("dragend", endDrag);
          $(".two aside").onclick = (e) => {
            const l = e.target.closest("[data-ix]");
            if (!l) return;
            const el = $(`[data-sp="${l.dataset.ix}"]`);
            for (let s = el; s; s = s.parentElement.closest(".cs")) {
              if (s.classList.contains("cl")) {
                s.classList.remove("cl");
                cc.delete(s.dataset.sp);
              }
            }
            el.scrollIntoView &&
              el.scrollIntoView({ behavior: "smooth", block: "start" });
          };
          em.onclick = () => {
            em.classList.toggle("on");
            cs.classList.toggle("edit", em.classList.contains("on"));
            closeAm();
          };
          ca.onclick = () => {
            const open = secs().some((x) => !cc.has(x));
            open ? secs().forEach((x) => cc.add(x)) : cc.clear();
            ca.textContent = open ? "Розгорнути все" : "Згорнути все";
            rd();
          };
        },
      };

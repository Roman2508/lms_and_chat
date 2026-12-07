/* Сторінка #category */
      let curP = "0";
      const nodeAt = (q) =>
          q.split(".").reduce((n, i, k) => (k ? n.ch[+i] : TR[+i]), null),
        all0 = (n) => [...(n.c || []), ...(n.ch || []).flatMap(all0)];
      R.category = {
        cr: () => {
          const q = [];
          return [
            "Курси",
            ...curP.split(".").map((x) => {
              q.push(x);
              return [nodeAt(q.join(".")).n, q.join(".")];
            }),
          ];
        },
        h: () => {
          const n = nodeAt(curP),
            A = all0(n),
            tch = new Set(A.flatMap((c) => c[1].split(", "))).size,
            ns = n.ch || [];
          return `<div class="card cb row wr" style="gap:16px;margin-bottom:14px"><div class="ti2">${I("book")}</div><div><div class="mu sm">${curP.includes(".") ? "Підкатегорія" : "Категорія"}</div><h1>${n.n}</h1><div class="mu">${ns.length ? ns.length + " підкатегорій · " : ""}${A.length} курсів · ${tch} викладачів</div></div><div class="sp"></div>${VM}<button class="btn s" id="ea">Розгорнути все</button><button class="btn s" id="ca">Згорнути все</button></div>
<div id="cl"></div>`;
        },
        i() {
          fq = "";
          const n = nodeAt(curP),
            ns = n.ch || [],
            pre = curP + ".",
            AQ = ns.flatMap((x, i) => ap(x, pre + i, [])),
            d = () => {
              $("#cl").innerHTML = body(ns, pre, n.c || []);
            };
          vmi(d);
          $("#cl").onclick = tgl();
          $("#ea").onclick = () => {
            AQ.forEach((x) => col.delete(x));
            d();
          };
          $("#ca").onclick = () => {
            AQ.forEach((x) => col.add(x));
            d();
          };
          d();
        },
      };
      document.addEventListener("click", (e) => {
        const a = e.target.closest("a[data-p]");
        if (!a) return;
        curP = a.dataset.p;
        fq = "";
        if (location.hash == "#category") {
          e.preventDefault();
          go();
        }
      });

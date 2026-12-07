/* Сторінка #courses */
      R.courses = {
        cr: ["Курси"],
        h: () =>
          `<div class="row wr"><div><h1>Курси</h1><div class="mu" id="sub"></div></div><div class="sp"></div><div class="inp row" style="width:290px"><span class="mu">${I("search")}</span><input id="fq" placeholder="Пошук..." style="border:0;outline:0;background:none;flex:1;min-width:0"></div>${VM}<button class="btn s" id="ea">Розгорнути все</button><button class="btn s" id="ca">Згорнути все</button><a class="btn p" href="#settings">${I("plus")}Створити курс</a></div><div id="cl" style="margin-top:14px"></div>`,
        i() {
          const d = () => {
            const k = TR.reduce((a, n) => a + cnt(n), 0);
            $("#sub").textContent = fq
              ? `Знайдено курсів: ${k}`
              : `Усього ${TOT} курсів у ${NC} категоріях`;
            $("#cl").innerHTML = k ? body(TR, "", []) : emp;
          };
          const f = $("#fq");
          f.value = fq;
          f.oninput = () => {
            fq = f.value;
            d();
          };
          vmi(d);
          $("#cl").onclick = tgl();
          $("#ea").onclick = () => {
            col.clear();
            d();
          };
          $("#ca").onclick = () => {
            AP.forEach((x) => col.add(x));
            d();
          };
          d();
        },
      };

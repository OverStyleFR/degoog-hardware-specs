import { clean } from "./values.js";

const textOf = ($, el) => {
  const copy = $(el).clone();
  copy.find("br").after(" ").remove();
  return clean(copy.text());
};

export const expandTable = ($, table) => {
  const rows = [];
  const carried = [];
  $(table)
    .find("tr")
    .filter((_, tr) => $(tr).closest("table").get(0) === table)
    .each((_, tr) => {
      const row = [];
      let col = 0;
      const takeCarried = () => {
        while (carried[col]) {
          row[col] = carried[col].cell;
          carried[col].rowsLeft -= 1;
          if (carried[col].rowsLeft === 0) delete carried[col];
          col += 1;
        }
      };
      $(tr)
        .children("th, td")
        .each((__, el) => {
          takeCarried();
          const colspan = Number.parseInt($(el).attr("colspan"), 10) || 1;
          const rowspan = Number.parseInt($(el).attr("rowspan"), 10) || 1;
          const cell = {
            text: textOf($, el),
            header: (el.name || "").toLowerCase() === "th",
            el,
          };
          for (let k = 0; k < colspan; k += 1) {
            row[col] = cell;
            if (rowspan > 1) carried[col] = { cell, rowsLeft: rowspan - 1 };
            col += 1;
          }
        });
      takeCarried();
      rows.push(row);
    });
  return rows;
};

/* 人物检索模块。浏览器直接引入，Node 中使用 import "./catalog.js"。 */
globalThis.Catalog = (() => {
  "use strict";
  const collator = new Intl.Collator("zh-CN", { numeric: true, ignorePunctuation: true });
  const fold = s => s.toLowerCase().replace(/\s/g, "");

  // 每个条目至少有一个版本。系列计数只按人物累计，检索不改变这些计数。
  function prepare(items) {
    const series = new Map();
    const entries = items.map((item, index) => {
      const name = item.character || item.name;
      const files = item.versions;
      const keys = [name, item.franchise, item.kind, item.origin,
        files.some(v => v.review) ? "待核对" : "", ...(item.aliases || []), item.folderBase,
        ...files.flatMap(f => [f.swf, f.author, f.state, f.source, f.materialMatch,
          f.brief, f.effect, ...(f.searchNames || [])])];
      if (item.franchise) series.set(item.franchise, (series.get(item.franchise) || 0) + 1);
      return { ...item, name, index: item.id ?? index, keys: fold(keys.join(" ")) };
    });
    return { entries, series };
  }

  function seriesCounts({ series }) {
    return [...series].sort(([a, n], [b, m]) => m - n || collator.compare(a, b));
  }

  function search({ entries, series }, query = "", franchise = "", sort = "series") {
    const q = fold(query);
    const bySeries = (a, b) => series.get(b) - series.get(a) || collator.compare(a, b);
    return entries.filter(item => (!q || item.keys.includes(q)) &&
      (!franchise || item.franchise === franchise)).sort((a, b) =>
        (q ? Number(fold(b.name) === q) - Number(fold(a.name) === q) : 0) ||
        (sort === "series" ? bySeries(a.franchise, b.franchise) : 0) ||
        (sort === "versions" ? b.versions.length - a.versions.length : 0) ||
        collator.compare(a.name, b.name));
  }

  // 返回版本下标，空查询或完整人名使用封面版本。分数相同取最先出现的版本。
  function initialVersion(item, query = "") {
    const q = fold(query);
    const files = item.versions;
    if (q && fold(item.name) !== q) {
      const rank = v => {
        const state = fold(v.state || ""), author = fold(v.author || "");
        if ((v.brief || v.effect) && fold([v.brief, v.effect].join(" ")).includes(q)) return 96;
        const aliases = (v.searchNames || []).map(fold);
        const filename = fold(v.swf || "");
        const source = filename.replace(/^.{8}__/, "").replace(/\.swf$/, "");
        const score = state === q || author === q ? 10 : source === q ? 9
          : author.includes(q) || state.includes(q) ? 8 : aliases.includes(q) ? 7
          : source.includes(q) || filename.startsWith(q) ? 5 : aliases.some(n => n.includes(q)) ? 3 : 0;
        return score && score * 10 + (v.preview ? 3 : 0) + (v.author ? 2 : 0);
      };
      const scores = files.map(rank);
      const highest = Math.max(...scores);
      if (highest > 0) return scores.indexOf(highest);
    }
    return item.coverIndex ?? 0;
  }

  // 同形态的多个版本按原始顺序编号，避免切换时标签相同。
  function versionLabels(item) {
    const seen = new Map();
    const labels = item.versions.map(v => {
      const form = v.state || v.brief || "";
      const num = (seen.get(form) || 0) + 1;
      seen.set(form, num);
      return { form, num };
    });
    return labels.map(({ form, num }) => {
      const label = labels.length > 5 ? form || item.name : [item.name, form].filter(Boolean).join(" · ");
      return label + (seen.get(form) > 1 ? " · " + num : "");
    });
  }

  return { fold, prepare, seriesCounts, search, initialVersion, versionLabels };
})();

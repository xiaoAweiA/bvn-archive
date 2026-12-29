/* BVN 档案馆 — select screen themed browser */
(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const QUARK_SHARE = {
    chars: "https://pan.quark.cn/s/41b55de670c1",
    maps: "https://pan.quark.cn/s/e2651d23613d",
    assists: "https://pan.quark.cn/s/f00a116b4828",
    lists: "https://pan.quark.cn/s/a99aad0bad17",
  };
  const quarkDir = (share, fid) => fid ? `${share}#/list/share/${encodeURIComponent(fid)}` : share;

  const TIERS = ["S+", "S", "A", "B", "C", "D", "E"];
  const SORTS = [
    { id: "rank", label: "强度排行" },
    { id: "name", label: "名称 A→Z" },
    { id: "swf", label: "SWF 数量" },
  ];

  const state = {
    data: null,
    franchise: "__all__",
    tier: "__all__",
    sort: "rank",
    page: 1,
    pageSize: 99999,
  };


  const FLAG_TEXT = {
    hijack_engine: "劫持引擎（hijackEngine）",
    load_bytes: "Loader.loadBytes 动态加载代码",
    allow_code_import: "allowCodeImport 允许代码导入",
    engine_class_rewrite: "改写引擎类",
    hide_target: "让目标隐藏",
    engine_rewrite: "改写引擎逻辑",
    force_win: "强制判胜",
    force_wins: "强制判胜",
    time_stop: "时间停止",
    lock_state: "锁定状态",
    lock_input: "锁定输入",
    lock_action: "锁定动作",
    drain_target: "抽空目标资源",
    target_invincible: "目标无敌",
    stat_manip: "篡改数值",
    fake_invincible: "伪无敌",
    kill_hpZero: "血量归零",
    kill_hpLiteral: "直接改血量常量",
    kill_hpSub: "扣血函数",
    kill_hpExpr: "血量表达式",
    kill_loseHp: "强制 loseHp",
    kill_loseLots: "大量扣血",
    kill_addHpNeg: "负回血",
    kill_die: "直接 die()",
    kill_fakeDIE: "伪 DIE 事件",
    kill_fakeBeHit: "伪造受击",
    kill_mcCtrlBeHit: "操控受击控制器",
    powerrate_set: "改 powerRate",
    defenseHit_null: "跳过防御判定",
    gameCtrl_extra: "GameCtrl 额外操作",
    hurtHit_null: "跳过受击逻辑",
    armorSuper: "霸体",
    invFrame: "无敌帧",
    noDamage: "免伤",
    heal: "回血",
    catchMove: "抓取移动",
    breakDef: "破防",
    ghostStep: "瞬步",
    freeze: "冻结",
    replaceSkill: "替换技能",
    longHurt: "长硬直",
    wankai: "卍解",
    highSpeed: "高速",
    invTarget: "目标无敌",
  };
  function flagList(s) {
    return String(s || "").split("|").filter(Boolean).map(f => FLAG_TEXT[f] || f);
  }

  const tierClass = (t) => "tier-" + String(t || "").replace("+", "plus");
  const spriteUrl = (c) => (c && c.sprite ? encodeURI(c.sprite) : "");
  const ATLAS = { cols: 24, cellW: 128, cellH: 96 };
  const atlasSprite = (c) => {
    if (!c || c.atlasIdx == null) return null;
    const col = c.atlasIdx % ATLAS.cols, row = Math.floor(c.atlasIdx / ATLAS.cols);
    return { url: "assets/sprites/atlas.webp", x: col * ATLAS.cellW, y: row * ATLAS.cellH, w: ATLAS.cellW, h: ATLAS.cellH };
  };

  function openOverlay(html) {
    const ov = $("#overlay");
    $("#overlay-body").innerHTML = html;
    ov.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeOverlay() {
    $("#overlay").hidden = true;
    $("#overlay-body").innerHTML = "";
    document.body.style.overflow = "";
  }

  function filteredChars() {
    let arr = state.data.chars;
    if (state.franchise !== "__all__") arr = arr.filter((c) => c.franchise === state.franchise);
    if (state.tier !== "__all__") arr = arr.filter((c) => (c.bestTier || c.tier) === state.tier);
    arr = arr.slice();
    if (state.sort === "rank") arr.sort((a, b) => (a.rank || 9e9) - (b.rank || 9e9));
    else if (state.sort === "name") arr.sort((a, b) => a.character.localeCompare(b.character, "zh-CN"));
    else if (state.sort === "swf") arr.sort((a, b) => b.swfCount - a.swfCount);
    return arr;
  }

  function renderFranchises() {
    const counts = new Map();
    for (const c of state.data.chars) counts.set(c.franchise, (counts.get(c.franchise) || 0) + 1);
    const items = [{ name: "__all__", label: "全部系列", n: state.data.chars.length }]
      .concat(Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, label: name, n })));
    $("#franchise-list").innerHTML = items
      .map((it) => `<button class="fr-item ${it.name === state.franchise ? "active" : ""}" data-fr="${esc(it.name)}" title="${esc(it.label)}"><span class="fname">${esc(it.label)}</span><span class="fnum">${it.n}</span></button>`)
      .join("");
  }

  function renderTierFilter() {
    const btns = [{ id: "__all__", label: "全", cls: "" }].concat(TIERS.map((t) => ({ id: t, label: t, cls: t === "S+" ? "tier-Splus" : "" })));
    $("#tier-filter").innerHTML = `<div class="tier-btns">${btns.map((b) => `<button class="tier-btn ${b.cls} ${state.tier === b.id ? "active" : ""}" data-tier="${esc(b.id)}">${esc(b.label)}</button>`).join("")}</div>`;
  }

  function renderSortFilter() {
    $("#sort-filter").innerHTML = SORTS.map((s) => `<button class="sort-btn ${state.sort === s.id ? "active" : ""}" data-sort="${esc(s.id)}">${esc(s.label)}</button>`).join("");
  }


  let spriteObserver = null;
  function attachLazySprites() {
    if (spriteObserver) { spriteObserver.disconnect(); }
    const grid = $("#char-grid");
    const imgs = Array.from(grid.querySelectorAll("img[data-src]"));
    if (!("IntersectionObserver" in window)) {
      imgs.forEach((im) => { im.src = im.dataset.src; im.removeAttribute("data-src"); });
      return;
    }
    spriteObserver = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const im = e.target;
        im.src = im.dataset.src;
        im.removeAttribute("data-src");
        spriteObserver.unobserve(im);
      }
    }, { root: grid, rootMargin: "300px 0px" });
    imgs.forEach((im) => spriteObserver.observe(im));
  }
  function renderCharGrid() {
    const arr = filteredChars();
    const total = arr.length;
    const pages = Math.max(1, Math.ceil(total / state.pageSize));
    if (state.page > pages) state.page = pages;
    const start = (state.page - 1) * state.pageSize;
    const slice = arr.slice(start, start + state.pageSize);

    $("#char-count").textContent = `${total} 位`;
    $("#char-list-title").textContent = state.franchise === "__all__" ? "全部人物" : state.franchise;

    const grid = $("#char-grid");
    if (!slice.length) {
      grid.innerHTML = `<div class="result-empty" style="grid-column:1/-1">没有符合条件的人物</div>`;
    } else {
      grid.innerHTML = slice.map((c) => {
        const gi = state.data.chars.indexOf(c);
        const sp = spriteUrl(c);
        const at = atlasSprite(c);
        const portrait = at
          ? `<div class="sprite-sheet" role="img" aria-label="${esc(c.character)}" style="background-image:url('${at.url}');--sx:-${at.x}px;--sy:-${at.y}px"></div>`
          : "";
        return `<div class="char-card" data-idx="${gi}" title="${esc(c.character)} · ${esc(c.franchise)}">
          <span class="tier-badge ${tierClass(c.bestTier || c.tier)}">${esc(c.bestTier || c.tier)}</span>
          <div class="portrait">${portrait}<span class="noimg" ${sp ? 'style="display:none"' : ""}>${esc(c.character.trim().charAt(0) || "?")}</span></div>
          <div class="cname">${esc(c.character)}</div>
        </div>`;
      }).join("");
    }

    const pager = $("#char-pager");
    if (pages > 1) {
      const keep = [];
      for (let p = 1; p <= pages; p++) if (p === 1 || p === pages || Math.abs(p - state.page) <= 2) keep.push(p);
      let last = 0;
      const html = keep.map((p) => {
        const gap = p - last > 1 ? `<span class="gap">…</span>` : "";
        last = p;
        return `${gap}<button class="page-num ${p === state.page ? "active" : ""}" data-page="${p}">${p}</button>`;
      }).join("");
      pager.innerHTML = `<button class="arrow-btn flip" data-page="${state.page - 1}" ${state.page <= 1 ? "disabled" : ""} aria-label="上一页"></button>${html}<button class="arrow-btn" data-page="${state.page + 1}" ${state.page >= pages ? "disabled" : ""} aria-label="下一页"></button>`;
      pager.style.display = "";
    } else {
      pager.innerHTML = "";
      pager.style.display = "none";
    }
    attachLazySprites();
  }

  function showDetail(idx) {
    const c = state.data.chars[idx];
    if (!c) return;
    $$(".char-card").forEach((el) => el.classList.toggle("selected", +el.dataset.idx === idx));

    const at = atlasSprite(c);
    const faceHtml = at
      ? `<div class="sprite-sheet detail-sheet" role="img" aria-label="${esc(c.character)}" style="background-image:url('${at.url}');--sx:-${at.x}px;--sy:-${at.y}px"></div>`
      : `<span class="sprite-fallback">${esc(c.character.charAt(0))}</span>`;

    const rows = [
      ["系列", c.franchise],
      ["等级", c.bestTier || c.tier],
      ["总分", c.total],
      ["排名", "#" + c.rank],
      ["SWF 数量", c.swfCount + " 个"],
      ["机制", c.mechTier],
      ["X / H", (c.xTier || "") + " / " + (c.hTier || "")],
      ["深操作 D", c.dScore],
      ["数值 V", c.vScore],
      ["数值评分", c.numericScore],
      ["最佳代表", c.bestSwf],
      ["来源改版", (c.lastDetail && c.lastDetail.packs) ? c.lastDetail.packs.join(" / ") : "—"],
    ];
    const table = rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("");
    const det = c.lastDetail || {};
    const mechBlocks = [];
    const addBlock = (title, flags, cls) => {
      const list = flagList(flags);
      if (list.length) mechBlocks.push(`<div class="mech-block"><div class="mech-title ${cls}">${esc(title)}</div><div class="mech-tags">${list.map(x => `<span class="mech-tag">${esc(x)}</span>`).join("")}</div></div>`);
    };
    addBlock("引擎级（X）", det.xFlags, "mx");
    addBlock("代码杀 / 改写（H）", det.hFlags, "mh");
    addBlock("深操作（D）", det.dFlags, "md");
    addBlock("数值机制（M）", det.mFlags, "mm");
    const mechHtml = mechBlocks.length ? `<div class="mech-section"><h3>为什么强 · 机制</h3>${mechBlocks.join("")}</div>` : "";

    openOverlay(`
      <div class="idcard">
        <div class="idcard-photo">${faceHtml}</div>
        <div class="idcard-body">
          <h2 class="idcard-name">${esc(c.character)}</h2>
          <table class="idcard-table"><tbody>${table}</tbody></table>
          ${mechHtml}
        </div>
      </div>
      <div class="link-row">
        <a href="${quarkDir(QUARK_SHARE.chars, c.quarkFid)}" target="_blank" rel="noopener">夸克网盘 · 该人物目录</a>
        <button data-copy="${esc(c.character)}">复制角色名</button>
        <button data-close="1">关闭</button>
      </div>
      <p class="hint">人物形象取自该角色 SWF 内「站立」帧；SWF 按清单 <code>${esc(c.franchise)}/${esc(c.character)}</code> 存放</p>
    `);
  }

  function showMaps() {
    const maps = state.data.maps;
    openOverlay(`
      <div class="ov-head"><h2 class="ov-title">地图</h2><div class="ov-sub">全部 ${maps.length} 张地图 · 点击卡片直达夸克网盘对应目录</div></div>
      <div class="search-box"><input class="search-input" id="map-search" placeholder="搜索地图名…" autocomplete="off"></div>
      <div class="map-grid" id="map-grid"></div>
    `);
    const grid = $("#map-grid");
    const render = (q) => {
      const arr = q ? maps.filter((m) => (m.name + " " + m.folderBase).toLowerCase().includes(q.toLowerCase())) : maps;
      grid.innerHTML = arr.map((m) => {
        const thumb = m.thumb ? `<img loading="lazy" src="${esc(m.thumb)}" alt="">` : esc(m.name.charAt(0));
        return `<div class="map-card" data-map="${esc(m.folderBase)}"><div class="mthumb">${thumb}</div><div class="mname">${esc(m.name)}</div><div class="mmeta">${m.files.length} 文件${m.fid ? " · 夸克直达" : ""}</div></div>`;
      }).join("");
    };
    render("");
    $("#map-search").addEventListener("input", (e) => render(e.target.value));
    grid.addEventListener("click", (e) => {
      const card = e.target.closest(".map-card");
      if (!card) return;
      const m = maps.find((x) => x.folderBase === card.dataset.map);
      window.open(m && m.fid ? quarkDir(QUARK_SHARE.maps, m.fid) : QUARK_SHARE.maps, "_blank", "noopener");
    });
  }

  function showAssists() {
    const arr = state.data.assists.slice().sort((a, b) => (b.total || 0) - (a.total || 0));
    const rows = arr.map((a) => `<tr class="assist-row" data-fid="${esc(a.quarkFid || '')}" data-name="${esc(a.assist)}"><td>${esc(a.assist)}</td><td><span class="pill ${tierClass(a.tier)}">${esc(a.tier)}</span></td><td class="num">${esc(a.total)}</td><td>${esc(a.xTier)} / ${esc(a.hTier)}</td><td>${esc(a.mechTier)}</td><td class="num">${esc(a.crc)}</td><td>${esc(a.swf)}</td></tr>`).join("");
    openOverlay(`
      <div class="ov-head"><h2 class="ov-title">辅助</h2><div class="ov-sub">${arr.length} 个辅助 · 按强度排序 · 点击一行进入夸克该辅助目录</div></div>
      <div class="search-box"><input class="search-input" id="assist-search" placeholder="搜索辅助名 / CRC…" autocomplete="off"></div>
      <div class="table-wrap"><table class="bvn-table"><thead><tr><th>辅助</th><th>等级</th><th>总分</th><th>X / H</th><th>机制</th><th>CRC</th><th>SWF</th></tr></thead><tbody id="assist-body">${rows}</tbody></table></div>
    `);
    $("#assist-search").addEventListener("input", (e) => {
      const q = e.target.value.toLowerCase();
      $("#assist-body tr").forEach((tr) => { tr.hidden = !tr.textContent.toLowerCase().includes(q); });
    });
    $("#assist-body").addEventListener("click", (e) => {
      const tr = e.target.closest(".assist-row");
      if (!tr) return;
      window.open(quarkDir(QUARK_SHARE.assists, tr.dataset.fid), "_blank", "noopener");
    });
  }

  function showRanking() {
    const arr = state.data.chars.slice().sort((a, b) => (a.rank || 9e9) - (b.rank || 9e9));
    const rows = arr.slice(0, 300).map((c, i) => `<tr><td class="num">${i + 1}</td><td><span class="pill ${tierClass(c.bestTier || c.tier)}">${esc(c.bestTier || c.tier)}</span></td><td class="num">${esc(c.total)}</td><td>${esc(c.franchise)}</td><td>${esc(c.character)}</td><td>${esc(c.xTier)} / ${esc(c.hTier)}</td><td>${esc(c.mechTier)}</td><td class="num">${esc(c.swfCount)}</td></tr>`).join("");
    openOverlay(`<div class="ov-head"><h2 class="ov-title">强度排行</h2><div class="ov-sub">前 300 名 · 完整 903 名见 清单/强度排行.csv</div></div><div class="table-wrap"><table class="bvn-table"><thead><tr><th>#</th><th>等级</th><th>总分</th><th>系列</th><th>人物</th><th>X / H</th><th>机制</th><th>SWF</th></tr></thead><tbody>${rows}</tbody></table></div>`);
  }

  function showAbout() {
    const d = state.data;
    openOverlay(`
      <div class="ov-head"><h2 class="ov-title">关于 · BVN 档案馆</h2></div>
      <div class="about">
        <p>死神VS火影改版资料站：${d.chars.length} 个人物、${d.maps.length} 张地图、${d.assists.length} 个辅助，数据来自本地归档清单。人物形象取自各 SWF 内「站立」帧的像素小人；网站只做索引，不存放 SWF 本体。</p>
        <div class="about-stats">
          <div><b>${d.chars.length}</b><span>人物</span></div>
          <div><b>${d.maps.length}</b><span>地图</span></div>
          <div><b>${d.assists.length}</b><span>辅助</span></div>
          <div><b>${new Set(d.chars.map((c) => c.franchise)).size}</b><span>系列</span></div>
        </div>
        <div class="btn-row">
          <a class="btn" href="${QUARK_SHARE.maps}" target="_blank" rel="noopener">夸克 · 地图</a>
          <a class="btn" href="${QUARK_SHARE.lists}" target="_blank" rel="noopener">夸克 · 清单</a>
        </div>
      </div>
    `);
  }

  function showSearch() {
    openOverlay(`
      <div class="ov-head"><h2 class="ov-title">搜索</h2><div class="ov-sub">按人物名、系列名查找 · 回车打开第一个结果</div></div>
      <div class="search-box"><input class="search-input" id="global-search" placeholder="输入 鸣人 / 火影 / Fate / 卡卡西…" autocomplete="off"></div>
      <div class="result-list" id="global-results"><div class="result-empty">输入关键词开始搜索</div></div>
    `);
    const input = $("#global-search");
    const results = $("#global-results");
    input.focus();
    const render = () => {
      const q = input.value.trim().toLowerCase();
      if (!q) { results.innerHTML = `<div class="result-empty">输入关键词开始搜索</div>`; return; }
      const chars = state.data.chars.map((c, i) => ({ c, i })).filter(({ c }) => (c.character + " " + c.franchise).toLowerCase().includes(q)).slice(0, 30);
      const maps = state.data.maps.filter((m) => (m.name + " " + m.folderBase).toLowerCase().includes(q)).slice(0, 12);
      const rows = [];
      for (const { c, i } of chars) {
        const at = atlasSprite(c);
        rows.push(at
          ? `<div class="result-row" data-kind="char" data-idx="${i}"><div class="rimg sprite-sheet" style="background-image:url('${at.url}');--sx:-${at.x}px;--sy:-${at.y}px;--scale:36px"></div><div><div class="rname">${esc(c.character)}</div><div class="rfran">${esc(c.franchise)}</div></div><span class="rkind">${esc(c.bestTier || c.tier)} · ${esc(c.total)}</span></div>`
          : `<div class="result-row" data-kind="char" data-idx="${i}"><div class="rimg"></div><div><div class="rname">${esc(c.character)}</div><div class="rfran">${esc(c.franchise)}</div></div><span class="rkind">${esc(c.bestTier || c.tier)} · ${esc(c.total)}</span></div>`);
      }
      for (const m of maps) {
        rows.push(`<div class="result-row" data-kind="map" data-map="${esc(m.folderBase)}"><div class="rimg" style="background-image:url('${esc(m.thumb || "")}')"></div><div><div class="rname">${esc(m.name)}</div><div class="rfran">地图 · ${m.files.length} 文件</div></div><span class="rkind">地图</span></div>`);
      }
      results.innerHTML = rows.length ? rows.join("") : `<div class="result-empty">没有找到「${esc(input.value)}」</div>`;
    };
    input.addEventListener("input", render);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { const first = results.querySelector(".result-row"); if (first) first.click(); } });
    results.addEventListener("click", (e) => {
      const row = e.target.closest(".result-row");
      if (!row) return;
      if (row.dataset.kind === "char") showDetail(+row.dataset.idx);
      else {
        const m = state.data.maps.find((x) => x.folderBase === row.dataset.map);
        window.open(m && m.fid ? quarkDir(QUARK_SHARE.maps, m.fid) : QUARK_SHARE.maps, "_blank", "noopener");
      }
    });
  }

  function bindWheel() {
    const grid = $("#char-grid");
    grid.addEventListener("wheel", (e) => {
      const atBottom = grid.scrollTop + grid.clientHeight >= grid.scrollHeight - 4;
      const atTop = grid.scrollTop <= 2;
      if (e.deltaY > 0 && atBottom) {
        const pages = Math.max(1, Math.ceil(filteredChars().length / state.pageSize));
        if (state.page < pages) { e.preventDefault(); state.page++; renderCharGrid(); grid.scrollTop = 0; }
      } else if (e.deltaY < 0 && atTop) {
        if (state.page > 1) { e.preventDefault(); state.page--; renderCharGrid(); grid.scrollTop = grid.scrollHeight; }
      }
    }, { passive: false });
    $$(".side-left .scroll, .side-right .scroll").forEach((el) => {
      el.addEventListener("wheel", (e) => { el.scrollTop += e.deltaY; e.preventDefault(); }, { passive: false });
    });
  }

  function bindEvents() {
    bindWheel();
    $("#franchise-list").addEventListener("click", (e) => {
      const b = e.target.closest(".fr-item");
      if (!b) return;
      state.franchise = b.dataset.fr;
      state.page = 1;
      renderFranchises();
      renderCharGrid();
    });
    $("#tier-filter").addEventListener("click", (e) => {
      const b = e.target.closest(".tier-btn");
      if (!b) return;
      state.tier = b.dataset.tier;
      state.page = 1;
      renderTierFilter();
      renderCharGrid();
    });
    $("#sort-filter").addEventListener("click", (e) => {
      const b = e.target.closest(".sort-btn");
      if (!b) return;
      state.sort = b.dataset.sort;
      state.page = 1;
      renderSortFilter();
      renderCharGrid();
    });
    $("#char-grid").addEventListener("click", (e) => {
      const card = e.target.closest(".char-card");
      if (card) showDetail(+card.dataset.idx);
    });
    $("#char-pager").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-page]");
      if (!b || b.disabled) return;
      state.page = +b.dataset.page;
      renderCharGrid();
    });
    $$(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const kind = btn.dataset.open;
        if (kind === "search") showSearch();
        else if (kind === "maps") showMaps();
        else if (kind === "assists") showAssists();
        else if (kind === "ranking") showRanking();
        else if (kind === "about") showAbout();
      });
    });
    $("#overlay-close").addEventListener("click", closeOverlay);
    $("#overlay").addEventListener("click", (e) => { if (e.target.id === "overlay") closeOverlay(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#overlay").hidden) closeOverlay(); });
    $("#overlay").addEventListener("click", async (e) => {
      if (e.target.closest("[data-close]")) { closeOverlay(); return; }
      const b = e.target.closest("[data-copy]");
      if (!b) return;
      try {
        await navigator.clipboard.writeText(b.dataset.copy);
        const old = b.textContent;
        b.textContent = "已复制";
        setTimeout(() => { b.textContent = old; }, 1200);
      } catch (_) {}
    });
  }

  function handleHash() {
    const h = location.hash.replace(/^#/, "");
    if (!h) return;
    if (h === "maps") showMaps();
    else if (h === "assists") showAssists();
    else if (h === "ranking") showRanking();
    else if (h === "about") showAbout();
    else if (h === "search") showSearch();
    else if (h.startsWith("char=")) showDetail(+h.slice(5));
  }

  async function boot() {
    const res = await fetch("data/data.json");
    state.data = await res.json();
    $("#top-stat").textContent = `${state.data.chars.length} 人物 · ${state.data.maps.length} 地图 · ${state.data.assists.length} 辅助`;
    renderFranchises();
    renderTierFilter();
    renderSortFilter();
    renderCharGrid();
    bindEvents();
    handleHash();
    window.addEventListener("hashchange", handleHash);
  }
  boot().catch((err) => {
    document.body.insertAdjacentHTML("beforeend", `<div style="position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;background:#03050c;color:#ff6b7a;font-family:sans-serif">数据加载失败：${esc(err.message)}</div>`);
  });
})();

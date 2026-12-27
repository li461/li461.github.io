/* ==========================================================================
   通联日志：读取同目录下的 BG0FZB.adi（N1MM 默认导出名）或 qso.adi，ADIF 3.x
   - 统计：QSO 总数 / 波段 / 模式 / 最近通联
   - 筛选：波段 + 模式 + 关键词（呼号、网格、QTH、备注）
   - NOTE 栏合并 QTH / GRIDSQUARE / COUNTRY / COMMENT / NOTES
   - 找不到 ADIF 时退回内置示例数据，并在页面顶部标注
   ========================================================================== */
(function () {
  "use strict";

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const ADIF_URLS = ["BG0FZB.adi", "qso.adi"]; // N1MM 导出默认叫 BG0FZB.adi，也兼容旧的 qso.adi
  const MY_CALL = "BG0FZB"; // ADIF 里没有 STATION_CALLSIGN 时用它兜底

  /* 示例日志：仅在找不到 ADIF 文件时展示（页面顶部会有“示例数据”提示） */
  const DEMO_ADIF = `
ADIF Export from DEMO
<ADIF_VER:5>3.1.4
<PROGRAMID:4>DEMO
<EOH>
<QSO_DATE:8>20260725 <TIME_ON:6>212925 <CALL:6>BG0FHU <BAND:4>70CM <MODE:2>FM <FREQ:6>438.50 <RST_SENT:2>59 <RST_RCVD:2>59 <QTH:14>中国-新疆-库尔勒-塔指东路 <COMMENT:14>对方设备：SHKS 8600 <STATION_CALLSIGN:6>BG0FZB <LOTW_QSL_RCVD:1>Y <EOE>
`;

  const BAND_ORDER = ["160M", "80M", "60M", "40M", "30M", "20M", "17M", "15M", "12M", "10M", "6M", "2M", "70CM", "23CM"];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function freqToBand(f) {
    const table = [
      [1.8, 2, "160M"], [3.5, 4, "80M"], [5, 5.5, "60M"], [7, 7.3, "40M"], [10.1, 10.15, "30M"],
      [14, 14.35, "20M"], [18.068, 18.168, "17M"], [21, 21.45, "15M"], [24.89, 24.99, "12M"],
      [28, 29.7, "10M"], [50, 54, "6M"], [144, 148, "2M"], [420, 450, "70CM"], [1240, 1300, "23CM"],
    ];
    for (const [lo, hi, name] of table) if (f >= lo && f <= hi) return name;
    return "";
  }

  function fmtBand(b) {
    return String(b || "").toLowerCase();
  }

  /* ---------- ADIF 解析 ---------- */
  function parseAdif(text) {
    const out = [];
    const body = text.replace(/<eoh>/i, "\u0000").split("\u0000").pop() || text;
    const chunks = body.split(/<eoe>|<eor>/i);
    for (const chunk of chunks) {
      const rec = {};
      const re = /<([A-Za-z_]+)(?::(\d+))?(?::[A-Za-z])?>([^<]*)/g;
      let m;
      while ((m = re.exec(chunk))) {
        const key = m[1].toUpperCase();
        if (key === "EOH" || key === "EOE") continue;
        rec[key] = m[3].trim();
      }
      if (!rec.CALL || !rec.QSO_DATE) continue;

      const d = rec.QSO_DATE.padEnd(8, "0");
      const t = (rec.TIME_ON || "0000").padEnd(4, "0");
      const y = +d.slice(0, 4), mo = +d.slice(4, 6), da = +d.slice(6, 8);
      const hh = +t.slice(0, 2), mi = +t.slice(2, 4), ss = +(t.slice(4, 6) || 0);
      const ts = Date.UTC(y, mo - 1, da, hh, mi, ss);
      const freq = rec.FREQ ? parseFloat(rec.FREQ) : null;
      const band = (rec.BAND || (freq ? freqToBand(freq) : "") || "").toUpperCase();

      let mode = (rec.SUBMODE || rec.MODE || "—").toUpperCase();
      let qsl = "";
      if ((rec.LOTW_QSL_RCVD || "").toUpperCase() === "Y") qsl = "LoTW";
      else if ((rec.QSL_RCVD || "").toUpperCase() === "Y") qsl = "QSL";
      else if ((rec.EQSL_QSL_RCVD || "").toUpperCase() === "Y") qsl = "eQSL";

      const note = [rec.QTH, rec.GRIDSQUARE, rec.COUNTRY, rec.COMMENT, rec.NOTES]
        .filter(Boolean)
        .filter((v, i, a) => a.indexOf(v) === i)
        .join(" · ");

      out.push({
        ts,
        date: `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`,
        time: `${t.slice(0, 2)}:${t.slice(2, 4)}`,
        call: rec.CALL.toUpperCase(),
        band,
        freq,
        mode,
        rstSent: rec.RST_SENT || "",
        rstRcvd: rec.RST_RCVD || "",
        qsl,
        note,
        grid: rec.GRIDSQUARE || "",
        raw: rec,
      });
    }
    out.sort((a, b) => b.ts - a.ts);
    return out;
  }

  /* ---------- 状态与渲染 ---------- */
  const state = { band: "ALL", mode: "ALL", q: "" };
  let ALL = [];

  function bandRank(b) {
    const i = BAND_ORDER.indexOf(b);
    return i === -1 ? 99 : i;
  }

  function uniqueSorted(values, sorter) {
    return Array.from(new Set(values)).sort(sorter || ((a, b) => a.localeCompare(b)));
  }

  function buildChips() {
    const bands = uniqueSorted(ALL.map((q) => q.band).filter(Boolean), (a, b) => bandRank(a) - bandRank(b) || a.localeCompare(b));
    const modes = uniqueSorted(ALL.map((q) => q.mode).filter(Boolean));

    const bandRow = $("#band-row");
    const modeRow = $("#mode-row");
    if (bandRow) {
      bandRow.innerHTML = '<span class="label">BAND</span>' +
        [`<button type="button" class="log-chip${state.band === "ALL" ? " active" : ""}" data-band="ALL">ALL<i>${ALL.length}</i></button>`]
          .concat(bands.map((b) => {
            const n = ALL.filter((q) => q.band === b).length;
            return `<button type="button" class="log-chip${state.band === b ? " active" : ""}" data-band="${esc(b)}">${esc(fmtBand(b))}<i>${n}</i></button>`;
          })).join("");
    }
    if (modeRow) {
      modeRow.innerHTML = '<span class="label">MODE</span>' +
        [`<button type="button" class="log-chip${state.mode === "ALL" ? " active" : ""}" data-mode="ALL">ALL<i>${ALL.length}</i></button>`]
          .concat(modes.map((m) => {
            const n = ALL.filter((q) => q.mode === m).length;
            return `<button type="button" class="log-chip${state.mode === m ? " active" : ""}" data-mode="${esc(m)}">${esc(m)}<i>${n}</i></button>`;
          })).join("");
    }
  }

  function filtered() {
    const q = state.q.trim().toLowerCase();
    return ALL.filter((r) => {
      if (state.band !== "ALL" && r.band !== state.band) return false;
      if (state.mode !== "ALL" && r.mode !== state.mode) return false;
      if (q) {
        const hay = `${r.call} ${r.band} ${r.mode} ${r.note} ${r.grid} ${r.raw.COUNTRY || ""} ${r.raw.QTH || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderTable() {
    const rows = filtered();
    const body = $("#log-body");
    if (!body) return;
    const q = state.q.trim().toUpperCase();

    if (!rows.length) {
      body.innerHTML = `<tr class="log-empty-row"><td colspan="7">NO QSO MATCHED // 没有符合条件的通联记录</td></tr>`;
    } else {
      body.innerHTML = rows.map((r) => {
        const freq = r.freq ? r.freq.toFixed(3) : "—";
        const rst = (r.rstSent || r.rstRcvd) ? `${esc(r.rstSent || "—")} / ${esc(r.rstRcvd || "—")}` : "—";
        const hit = q && r.call.includes(q) ? " hit" : "";
        return `<tr>
          <td data-label="UTC"><span class="log-date">${esc(r.date)}</span><span class="log-time">${esc(r.time)} UTC</span></td>
          <td class="c-call${hit}" data-label="CALL">${esc(r.call)}</td>
          <td data-label="BAND"><span class="c-band">${esc(fmtBand(r.band) || "—")}</span><span class="c-freq">${esc(freq)}</span></td>
          <td data-label="MODE"><span class="log-mode">${esc(r.mode)}</span></td>
          <td class="col-rst" data-label="RST">${rst}</td>
          <td class="col-qsl${r.qsl ? "" : " none"}" data-label="QSL">${r.qsl ? esc(r.qsl) : "—"}</td>
          <td class="col-note" data-label="NOTE">${esc(r.note || "—")}</td>
        </tr>`;
      }).join("");
    }
    const foot = $("#log-foot");
    if (foot) {
      foot.textContent = `DISPLAY ${rows.length} / ${ALL.length} QSO · 按 UTC 时间倒序 · 共 ${uniqueSorted(ALL.map((r) => r.band).filter(Boolean)).length} 个波段 / ${uniqueSorted(ALL.map((r) => r.mode)).length} 种模式`;
    }
  }

  function renderStats(demo) {
    const bands = uniqueSorted(ALL.map((q) => q.band).filter(Boolean));
    const modes = uniqueSorted(ALL.map((q) => q.mode).filter(Boolean));
    const latest = ALL.length ? ALL[0].date : "—";

    const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    set("#stat-total", String(ALL.length));
    set("#stat-bands", String(bands.length));
    set("#stat-modes", String(modes.length));
    set("#stat-latest", latest);

    const callRec = ALL.find((r) => r.raw.STATION_CALLSIGN) || ALL.find((r) => r.raw.OPERATOR);
    const call = (callRec ? (callRec.raw.STATION_CALLSIGN || callRec.raw.OPERATOR) : "") || MY_CALL;
    const summary = $("#log-summary");
    if (summary) {
      const parts = [];
      if (call) parts.push(`呼号 <b class="call">${esc(call)}</b>`);
      parts.push(`共 <b>${ALL.length}</b> 条 QSO`);
      parts.push(`覆盖 <b>${bands.length}</b> 个波段`);
      parts.push(`最近通联 <b>${esc(latest)}</b>`);
      if (demo) parts.push(`<span style="opacity:.7">示例数据</span>`);
      summary.innerHTML = parts.join(" · ");
    }

    const note = $("#log-demo");
    if (note) note.hidden = !demo;
  }

  function bind() {
    // 筛选按钮会被重建，统一用事件委托
    const controls = $(".log-controls");
    if (controls) {
      controls.addEventListener("click", (e) => {
        const btn = e.target.closest(".log-chip");
        if (!btn) return;
        if ("band" in btn.dataset) state.band = btn.dataset.band;
        if ("mode" in btn.dataset) state.mode = btn.dataset.mode;
        buildChips();
        renderTable();
      });
    }
    const input = $("#log-search");
    if (input) input.addEventListener("input", () => {
      state.q = input.value;
      renderTable();
    });
  }

  function start(data, demo) {
    ALL = data;
    buildChips();
    renderStats(demo);
    renderTable();
    bind();
  }

  /* 优先读取真实 ADIF（依次尝试候选文件名），都失败则用示例数据 */
  (async function load() {
    for (const url of ADIF_URLS) {
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) continue;
        const qs = parseAdif(await res.text());
        if (qs.length) { start(qs, false); return; }
      } catch (e) { /* 试下一个文件 */ }
    }
    start(parseAdif(DEMO_ADIF), true);
  })();
})();

/* 凌宇的小站 · 交互脚本 — 无依赖 */
(function () {
  "use strict";

  const $ = (s, ctx) => (ctx || document).querySelector(s);
  const $$ = (s, ctx) => Array.from((ctx || document).querySelectorAll(s));

  /* ---------- 0. 开机加载动画：徽标闪烁，最少展示约 1.2s 后淡出 ---------- */
  (function bootScreen() {
    const el = $("#boot");
    if (!el) return;
    let hidden = false;
    document.documentElement.style.overflow = "hidden";
    const hide = () => {
      if (hidden) return;
      hidden = true;
      document.documentElement.style.overflow = "";
      el.classList.add("done");
      setTimeout(() => el.remove(), 650);
    };
    const minShown = new Promise((res) => setTimeout(res, 1150));
    const loaded = document.readyState === "complete"
      ? Promise.resolve()
      : new Promise((res) => window.addEventListener("load", res, { once: true }));
    Promise.all([minShown, loaded]).then(hide);
    setTimeout(hide, 4500); // 兜底
  })();

  /* ---------- 0. 文章索引（供搜索使用） ---------- */
  const POSTS = [
    {
      title: "三年！我们再出发",
      url: "/post/three-years-again.html",
      date: "2026-12-31",
      excerpt: "又到跨年夜。小站换了几套外壳，多了呼号 BG0FZB、开源的桌宠和一座信号台——三年多，从这里再出发。多喜乐，长安宁。",
      tags: ["随笔", "跨年"],
      minutes: 3,
      words: 893,
    },
    {
      title: "我的电台：BG0FZB 与泉盛 UV-K6",
      url: "/post/my-radio.html",
      date: "2026-12-25",
      excerpt: "呼号 BG0FZB 的第一篇电台笔记：泉盛 UV-K6 手台、原装天线、5 瓦功率，以及为什么先把手里的设备用明白。",
      tags: ["HAM", "无线电", "手台"],
      minutes: 3,
      words: 833,
    },
    {
      title: "把桌宠开源了：阳飙，一只住在 Windows 桌面上的灰白翼狐",
      url: "/post/linyu-pet.html",
      date: "2026-12-24",
      excerpt: "透明置顶、能拖能甩、会自己走动和碎碎念的 Electron 桌宠，从 dsh-pet 分叉成独立应用，MIT 开源。",
      tags: ["Electron", "桌宠", "开源"],
      minutes: 6,
      words: 1547,
    },
    {
      title: "Hello World",
      url: "/post/hello-world.html",
      date: "2023-01-15",
      excerpt: "Hexo 自带的第一篇文章，留着当作这个站点的起点纪念。",
      tags: ["未分类"],
      minutes: 1,
      words: 440,
    },
    {
      title: "ArchLinux 安装教程 2023 版",
      url: "/post/archlinux-install-2023.html",
      date: "2023-01-14",
      excerpt: "从烧录镜像、iwd 联网、分区挂载到安装桌面环境，一份面向新手的 Arch Linux 安装流程记录。",
      tags: ["Linux", "archlinux"],
      minutes: 9,
      words: 2160,
    },
  ];

  /* ---------- 1. 主题切换 ---------- */
  const THEME_KEY = "ly-theme";
  const root = document.documentElement;

  function getSavedTheme() {
    try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; }
  }

  function applyTheme(theme) {
    if (theme === "light" || theme === "dark") {
      root.dataset.theme = theme;
    } else {
      const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
      root.dataset.theme = prefersLight ? "light" : "dark";
    }
    $$(".theme-btn").forEach((btn) => {
      btn.setAttribute("aria-label", root.dataset.theme === "light" ? "切换到暗色模式" : "切换到亮色模式");
    });
  }

  applyTheme(getSavedTheme());

  $$(".theme-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = root.dataset.theme === "light" ? "dark" : "light";
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      applyTheme(next);
    });
  });

  window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => {
    if (!getSavedTheme()) applyTheme(null);
  });

  /* ---------- 2. 顶栏滚动状态 ---------- */
  const navWrap = $(".nav-wrap");
  if (navWrap) {
    let navScrolled = null;
    const onScroll = () => {
      const v = window.scrollY > 8;
      if (v === navScrolled) return;
      navScrolled = v;
      navWrap.classList.toggle("scrolled", v);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- 3. 入场动画 ---------- */
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window && reveals.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -30px 0px" }
    );
    reveals.forEach((el, i) => {
      el.style.transitionDelay = Math.min(i * 60, 300) + "ms";
      io.observe(el);
    });
  } else {
    reveals.forEach((el) => el.classList.add("in"));
  }

  /* ---------- 4. 搜索 ---------- */
  const modal = $("#search-modal");
  if (modal) {
    const input = $("#search-input", modal);
    const results = $("#search-results", modal);
    let selIndex = 0;

    const ICON_DOC =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="14" y2="17"/></svg>';

    function escapeHtml(str) {
      return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    }

    function render(query) {
      const q = query.trim().toLowerCase();
      const list = POSTS.filter((p) => {
        if (!q) return true;
        return (
          p.title.toLowerCase().includes(q) ||
          p.excerpt.toLowerCase().includes(q) ||
          p.tags.join(" ").toLowerCase().includes(q)
        );
      });
      selIndex = 0;

      if (!list.length) {
        results.innerHTML = '<div class="search-empty">没有找到相关文章，换个关键词试试。</div>';
        return;
      }

      results.innerHTML = list
        .map(
          (p, i) => `
        <a class="search-result${i === 0 ? " sel" : ""}" href="${p.url}">
          <span class="ico">${ICON_DOC}</span>
          <span style="min-width:0">
            <span class="tt" style="display:block">${escapeHtml(p.title)}</span>
            <span class="ss" style="display:block">${escapeHtml(p.date)} · ${escapeHtml(p.excerpt)}</span>
          </span>
          <span class="go">↵</span>
        </a>`
        )
        .join("");
    }

    function openSearch() {
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      input.value = "";
      render("");
      setTimeout(() => input.focus(), 60);
    }

    function closeSearch() {
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }

    $$(".search-btn").forEach((btn) => btn.addEventListener("click", openSearch));
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeSearch();
    });

    input.addEventListener("input", () => render(input.value));

    input.addEventListener("keydown", (e) => {
      const items = $$(".search-result", results);
      if (e.key === "ArrowDown" && items.length) {
        e.preventDefault();
        selIndex = (selIndex + 1) % items.length;
      } else if (e.key === "ArrowUp" && items.length) {
        e.preventDefault();
        selIndex = (selIndex - 1 + items.length) % items.length;
      } else if (e.key === "Enter" && items.length) {
        e.preventDefault();
        items[selIndex].click();
        return;
      } else {
        return;
      }
      items.forEach((el, i) => el.classList.toggle("sel", i === selIndex));
      items[selIndex].scrollIntoView({ block: "nearest" });
    });

    document.addEventListener("keydown", (e) => {
      const isTyping = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        modal.classList.contains("open") ? closeSearch() : openSearch();
      } else if (e.key === "Escape" && modal.classList.contains("open")) {
        closeSearch();
      } else if (e.key === "/" && !isTyping && !modal.classList.contains("open")) {
        e.preventDefault();
        openSearch();
      }
    });
  }

  /* ---------- 5. 文章页：自动目录 + 滚动高亮 ---------- */
  const prose = $(".prose");
  const tocBox = $("#toc-list");
  if (prose && tocBox) {
    const heads = $$("h2, h3", prose).filter((h) => h.textContent.trim());
    if (!heads.length) {
      tocBox.innerHTML = '<div class="toc-empty">这篇文章没有小节</div>';
    } else {
      heads.forEach((h, i) => {
        if (!h.id) h.id = "sec-" + (i + 1);
        const a = document.createElement("a");
        a.href = "#" + h.id;
        a.textContent = h.textContent.trim();
        a.className = h.tagName === "H3" ? "lv3" : "lv2";
        tocBox.appendChild(a);
      });

      const links = $$("a", tocBox);
      const setActive = (id) => links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + id));

      if ("IntersectionObserver" in window) {
        const spy = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) setActive(entry.target.id);
            });
          },
          { rootMargin: "-80px 0px -70% 0px" }
        );
        heads.forEach((h) => spy.observe(h));
      }
    }
  }

  /* ---------- 5.5 外链图片失效时替换为占位 ---------- */
  $$(".prose img").forEach((img) => {
    const markBroken = () => {
      if (img.dataset.broken) return;
      img.dataset.broken = "1";
      const ph = document.createElement("span");
      ph.className = "img-broken";
      ph.textContent = "IMG OFFLINE / 外链图片加载失败";
      img.replaceWith(ph);
    };
    img.addEventListener("error", markBroken);
    if (img.complete && img.naturalWidth === 0) markBroken();
  });

  /* ---------- 6. 代码块复制按钮 ---------- */
  $$(".prose pre").forEach((pre) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "code-copy";
    btn.textContent = "COPY";
    btn.addEventListener("click", async () => {
      const code = pre.querySelector("code");
      const text = code ? code.innerText : pre.innerText;
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = "COPIED";
        btn.classList.add("done");
      } catch (e) {
        btn.textContent = "FAILED";
      }
      setTimeout(() => {
        btn.textContent = "COPY";
        btn.classList.remove("done");
      }, 1600);
    });
    pre.appendChild(btn);
  });

  /* ---------- 7. 首页飞行视窗（A/B 端）----------
     A 端：阳飙 · 四季巡航（单条 9.5s 无缝循环，四个频道键 = 跳到对应季节）
     B 端：凌宇 & 阳飙的日常（早 / 午 / 晚 / 睡 四条短片，AUTO 依次轮播，点频道键切台）
     分流：首次访问随机 50/50 并记在 localStorage（ly-ab），同一浏览器之后一直看到同一端；
           ?ab=a / ?ab=b 仅当次预览用（不落盘）。B 端素材缺失时自动回落 A 端。 */
  (function flightPane() {
    const box = $(".flight");
    if (!box) return;
    const view = $(".flight-view", box);
    const video = $(".flight-media", box);
    if (!video) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    // 省流量模式 / 2G 网络 / 极低端机：不拉视频，只显示封面（点频道键仍可换当季海报）
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const lowData = !!(conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || "")));
    const stillOnly = () => reduce.matches || lowData;
    const clock = $(".flight-clock", box);
    const totalEl = $(".flight-total", box);
    const camEl = $(".flight-cam", box);
    const loopEl = $(".flight-loop", box);
    const tagEl = $(".ft-bl", box);
    const rack = $(".flight-rack", box);
    const rackHTML = rack ? rack.innerHTML : "";

    const A_MARKS = [0, 3.4, 5.3, 7.7, 8.95];
    // B 端素材：放进 site/assets/video/ 即生效（四条各自循环 / 裁 1280×540 / 海报 + 缩略图）
    const B_CH = [
      { name: "CH.01 早", en: "MORNING", note: "07:30 · 晨间", src: "/assets/video/daily-morning.mp4", poster: "/assets/video/daily-morning.webp", thumb: "/assets/video/daily-morning-sm.webp" },
      { name: "CH.02 午", en: "NOON", note: "12:30 · 午后", src: "/assets/video/daily-noon.mp4", poster: "/assets/video/daily-noon.webp", thumb: "/assets/video/daily-noon-sm.webp" },
      { name: "CH.03 晚", en: "EVENING", note: "19:30 · 傍晚", src: "/assets/video/daily-evening.mp4", poster: "/assets/video/daily-evening.webp", thumb: "/assets/video/daily-evening-sm.webp" },
      { name: "CH.04 睡", en: "SLEEP", note: "23:30 · 就寝", src: "/assets/video/daily-sleep.mp4", poster: "/assets/video/daily-sleep.webp", thumb: "/assets/video/daily-sleep-sm.webp" },
    ];

    let mode = "a";        // 实际生效端：a / b
    let chs = [];          // 当前机架上的频道键
    let loaded = false;    // 是否已允许拉视频
    let opened = false;    // 开屏动画只放一次
    let visible = true;
    let chIdx = -1;
    let swTimer = 0;
    let curCh = 0;         // B 端当前频道

    const setClock = (t) => { if (clock) clock.textContent = "T+" + Math.min(t, 99.9).toFixed(1).padStart(4, "0"); };

    const setActive = (idx) => {
      if (idx === chIdx) return;
      chIdx = idx;
      chs.forEach((el, i) => {
        el.classList.toggle("on", i === idx);
        el.setAttribute("aria-pressed", i === idx ? "true" : "false");
      });
    };

    const flashSwitch = () => {
      clearTimeout(swTimer);
      box.classList.remove("switching");
      void box.offsetWidth;
      box.classList.add("switching");
      swTimer = setTimeout(() => box.classList.remove("switching"), 520);
    };

    const ensureSrc = () => {
      if (mode === "b") {
        const ch = B_CH[curCh];
        if (video.getAttribute("src") !== ch.src) {
          video.poster = ch.poster;
          video.src = ch.src;
        }
      } else if (!video.getAttribute("src")) {
        video.src = video.dataset.src;
      }
    };

    const play = () => {
      if (stillOnly() || document.hidden || !visible) return;
      if (document.getElementById("boot")) return; // 开机遮罩还在：由下面的 start() 等遮罩退场后统一起播
      loaded = true;
      ensureSrc();
      const p = video.play();
      if (p && p.catch) p.catch(() => {});
    };
    const pause = () => { if (loaded && !video.paused) video.pause(); };

    /* ---------- A 端：四季巡航 ---------- */
    const hudA = (t) => {
      setClock(t);
      let idx = 0;
      for (let i = 0; i < A_MARKS.length; i++) if (t >= A_MARKS[i]) idx = i;
      if (idx === A_MARKS.length - 1) idx = 0;
      setActive(idx);
    };
    const setupA = () => {
      mode = "a";
      if (rack) rack.innerHTML = rackHTML;
      if (camEl) camEl.textContent = "sig_01 // yangbiao.flight";
      if (loopEl) loopEl.textContent = "AUTO LOOP 09.5s";
      if (tagEl) tagEl.innerHTML = '阳飙 // 四季巡航<span class="ft-opt"> · ALT 2400m</span>';
      if (totalEl) totalEl.textContent = "09.5s";
      if (view) view.style.backgroundImage = "";
      video.loop = true;
      chs = $$(".flight-rack .ch", box);
      chIdx = -1;
      chs.forEach((btn) => {
        btn.addEventListener("click", () => {
          if (mode !== "a") return;
          const t = parseFloat(btn.dataset.seek) || 0;
          if (!loaded || stillOnly()) {
            if (view && btn.dataset.poster) view.style.backgroundImage = "url('" + btn.dataset.poster + "')";
            hudA(t);
            return;
          }
          try { video.currentTime = t; } catch (e) {}
          play();
          flashSwitch();
        });
      });
      hudA(video.currentTime || 0);
    };

    /* ---------- B 端：凌宇 & 阳飙的日常 ---------- */
    const selectB = (i, auto) => {
      curCh = i;
      const ch = B_CH[i];
      setActive(i);
      if (!auto) setClock(0);
      if (stillOnly() || !loaded) {
        if (view) view.style.backgroundImage = "url('" + ch.poster + "')";
        return;
      }
      const changed = video.getAttribute("src") !== ch.src;
      ensureSrc();
      if (!auto && !changed) { try { video.currentTime = 0; } catch (e) {} }
      play();
      if (!auto) flashSwitch();
    };
    const setupB = () => {
      mode = "b";
      if (camEl) camEl.textContent = "sig_02 // linyu.daily";
      if (loopEl) loopEl.textContent = "AUTO CYCLE · 4 CH";
      if (tagEl) tagEl.textContent = "凌宇 & 阳飙 // 日常";
      if (totalEl) totalEl.textContent = "—";
      if (rack) {
        rack.innerHTML =
          '<div class="rack-head" aria-hidden="true"><span>SIGNAL</span><span>CH</span></div>' +
          B_CH.map((ch, i) =>
            '<button class="ch" type="button" aria-pressed="false" aria-label="调到' + ch.note.split(" ")[0] + '的日常频道">' +
            '<span class="ch-thumb" style="background-image:url(\'' + ch.thumb + '\')"></span>' +
            '<span class="ch-meta"><b>' + ch.name + '</b><i>' + ch.en + '</i><em>' + ch.note + '</em></span>' +
            '<span class="ch-led"></span></button>'
          ).join("");
      }
      video.loop = false;
      chs = $$(".flight-rack .ch", box);
      chIdx = -1;
      chs.forEach((btn, i) => btn.addEventListener("click", () => { if (mode === "b") selectB(i, false); }));
      curCh = 0;
      selectB(0, true);
    };
    const fallbackToA = () => {
      if (mode !== "b") return;
      const wasLoaded = loaded;
      video.removeAttribute("src");
      video.load();
      loaded = false;
      setupA();
      if (wasLoaded) play(); // 用 A 端片源重新起播
    };

    /* ---------- 视频事件 ---------- */
    video.addEventListener("playing", () => {
      box.classList.add("live");
      if (!opened) {
        opened = true;
        box.classList.add("opening");
        setTimeout(() => box.classList.remove("opening"), 1000);
      }
    });
    video.addEventListener("timeupdate", () => {
      const t = video.currentTime || 0;
      if (mode === "b") setClock(t); else hudA(t);
    });
    video.addEventListener("loadedmetadata", () => {
      if (mode === "b" && totalEl && isFinite(video.duration)) totalEl.textContent = video.duration.toFixed(1) + "s";
    });
    video.addEventListener("ended", () => {
      if (mode === "b") selectB((curCh + 1) % B_CH.length, true); // AUTO：早 → 午 → 晚 → 睡 → 早 …
    });
    video.addEventListener("error", () => {
      if (mode === "b") fallbackToA(); // B 端片源不在 / 404 → 悄悄回落 A 端
    });

    /* ---------- 视口 / 切后台 / 减少动效 ---------- */
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        (entries) => {
          visible = entries[0].isIntersecting;
          visible ? play() : pause();
        },
        { threshold: 0.05 }
      ).observe(box);
    }
    document.addEventListener("visibilitychange", () => (document.hidden ? pause() : play()));
    reduce.addEventListener && reduce.addEventListener("change", () => (stillOnly() ? pause() : play()));

    /* ---------- 分流 + 启动 ---------- */
    const AB_KEY = "ly-ab";
    const pickVariant = () => {
      const q = new URLSearchParams(location.search).get("ab");
      if (q === "a" || q === "b") return q; // 仅当次预览，不写入
      let v = null;
      try { v = localStorage.getItem(AB_KEY); } catch (e) {}
      if (v !== "a" && v !== "b") {
        v = Math.random() < 0.5 ? "b" : "a";
        try { localStorage.setItem(AB_KEY, v); } catch (e) {}
      }
      return v;
    };

    const variant = pickVariant();
    if (variant === "b") {
      // 先探第一张封面在不在：四条片子还没放进 assets/video 时，直接老实走 A 端，不闪也不报错
      const probe = new Image();
      probe.onload = setupB;
      probe.onerror = setupA;
      probe.src = B_CH[0].poster;
    } else {
      setupA();
    }

    // 等首屏资源与开机遮罩都落定后再取视频并起播：不抢首屏加载，也让“开屏”动画正好接在开机动画之后
    const start = () => {
      const boot = $("#boot");
      if (boot && document.body.contains(boot)) {
        setTimeout(start, 120);
        return;
      }
      play();
    };
    const kick = () => setTimeout(start, 250);
    if (document.readyState === "complete") kick();
    else window.addEventListener("load", kick, { once: true });
  })();

  /* ---------- 跨年随笔专属：稀疏烟花（喜庆但克制） ----------
     仅 body.festive（/post/three-years-again.html）挂载；画布在背景层之上、正文之下。
     性能约定：无绽放时 rAF 完全停转（空闲零开销）；reduced-motion / 省流量 / 2G 不启动；
     标签页隐藏不发射；小屏减粒子、拉长间隔。 */
  (function festiveFireworks() {
    if (!document.body.classList.contains("festive")) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (reduce.matches || (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || "")))) return;

    const cv = document.createElement("canvas");
    cv.id = "fw-canvas";
    cv.setAttribute("aria-hidden", "true");
    document.body.appendChild(cv);
    const ctx = cv.getContext("2d");

    const small = matchMedia("(max-width: 760px), (hover: none)").matches;
    const COLORS = ["#e05a4e", "#d4a24e", "#f0c27f"];

    let w = 0, h = 0;
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      cv.style.width = w + "px"; cv.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    addEventListener("resize", fit);

    let parts = [];   // 绽放粒子
    let shells = [];  // 升空中的弹头（允许并发，节奏更连贯）
    let raf = 0;

    const burst = (x, y) => {
      const n = small ? 24 : 46;
      const col = COLORS[(Math.random() * COLORS.length) | 0];
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.24;
        const sp = (small ? 2.0 : 2.9) * (0.55 + Math.random() * 0.8);
        parts.push({
          x, y, px: x, py: y,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          life: 1, decay: 0.0085 + Math.random() * 0.007,
          trail: [],
          tl: 7,                              // 拖尾长度（帧）
          c: Math.random() < 0.7 ? col : COLORS[(Math.random() * COLORS.length) | 0],
        });
      }
    };

    const tick = () => {
      raf = 0;
      ctx.clearRect(0, 0, w, h);
      // 暗色主题用叠加发光，亮色主题用普通绘制（lighter 在浅底上会泛白）
      ctx.globalCompositeOperation = document.documentElement.dataset.theme === "light" ? "source-over" : "lighter";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (let s = shells.length - 1; s >= 0; s--) {
        const sh = shells[s];
        sh.py = sh.y; sh.px = sh.x;
        sh.y += sh.vy;
        ctx.globalAlpha = 0.95;
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = "#f0c27f";
        ctx.beginPath(); ctx.moveTo(sh.px, sh.py); ctx.lineTo(sh.x, sh.y); ctx.stroke();
        if (sh.y <= sh.targetY) { burst(sh.x, sh.y); shells.splice(s, 1); }
      }

      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.px = p.x; p.py = p.y;
        p.x += p.vx; p.y += p.vy;
        p.vy += 0.03; p.vx *= 0.982; p.vy *= 0.982;
        p.life -= p.decay;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        p.trail.push(p.x, p.y);
        if (p.trail.length > p.tl * 2) p.trail.splice(0, p.trail.length - p.tl * 2);
        ctx.globalAlpha = Math.min(p.life * 1.25, 1);
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = p.c;
        ctx.beginPath();
        ctx.moveTo(p.trail[0], p.trail[1]);
        for (let k = 2; k < p.trail.length; k += 2) ctx.lineTo(p.trail[k], p.trail[k + 1]);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      if (shells.length || parts.length) raf = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, w, h); // 全部落定：画布清空，rAF 停转
    };

    const launch = () => {
      if (document.hidden || reduce.matches) return;
      shells.push({
        x: w * (0.16 + Math.random() * 0.68),
        y: h + 6,
        vy: -(9 + Math.random() * 3),
        targetY: h * (0.14 + Math.random() * 0.24),
      });
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const loop = () => {
      launch();
      setTimeout(loop, (small ? 4500 : 2600) + Math.random() * (small ? 4000 : 3400));
    };
    setTimeout(loop, 2200); // 避开开机动画后再开始
  })();
})();

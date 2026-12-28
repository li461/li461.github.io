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
    const onScroll = () => navWrap.classList.toggle("scrolled", window.scrollY > 8);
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

  /* ---------- 7. 首页飞行视窗：懒加载、进出视口暂停、季节频道机架调台、开屏与切台动效 ---------- */
  (function flightPane() {
    const box = $(".flight");
    if (!box) return;
    const view = $(".flight-view", box);
    const video = $(".flight-media", box);
    if (!video) return;
    const clock = $(".flight-clock", box);
    const chs = $$(".flight-rack .ch", box);
    // 循环时间轴（秒）→ 频道：0 春 / 1 夏 / 2 秋 / 3 冬，8.95s 起淡回春（全片 9.5s）
    const MARKS = [0, 3.4, 5.3, 7.7, 8.95];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let loaded = false;
    let opened = false;
    let visible = true;
    let chIdx = -1;
    let swTimer = 0;

    const setActive = (idx) => {
      if (idx === chIdx) return;
      chIdx = idx;
      chs.forEach((el, i) => {
        el.classList.toggle("on", i === idx);
        el.setAttribute("aria-pressed", i === idx ? "true" : "false");
      });
    };

    const setHud = (t) => {
      if (clock) clock.textContent = "T+" + Math.min(t, 99.9).toFixed(1).padStart(4, "0");
      let idx = 0;
      for (let i = 0; i < MARKS.length; i++) if (t >= MARKS[i]) idx = i;
      if (idx === MARKS.length - 1) idx = 0;
      setActive(idx);
    };

    const play = () => {
      if (reduce.matches || document.hidden || !visible) return;
      if (document.getElementById("boot")) return; // 开机遮罩还在：由下面的 start() 等遮罩退场后统一起播
      if (!loaded) {
        loaded = true;
        video.src = video.dataset.src;
      }
      const p = video.play();
      if (p && p.catch) p.catch(() => {});
    };
    const pause = () => {
      if (loaded && !video.paused) video.pause();
    };

    setHud(0);
    video.addEventListener("playing", () => {
      box.classList.add("live");
      if (!opened) {
        opened = true;
        box.classList.add("opening");
        setTimeout(() => box.classList.remove("opening"), 1000);
      }
    });
    video.addEventListener("timeupdate", () => setHud(video.currentTime || 0));

    // 频道键：点按调到该季节（切台撕裂闪光）；减少动效或视频未加载时只换封面
    chs.forEach((btn, i) => {
      btn.addEventListener("click", () => {
        const t = parseFloat(btn.dataset.seek) || 0;
        if (!loaded || reduce.matches) {
          if (view && btn.dataset.poster) view.style.backgroundImage = "url('" + btn.dataset.poster + "')";
          setHud(t);
          setActive(i);
          return;
        }
        try { video.currentTime = t; } catch (e) {}
        play();
        clearTimeout(swTimer);
        box.classList.remove("switching");
        void box.offsetWidth;
        box.classList.add("switching");
        swTimer = setTimeout(() => box.classList.remove("switching"), 520);
      });
    });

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
    reduce.addEventListener && reduce.addEventListener("change", () => (reduce.matches ? pause() : play()));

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
})();

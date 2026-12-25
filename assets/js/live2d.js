/* 看板娘 · 潇然（加密模型由本站专属打包，勿外传） */
(function () {
  "use strict";
  var W = window, D = document;
  var host = location.hostname;
  var isLocal = (host === "127.0.0.1" || host === "localhost") && location.port === "8765";
  if (!isLocal && !/(^|\.)heylinyu\.dev$/i.test(host)) return;
  if (!W.matchMedia || W.matchMedia("(max-width: 900px)").matches) return;

  /* 资源加密：AES-256-GCM，密钥分段混淆 */
  var KX = [18, 160, 62, 172, 157, 137, 131, 149, 37, 169, 122, 218, 3, 87, 86, 57, 196, 137, 230, 110, 132, 208, 253, 16, 150, 192, 43, 105, 238, 245, 2, 27];
  var LS = "ly-l2d-min";
  var SRC = "/assets/lm/data.bin";
  var LIB = "/assets/vendor/";
  var WIDTH = 300, HEIGHT = 430;

  var LINES = {
    home: [
      "欢迎回来，凌宇。今天想写点什么？",
      "这里是 BG0FZB 的小站，随便逛逛。",
      "点一下「日志」，能看到我的通联记录。",
      "这站又换新装了，你看出来了吗？"
    ],
    post: [
      "慢慢读，别急着往下滚。",
      "这篇文章写完的时候，我就在旁边看着。",
      "觉得写得还行的话，记得订阅 RSS。"
    ],
    log: [
      "CQ CQ，这里是 BG0FZB。",
      "每一行都是一次通联，73！",
      "59！信号真不错。"
    ],
    about: [
      "关于凌宇的事，都写在这一页了。",
      "嘘，这是我的档案。"
    ],
    archive: [
      "旧文章都在这儿，按时间排好的。",
      "试试按 Ctrl + K 搜一搜。"
    ],
    other: [
      "……你也喜欢到处乱点吗？",
      "这里好像没什么人来的样子。"
    ]
  };

  function route() {
    var p = location.pathname;
    if (p === "/" || p === "/index.html") return "home";
    if (p.indexOf("/post/") === 0) return "post";
    if (p.indexOf("/log/") === 0) return "log";
    if (p.indexOf("/about/") === 0) return "about";
    if (p.indexOf("/archives/") === 0 || p.indexOf("/tags/") === 0) return "archive";
    return "other";
  }

  var lastLine = "";
  function pick() {
    var pool = LINES[route()] || LINES.other;
    var line = pool[Math.floor(Math.random() * pool.length)];
    for (var t = 0; t < 4 && pool.length > 1 && line === lastLine; t++) {
      line = pool[Math.floor(Math.random() * pool.length)];
    }
    lastLine = line;
    return line;
  }

  /* ---------- DOM ---------- */
  var root = D.createElement("div");
  root.className = "l2d";
  root.innerHTML =
    '<div class="l2d-bubble" role="status" aria-live="polite"></div>' +
    '<button class="l2d-min" type="button" aria-label="收起看板娘" title="收起">–</button>' +
    '<canvas class="l2d-canvas" aria-label="看板娘 潇然"></canvas>' +
    '<span class="l2d-mark">© 凌宇 · heylinyu.dev</span>';
  D.body.appendChild(root);

  var restore = D.createElement("button");
  restore.type = "button";
  restore.className = "l2d-restore";
  restore.title = "看板娘";
  restore.setAttribute("aria-label", "打开看板娘");
  restore.innerHTML = '<img src="/assets/img/logo.png" alt="" width="24" height="24">';
  D.body.appendChild(restore);

  var bubble = root.querySelector(".l2d-bubble");
  var canvas = root.querySelector(".l2d-canvas");
  var bubbleTimer = 0;

  function say(text, ms) {
    bubble.textContent = text;
    bubble.classList.add("show");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () { bubble.classList.remove("show"); }, ms || 4200);
  }

  function setMin(on) {
    root.classList.toggle("l2d-min", !!on);
    restore.classList.toggle("show", !!on);
    try { localStorage.setItem(LS, on ? "1" : "0"); } catch (e) {}
    if (!on) start();
  }
  restore.addEventListener("click", function () { setMin(false); });
  root.querySelector(".l2d-min").addEventListener("click", function () { setMin(true); });

  /* ---------- 加载与解密 ---------- */
  var started = false, booted = false, model = null, app = null;
  var EXPR_SAFE = [2, 1, 5, 7, 8, 0, 9];

  function loadScript(url) {
    return new Promise(function (res, rej) {
      var s = D.createElement("script");
      s.src = url;
      s.async = false;
      s.onload = res;
      s.onerror = function () { rej(new Error("script")); };
      D.head.appendChild(s);
    });
  }

  function keyBytes() {
    var out = new Uint8Array(32);
    for (var i = 0, r = 0x5a; i < 32; i++) {
      r = (r * 31 + i * 7 + 13) & 255;
      out[i] = KX[i] ^ r;
    }
    return out;
  }

  function unpack(u8) {
    var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    var p = 4;
    var n = dv.getUint32(p, true); p += 4;
    var dec = new TextDecoder(), map = {};
    for (var i = 0; i < n; i++) {
      var nl = dv.getUint16(p, true); p += 2;
      var name = dec.decode(u8.subarray(p, p + nl)); p += nl;
      var size = dv.getUint32(p, true); p += 4;
      map[name] = u8.slice(p, p + size); p += size;
    }
    return map;
  }

  function toFiles(map) {
    var names = Object.keys(map), out = [];
    for (var i = 0; i < names.length; i++) {
      var name = names[i];
      var f = new File([map[name]], name, { type: name.slice(-5) === ".json" ? "application/json" : "" });
      Object.defineProperty(f, "webkitRelativePath", { value: "m/" + name });
      out.push(f);
    }
    return out;
  }

  function loadModel() {
    return fetch(SRC, { cache: "force-cache" })
      .then(function (r) { if (!r.ok) throw new Error("net"); return r.arrayBuffer(); })
      .then(function (buf) {
        return crypto.subtle.importKey("raw", keyBytes(), "AES-GCM", false, ["decrypt"]).then(function (k) {
          return crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(buf, 0, 12), tagLength: 128 }, k, new Uint8Array(buf, 12));
        });
      })
      .then(function (plain) {
        var files = toFiles(unpack(new Uint8Array(plain)));
        return W.PIXI.live2d.Live2DModel.from(files, { autoUpdate: true, autoInteract: false });
      })
      .then(mount);
  }

  function start() {
    if (started || root.classList.contains("l2d-min")) return;
    started = true;
    loadScript(LIB + "pixi.min.js")
      .then(function () { return loadScript(LIB + "live2dcubismcore.min.js"); })
      .then(function () { return loadScript(LIB + "pixi-live2d.min.js"); })
      .then(loadModel)
      .catch(function () { started = false; });
  }

  /* ---------- 挂载与交互 ---------- */
  function mount(m) {
    if (booted) return;
    booted = true;
    model = m;
    var PIXI = W.PIXI;
    app = new PIXI.Application({
      view: canvas,
      width: WIDTH,
      height: HEIGHT,
      backgroundAlpha: 0,
      antialias: true,
      resolution: Math.min(W.devicePixelRatio || 1, 2),
      autoDensity: true
    });

    var k = Math.min(WIDTH / m.width, HEIGHT / m.height) * 0.98;
    m.scale.set(k);
    m.x = (WIDTH - m.width) / 2;
    m.y = HEIGHT - m.height;
    app.stage.addChild(m);
    root.classList.add("on");

    W.addEventListener("mousemove", function (e) {
      if (!model) return;
      var r = canvas.getBoundingClientRect();
      try { model.focus(e.clientX - r.left, e.clientY - r.top); } catch (err) {}
    }, { passive: true });

    canvas.addEventListener("click", function () {
      say(pick());
      if (EXPR_SAFE.length && model.expression) {
        var idx = EXPR_SAFE[Math.floor(Math.random() * EXPR_SAFE.length)];
        try { model.expression(idx); } catch (err) {}
        setTimeout(function () { try { model.expression(2); } catch (err) {} }, 5200);
      }
    });

    setTimeout(function () { say(pick(), 5200); }, 600);
    setInterval(function () {
      if (!D.hidden && !bubble.classList.contains("show")) say(pick());
    }, 52000);
  }

  /* ---------- 启动 ---------- */
  var savedMin = false;
  try { savedMin = localStorage.getItem(LS) === "1"; } catch (e) {}
  if (savedMin) {
    root.classList.add("l2d-min");
    restore.classList.add("show");
  } else {
    var kick = function () { setTimeout(start, 900); };
    if (D.readyState === "complete") kick();
    else W.addEventListener("load", kick, { once: true });
  }
})();

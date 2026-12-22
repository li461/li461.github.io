(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmtDate(d) {
    if (!d) return '';
    var t = new Date(d);
    if (isNaN(t.getTime())) return String(d).slice(0, 10);
    var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
    return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  }

  function isCategoriesPage() {
    var p = location.pathname.replace(/\/+$/, '');
    return p === '/categories' || p === '/categories/index.html';
  }

  // The theme ships an empty /categories page in this build. Fill it with a
  // real category index built from the site's own JSON API.
  function renderCategories() {
    if (!isCategoriesPage()) return;
    var box = document.querySelector('.post-html');
    if (!box || box.dataset.obCats === '1' || box.dataset.obCats === 'loading') return;
    box.dataset.obCats = 'loading';
    box.innerHTML = '<div style="color:#9ca3af;padding:8px 0">正在加载分类…</div>';

    fetch('/api/categories.json')
      .then(function (r) { if (!r.ok) throw new Error('categories ' + r.status); return r.json(); })
      .then(function (cats) {
        if (!Array.isArray(cats) || !cats.length) {
          box.innerHTML = '<div style="color:#9ca3af;padding:8px 0">暂无分类。</div>';
          box.dataset.obCats = '1';
          return;
        }
        return Promise.all(cats.map(function (c) {
          return fetch('/api/categories/' + encodeURIComponent(c.slug) + '.json')
            .then(function (r) { return r.ok ? r.json() : { postlist: [] }; })
            .then(function (d) { return { cat: c, posts: Array.isArray(d.postlist) ? d.postlist : [] }; });
        })).then(function (groups) {
          var html = '<div class="ob-cat-index">';
          groups.forEach(function (g) {
            html += '<section style="margin-bottom:2.25rem">';
            html += '<h2 style="color:#fff;font-size:1.15rem;font-weight:700;margin-bottom:.75rem">' +
              esc(g.cat.name) + ' <span style="opacity:.55;font-size:.9rem;font-weight:400">' + g.posts.length + ' 篇</span></h2>';
            if (!g.posts.length) {
              html += '<p style="color:#9ca3af">暂无文章</p>';
            } else {
              html += '<ul style="list-style:disc;padding-left:1.4rem">';
              g.posts.forEach(function (p) {
                html += '<li style="margin-bottom:.5rem">' +
                  '<a href="/post/' + encodeURIComponent(p.slug) + '/" style="color:var(--text-accent,#38bdf8)">' + esc(p.title) + '</a>' +
                  '<span style="opacity:.55;font-size:.85rem;margin-left:.5rem">' + esc(fmtDate(p.date)) + '</span>' +
                  '</li>';
              });
              html += '</ul>';
            }
            html += '</section>';
          });
          html += '</div>';
          box.innerHTML = html;
          box.dataset.obCats = '1';
        });
      })
      .catch(function (e) {
        box.innerHTML = '<div style="color:#9ca3af;padding:8px 0">分类加载失败，请刷新重试。</div>';
        box.dataset.obCats = '';
        console.error(e);
      });
  }

  // The theme's categories view has an empty sidebar; let the main panel
  // use the full width on that page only.
  function applyCategoryLayout() {
    var on = isCategoriesPage();
    var grid = document.querySelector('.main-grid');
    if (!grid) return;
    if (on) {
      grid.style.gridTemplateColumns = 'minmax(0,1fr)';
      var side = grid.lastElementChild;
      if (side && side.children.length === 0) side.style.display = 'none';
    }
  }

  // Run after initial mount and on SPA route changes.
  setInterval(function () { renderCategories(); applyCategoryLayout(); }, 400);
  window.addEventListener('popstate', function () { setTimeout(renderCategories, 300); });
  document.addEventListener('DOMContentLoaded', renderCategories);
})();

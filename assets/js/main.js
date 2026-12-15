/* =========================================================
   공통 스크립트
   - 모바일 메뉴, 현재 메뉴 표시, 푸터 연도
   - data/*.js 의 NEWS / EVENTS / POSTS 를 읽어 각 페이지에 그립니다.
   - 서버 없이 파일을 더블클릭해도 동작하도록 fetch 대신 <script> 데이터 파일을 씁니다.
   ========================================================= */
(function () {
  "use strict";

  var WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

  function $(sel, root) { return (root || document).querySelector(sel); }

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function parseDate(s) {
    var p = String(s).split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }

  function fmtDate(s) {
    var d = parseDate(s);
    return d.getFullYear() + ". " + (d.getMonth() + 1) + ". " + d.getDate() + ". (" + WEEKDAYS[d.getDay()] + ")";
  }

  function today() {
    var n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }

  function byDateDesc(a, b) { return parseDate(b.date) - parseDate(a.date); }
  function byDateAsc(a, b) { return parseDate(a.date) - parseDate(b.date); }

  /* ---------- 공통 UI ---------- */
  function initChrome() {
    var toggle = $(".nav-toggle");
    var nav = $(".nav");
    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        var open = nav.classList.toggle("open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }

    var page = document.body.getAttribute("data-page");
    document.querySelectorAll(".nav a[data-nav]").forEach(function (a) {
      if (a.getAttribute("data-nav") === page) a.setAttribute("aria-current", "page");
    });

    var y = $("#year");
    if (y) y.textContent = new Date().getFullYear();
  }

  /* ---------- 렌더러 ---------- */
  function newsItem(n) {
    return '<li>' +
      '<div class="meta"><span class="tag">' + esc(n.category) + '</span>' + esc(fmtDate(n.date)) + '</div>' +
      '<h3>' + esc(n.title) + '</h3>' +
      '<p>' + esc(n.summary) + '</p>' +
      '</li>';
  }

  function eventItem(e, isPast) {
    var d = parseDate(e.date);
    var detail = [e.time, e.place].filter(Boolean).map(esc).join(" · ");
    return '<li class="event' + (isPast ? ' past' : '') + '">' +
      '<div class="date-badge" aria-hidden="true">' +
        '<div class="m">' + (d.getMonth() + 1) + '월</div>' +
        '<div class="d">' + d.getDate() + '</div>' +
        '<div class="w">' + WEEKDAYS[d.getDay()] + '요일</div>' +
      '</div>' +
      '<div>' +
        '<div class="meta">' + esc(fmtDate(e.date)) + (detail ? ' · ' + detail : '') + '</div>' +
        '<h3>' + esc(e.title) + '</h3>' +
        (e.note ? '<p>' + esc(e.note) + '</p>' : '') +
      '</div>' +
      '</li>';
  }

  function postCard(p) {
    return '<a class="card" href="post.html?id=' + encodeURIComponent(p.id) + '">' +
      '<div class="meta"><span class="tag gold">' + esc(p.category) + '</span>' + esc(fmtDate(p.date)) + '</div>' +
      '<h3>' + esc(p.title) + '</h3>' +
      (p.scripture ? '<div class="meta">' + esc(p.scripture) + '</div>' : '') +
      '<p>' + esc(p.summary) + '</p>' +
      '</a>';
  }

  /* 유튜브 주소/ID에서 영상 ID만 뽑아냅니다. (youtu.be, watch?v=, embed/, shorts/ 지원) */
  function youtubeId(src) {
    var s = String(src || "").trim();
    if (!s) return "";
    if (/^[\w-]{11}$/.test(s)) return s;
    var m = s.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/);
    return m ? m[1] : "";
  }

  /* 본문 아래에 붙는 16:9 반응형 유튜브 플레이어 */
  function youtubeBlock(src, title) {
    var id = youtubeId(src);
    if (!id) return "";
    var watch = "https://youtu.be/" + id;
    return '<section class="post-video" aria-label="유튜브 영상">' +
      '<div class="video-frame">' +
        '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '"' +
          ' title="' + esc(title || "유튜브 영상") + '"' +
          ' loading="lazy" allowfullscreen' +
          ' allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"' +
          ' referrerpolicy="strict-origin-when-cross-origin"></iframe>' +
      '</div>' +
      '<p class="video-link"><a href="' + watch + '" target="_blank" rel="noopener">유튜브에서 직접 열기</a></p>' +
      '</section>';
  }

  function fill(sel, html, emptyMsg) {
    var el = $(sel);
    if (!el) return;
    el.innerHTML = html || '<p class="empty">' + esc(emptyMsg || "아직 등록된 내용이 없습니다.") + '</p>';
  }

  function splitEvents() {
    var t = today();
    var all = (window.EVENTS || []).slice();
    return {
      upcoming: all.filter(function (e) { return parseDate(e.date) >= t; }).sort(byDateAsc),
      past: all.filter(function (e) { return parseDate(e.date) < t; }).sort(byDateDesc)
    };
  }

  /* ---------- 페이지별 ---------- */
  function initHome() {
    var news = (window.NEWS || []).slice().sort(byDateDesc).slice(0, 3);
    fill("#home-news", news.map(newsItem).join(""));

    var ev = splitEvents().upcoming.slice(0, 3);
    fill("#home-events", ev.map(function (e) { return eventItem(e, false); }).join(""), "예정된 일정이 없습니다.");

    var posts = (window.POSTS || []).slice().sort(byDateDesc).slice(0, 3);
    fill("#home-posts", posts.map(postCard).join(""));
  }

  function initMinistry() {
    var news = (window.NEWS || []).slice().sort(byDateDesc);
    fill("#news-list", news.map(newsItem).join(""));

    var ev = splitEvents();
    fill("#event-upcoming", ev.upcoming.map(function (e) { return eventItem(e, false); }).join(""), "예정된 일정이 없습니다.");
    fill("#event-past", ev.past.map(function (e) { return eventItem(e, true); }).join(""), "지난 일정이 없습니다.");
  }

  function initWritings() {
    var posts = (window.POSTS || []).slice().sort(byDateDesc);
    var list = $("#post-list");
    var search = $("#post-search");
    var chips = document.querySelectorAll(".chip[data-cat]");
    var params = new URLSearchParams(location.search);
    var state = { cat: params.get("cat") || "전체", q: "" };

    function render() {
      var q = state.q.trim().toLowerCase();
      var items = posts.filter(function (p) {
        if (state.cat !== "전체" && p.category !== state.cat) return false;
        if (!q) return true;
        return [p.title, p.summary, p.scripture, (p.body || []).join(" ")]
          .join(" ").toLowerCase().indexOf(q) !== -1;
      });
      list.innerHTML = items.length
        ? items.map(postCard).join("")
        : '<p class="empty">조건에 맞는 글이 없습니다.</p>';
      chips.forEach(function (c) {
        c.setAttribute("aria-pressed", c.getAttribute("data-cat") === state.cat ? "true" : "false");
      });
    }

    chips.forEach(function (c) {
      c.addEventListener("click", function () { state.cat = c.getAttribute("data-cat"); render(); });
    });
    if (search) search.addEventListener("input", function () { state.q = search.value; render(); });
    render();
  }

  function initPost() {
    var posts = (window.POSTS || []).slice().sort(byDateDesc);
    var id = new URLSearchParams(location.search).get("id");
    var idx = -1;
    for (var i = 0; i < posts.length; i++) if (posts[i].id === id) { idx = i; break; }
    var root = $("#post");
    if (!root) return;

    if (idx === -1) {
      root.innerHTML = '<p class="empty">글을 찾을 수 없습니다. <a href="writings.html">글 모음으로 돌아가기</a></p>';
      return;
    }

    var p = posts[idx];
    document.title = p.title + " | 유대식 목사";

    // body 문단은 홈페이지 주인이 직접 쓰는 내용이므로 간단한 HTML을 허용합니다.
    var body = (p.body || []).map(function (para) {
      return para.indexOf("> ") === 0
        ? '<blockquote>' + para.slice(2) + '</blockquote>'
        : '<p>' + para + '</p>';
    }).join("");

    var newer = posts[idx - 1], older = posts[idx + 1];
    root.innerHTML =
      '<header>' +
        '<div class="meta"><a href="writings.html?cat=' + encodeURIComponent(p.category) + '"><span class="tag gold">' + esc(p.category) + '</span></a>' + esc(fmtDate(p.date)) + '</div>' +
        '<h1>' + esc(p.title) + '</h1>' +
        (p.scripture ? '<div class="scripture">본문 · ' + esc(p.scripture) + '</div>' : '') +
      '</header>' +
      '<div class="body">' + body + '</div>' +
      youtubeBlock(p.youtube, p.title + " 영상") +
      '<nav class="article-nav" aria-label="이전·다음 글">' +
        '<span>' + (older ? '← <a href="post.html?id=' + encodeURIComponent(older.id) + '">' + esc(older.title) + '</a>' : '') + '</span>' +
        '<span>' + (newer ? '<a href="post.html?id=' + encodeURIComponent(newer.id) + '">' + esc(newer.title) + '</a> →' : '') + '</span>' +
      '</nav>';
  }

  document.addEventListener("DOMContentLoaded", function () {
    initChrome();
    var page = document.body.getAttribute("data-page");
    if (page === "home") initHome();
    else if (page === "ministry") initMinistry();
    else if (page === "writings") initWritings();
    else if (page === "post") initPost();

    // 목록이 채워진 뒤 #worship 같은 주소 끝 표시 위치로 다시 이동
    if (location.hash) {
      var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target) target.scrollIntoView();
    }
  });
})();

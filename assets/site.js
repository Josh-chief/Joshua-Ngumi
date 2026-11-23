/* ==========================================================
   SHARED DETAILS FOR EVERY PAGE
   Your name, links and menu live here, once. Every page builds
   its header and footer from this block.
   ========================================================== */
(function () {
  "use strict";

  /* EDIT: your details */
  var SITE = {
    name: "Joshua Ngumi",

    /* Icons at the top right of every page. Delete a line to remove an icon.
       icon can be: linkedin, github, x, mail */
    social: [
      { label: "LinkedIn", icon: "linkedin", url: "https://www.linkedin.com/in/joshua-ngumi-788442221/" },
      { label: "GitHub", icon: "github", url: "https://github.com/your-username" },
      { label: "X", icon: "x", url: "https://x.com/your-handle" },
      { label: "Email", icon: "mail", url: "mailto: joshmngumi@gmail.com" }
    ],

    /* The menu: [label, file]. Remove a line to hide a page from the menu. */
    pages: [
      ["About", "index.html"],
      ["Projects", "projects.html"],
      ["CV", "cv.html"],
      ["Writing", "writing.html"],
      ["Reading", "reading.html"],
      ["Dashboards", "dashboards.html"],
      ["News", "news.html"],
      ["Experience", "experience.html"],
      ["Travel", "travel.html"]
    ]
  };

  /* ---------- You do not need to edit below this line ---------- */

  var ICONS = {
    linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0z"/></svg>',
    github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/></svg>',
    mail: '<svg class="stroke" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7.5 8.5 6 8.5-6"/></svg>'
  };

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  /* Which page are we on? An empty path means the home page. */
  var current = location.pathname.split("/").pop() || "index.html";

  var header = document.getElementById("site-header");
  if (header) {
    var icons = SITE.social.map(function (s) {
      var external = /^https?:/.test(s.url) ? ' rel="noopener"' : "";
      return '<li><a href="' + esc(s.url) + '" aria-label="' + esc(s.label) + '"' + external + ">" + (ICONS[s.icon] || esc(s.label)) + "</a></li>";
    }).join("");

    var links = SITE.pages.map(function (p) {
      var here = p[1] === current ? ' aria-current="page"' : "";
      return '<li><a href="' + esc(p[1]) + '"' + here + ">" + esc(p[0]) + "</a></li>";
    }).join("");

    header.innerHTML =
      '<a class="skip" href="#main">Skip to content</a>' +
      '<div class="wrap top">' +
      '<ul class="icons">' + icons + "</ul>" +
      '<div class="top-right"><nav aria-label="Main"><ul class="nav">' + links + "</ul></nav>" +
      '<button type="button" class="theme-toggle" id="theme-toggle">' +
      '<svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>' +
      '<svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' +
      "</button></div></div>";
  }

  /* Dark / light switch. The choice is remembered in this browser. */
  var root = document.documentElement;
  var themeBtn = document.getElementById("theme-toggle");
  var setTheme = function (theme, save) {
    root.setAttribute("data-theme", theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#101915" : "#F3F5F2");
    if (themeBtn) {
      var label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
      themeBtn.setAttribute("aria-label", label);
      themeBtn.setAttribute("title", label);
    }
    if (save) { try { localStorage.setItem("theme", theme); } catch (e) { } }
  };
  setTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light", false);
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      setTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark", true);
    });
  }

  var footer = document.getElementById("site-footer");
  if (footer) {
    footer.innerHTML = '<div class="wrap"><p>&copy; ' + new Date().getFullYear() + " " + esc(SITE.name) + "</p></div>";
  }

  /* About page: copy an email address to the clipboard */
  document.querySelectorAll(".copy[data-email]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var done = function () {
        btn.classList.add("is-copied");
        btn.setAttribute("aria-label", "Copied");
        setTimeout(function () {
          btn.classList.remove("is-copied");
          btn.setAttribute("aria-label", "Copy email address");
        }, 1500);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(btn.getAttribute("data-email")).then(done, function () { });
    });
  });

  /* Reading page: "Must reads only" filter */
  var toggle = document.getElementById("must-only");
  if (toggle) {
    var items = document.querySelectorAll("[data-reading]");
    var groups = document.querySelectorAll("[data-month]");
    var apply = function () {
      items.forEach(function (li) {
        li.hidden = toggle.checked && li.getAttribute("data-reading") !== "must";
      });
      groups.forEach(function (g) {
        g.hidden = !g.querySelector("[data-reading]:not([hidden])");
      });
    };
    toggle.addEventListener("change", apply);
    apply();
  }
})();

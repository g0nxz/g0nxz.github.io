/* g0nxz.github.io — Router SPA ligero, visor Markdown y paleta ⌘K */
"use strict";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const ICONS = {
  terminal: '<path d="M4 17l6-5-6-5M12 19h8"/>',
  code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
  book: '<path d="M4 19.5V5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zM19 18v3H6"/>',
  shield: '<path d="M12 3l7 3v5c0 5-3.2 8.7-7 10-3.8-1.3-7-5-7-10V6l7-3z"/><path d="M9.5 12.2l1.8 1.8 3.5-3.8"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  github: '<path d="M9 19c-4.5 1.5-4.5-2.5-6-3m12 6v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V22"/>',
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 11v5M8 8v.01M12 16v-5m0 2c0-1.5 1-2.2 2.2-2.2 1.1 0 1.8.8 1.8 2.2V16"/>',
  arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  ext: '<path d="M14 4h6v6M10 14L20 4M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  box: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
};
const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ""}</svg>`;
function hydrate(root = document) {
  $$("[data-icon]", root).forEach((el) => { if (!el.firstElementChild) el.innerHTML = icon(el.dataset.icon); });
}

function toast(msg) {
  const wrap = $("#toasts");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

const STATE = {
  view: "home",
  slug: null,
  writeups: [],
  loaded: false,
  cat: "Todos",
  q: "",
  mdCache: new Map(),
};

async function loadWriteups() {
  if (STATE.loaded) return;
  try {
    const r = await fetch("writeups/index.json?v=1", { cache: "no-store" });
    if (r.ok) {
      const j = await r.json();
      STATE.writeups = Array.isArray(j.items) ? j.items : [];
    }
  } catch {}
  STATE.loaded = true;
}

/* ---------------- Parser Markdown seguro (sin dependencias externas) ---------------- */
function mdInline(s) {
  let out = esc(s);
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener" style="color:var(--cyan);text-decoration:underline">$1</a>');
  return out;
}

function renderMarkdown(raw) {
  const lines = String(raw || "").replace(/\r\n/g, "\n").split("\n");
  const out = [];
  const toc = [];
  const seenIds = new Map();
  let i = 0;

  // Saltar frontmatter YAML si existe
  if (lines[0] && lines[0].trim() === "---") {
    i = 1;
    while (i < lines.length && lines[i].trim() !== "---") i++;
    i++;
  }

  while (i < lines.length) {
    const line = lines[i];

    // Bloques de código ```
    if (line.trim().startsWith("```")) {
      const code = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        code.push(lines[i]);
        i++;
      }
      i++;
      out.push(`<pre><button class="code-copy" type="button">Copiar</button><code>${esc(code.join("\n"))}</code></pre>`);
      continue;
    }

    // Separador horizontal
    if (/^\s*(---+|\*\*\*+)\s*$/.test(line)) {
      out.push('<hr style="border:0;border-top:1px solid var(--border);margin:22px 0">');
      i++;
      continue;
    }

    // Encabezados (#..###)
    const mh = line.match(/^(#{1,3})\s+(.+)$/);
    if (mh) {
      const rawLvl = mh[1].length;
      const lvl = rawLvl === 1 ? 2 : rawLvl;
      const txt = mh[2].trim();
      let base = "s-" + txt.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      if (base === "s-") base = "s-sec";
      const n = (seenIds.get(base) || 0) + 1;
      seenIds.set(base, n);
      const id = n === 1 ? base : `${base}-${n}`;
      toc.push({ lvl, txt, id });
      out.push(`<h${lvl} id="${id}">${mdInline(txt)}</h${lvl}>`);
      i++;
      continue;
    }

    // Citas >
    if (line.trim().startsWith(">")) {
      const bq = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        bq.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      out.push(`<blockquote>${bq.map(mdInline).join("<br>")}</blockquote>`);
      continue;
    }

    // Tablas Markdown
    if (line.includes("|") && i + 1 < lines.length && /^\s*\|?[\s:-]+\|/.test(lines[i + 1])) {
      const parseRow = (r) => r.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const headers = parseRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      out.push(`<table><thead><tr>${headers.map((h) => `<th>${mdInline(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${mdInline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`);
      continue;
    }

    // Listas no ordenadas
    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i++;
      }
      out.push(`<ul>${items.map((x) => `<li>${mdInline(x)}</li>`).join("")}</ul>`);
      continue;
    }

    // Listas ordenadas
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i++;
      }
      out.push(`<ol>${items.map((x) => `<li>${mdInline(x)}</li>`).join("")}</ol>`);
      continue;
    }

    if (!line.trim()) { i++; continue; }

    // Párrafo
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|```|>|\s*[-*]\s|\s*\d+\.\s|\s*(---+|\*\*\*+)\s*$)/.test(lines[i])) {
      para.push(lines[i].trim());
      i++;
    }
    out.push(`<p>${mdInline(para.join(" "))}</p>`);
  }

  return { html: out.join("\n"), toc };
}

/* ---------------- Vistas ---------------- */
function projectCard(p) {
  const link = p.repo
    ? `<a class="proj-link" href="${esc(p.repo)}" target="_blank" rel="noopener">GitHub ${icon("ext")}</a>`
    : p.writeup
      ? `<a class="proj-link" href="#writeups/${esc(p.writeup)}">Leer arquitectura ${icon("arrowR")}</a>`
      : `<span class="mono" style="color:var(--text-3)">${esc(p.visibility)}</span>`;
  return `<article class="card hoverable proj-card">
    <div class="proj-top">
      <span class="proj-ico">${icon("code")}</span>
      <span class="chip ${esc(p.tone)}">${esc(p.lang)}</span>
    </div>
    <h3>${esc(p.name)}</h3>
    <p>${esc(p.desc)}</p>
    <div class="proj-tags">${p.tags.map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>
    <div class="proj-foot"><span>${esc(p.visibility)}</span>${link}</div>
  </article>`;
}

function certCard(c) {
  return `<article class="card hoverable cert-card">
    <div class="cert-head">
      <span class="chip ${esc(c.tone)}">${esc(c.status)}</span>
      <span class="cert-issuer">${esc(c.date)}</span>
    </div>
    <h3>${esc(c.code)} · ${esc(c.title)}</h3>
    <div class="cert-issuer">${esc(c.issuer)}</div>
    <p>${esc(c.desc)}</p>
  </article>`;
}

function writeupCard(w) {
  const toneMap = { Easy: "em", Medium: "am", Hard: "rd", Guía: "cy", Arquitectura: "em", Metodología: "vi" };
  const tone = toneMap[w.difficulty] || "cy";
  return `<article class="card hoverable w-card" data-open-w="${esc(w.slug)}">
    <div class="w-meta">
      <span class="chip ${tone}">${esc(w.category)}</span>
      ${w.difficulty ? `<span class="chip">${esc(w.difficulty)}</span>` : ""}
      <span>${esc(w.date)}</span>
      <span>· ${esc(w.readTime || "6 min")}</span>
    </div>
    <h3>${esc(w.title)}</h3>
    <p>${esc(w.summary)}</p>
    <div class="proj-tags">${(w.tags || []).map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>
  </article>`;
}

function contactSection() {
  const L = PORTFOLIO.links;
  return `<section class="sec" id="contacto">
    <div class="card contact-box">
      <div>
        <h3>¿Hablamos sobre seguridad ofensiva, sistemas o algún proyecto?</h3>
        <p>Disponible para conectar en LinkedIn, colaborar en proyectos open-source o intercambiar notas técnicas.</p>
      </div>
      <div class="contact-links">
        ${L.linkedin ? `<a class="btn primary" href="${esc(L.linkedin)}" target="_blank" rel="noopener">${icon("linkedin")} LinkedIn</a>` : ""}
        ${L.github ? `<a class="btn" href="${esc(L.github)}" target="_blank" rel="noopener">${icon("github")} GitHub</a>` : ""}
        ${L.htb ? `<a class="btn" href="${esc(L.htb)}" target="_blank" rel="noopener">${icon("box")} Hack The Box</a>` : ""}
        ${L.email ? `<a class="btn" href="mailto:${esc(L.email)}">${icon("mail")} Email</a>` : ""}
      </div>
    </div>
  </section>`;
}

function renderHome() {
  const P = PORTFOLIO;
  const recentW = STATE.writeups.slice(0, 2);
  return `
    <section class="hero">
      <article class="card hero-main">
        <div>
          <span class="eyebrow"><span class="live-dot"></span>${esc(P.status)}</span>
          <h1>Hola, soy ${esc(P.name)} <span>(${esc(P.handle)})</span></h1>
          <p class="hero-lede">${esc(P.bio)}</p>
        </div>
        <div class="hero-actions">
          <a class="btn primary" href="#writeups">${icon("book")} Leer Writeups</a>
          <a class="btn" href="#proyectos">${icon("code")} Ver Proyectos</a>
          ${P.links.linkedin ? `<a class="btn" href="${esc(P.links.linkedin)}" target="_blank" rel="noopener">${icon("linkedin")} LinkedIn</a>` : ""}
        </div>
        <div class="stats-row">
          ${P.stats.map((s) => `<div class="st"><b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join("")}
        </div>
      </article>

      <aside class="card term" aria-label="Resumen de perfil en terminal">
        <div class="term-bar">
          <span class="term-dots"><i></i><i></i><i></i></span>
          <span>g0nxz@profile:~</span>
          <span>zsh</span>
        </div>
        <div class="term-body">
          <div class="t-cmd"><span class="ps">❯</span>whoami --details</div>
          <div class="t-kv">
            <span class="t-k">focus</span><span class="t-v"><b>Web &amp; Active Directory Pentesting</b></span>
            <span class="t-k">certs</span><span class="t-v"><b>HTB CPTS</b>, eJPT · OSCP in progress</span>
            <span class="t-k">degree</span><span class="t-v">Grado en Ciberseguridad (UNIR)</span>
            <span class="t-k">systems</span><span class="t-v">Arch / Kali / Fedora · Hyprland</span>
            <span class="t-k">code</span><span class="t-v">Go, Rust, Python, Java, Bash</span>
            <span class="t-k">location</span><span class="t-v">${esc(P.location)}</span>
          </div>
          <div class="t-cmd" style="margin-top:4px"><span class="ps">❯</span>ls -1 ./stack/</div>
          <div class="proj-tags" style="padding-top:0">${P.stack.map((s) => `<span class="chip">${esc(s)}</span>`).join("")}</div>
        </div>
      </aside>
    </section>

    <section class="sec">
      <div class="sec-head">
        <div><h2>Proyectos destacados</h2><p>Herramientas propias en Go/Rust e infraestructura Linux endurecida.</p></div>
        <a class="btn sm" href="#proyectos">Ver todos ${icon("arrowR")}</a>
      </div>
      <div class="grid-2">${P.projects.map(projectCard).join("")}</div>
    </section>

    <section class="sec">
      <div class="sec-head">
        <div><h2>Últimos writeups y notas técnicas</h2><p>Arquitectura, metodologías de pentesting y máquinas retiradas.</p></div>
        <a class="btn sm" href="#writeups">Todos los writeups (${STATE.writeups.length}) ${icon("arrowR")}</a>
      </div>
      <div class="grid-2">${recentW.length ? recentW.map(writeupCard).join("") : '<article class="card proj-card"><p>Próximamente nuevos writeups técnicos.</p></article>'}</div>
    </section>

    <section class="sec">
      <div class="sec-head">
        <div><h2>Certificaciones y formación</h2><p>Ruta técnica en seguridad ofensiva y fundamentos de ingeniería.</p></div>
        <a class="btn sm" href="#certificaciones">Ver detalle ${icon("arrowR")}</a>
      </div>
      <div class="grid-3">${P.certifications.slice(0, 3).map(certCard).join("")}</div>
    </section>

    ${contactSection()}`;
}

function renderProjects() {
  return `
    <div class="sec-head">
      <div>
        <span class="eyebrow"><span class="live-dot"></span>Ingeniería &amp; Tooling</span>
        <h2>Proyectos técnicos</h2>
        <p>Desarrollo propio orientado a redes, productividad en Linux y homelab endurecido.</p>
      </div>
    </div>
    <div class="grid-2">${PORTFOLIO.projects.map(projectCard).join("")}</div>
    ${contactSection()}`;
}

function renderCerts() {
  return `
    <div class="sec-head">
      <div>
        <span class="eyebrow"><span class="live-dot"></span>Trayectoria verificable</span>
        <h2>Certificaciones y formación</h2>
        <p>Enfoque práctico orientado a auditoría técnica real y formación universitaria.</p>
      </div>
    </div>
    <div class="grid-2">${PORTFOLIO.certifications.map(certCard).join("")}</div>
    ${contactSection()}`;
}

function renderWriteupsList() {
  const cats = ["Todos", ...new Set(STATE.writeups.map((w) => w.category))];
  const q = STATE.q.trim().toLowerCase();
  const filtered = STATE.writeups.filter((w) => {
    if (STATE.cat !== "Todos" && w.category !== STATE.cat) return false;
    if (!q) return true;
    const hay = `${w.title} ${w.summary} ${(w.tags || []).join(" ")} ${w.category}`.toLowerCase();
    return hay.includes(q);
  });

  return `
    <div class="sec-head">
      <div>
        <span class="eyebrow"><span class="live-dot"></span>Base de conocimiento pública</span>
        <h2>Writeups y artículos técnicos</h2>
        <p>Solo máquinas retiradas, CTFs finalizados, metodologías propias y arquitectura de sistemas.</p>
      </div>
    </div>
    <div class="filters">
      <div class="filter-pills">
        ${cats.map((c) => `<button class="pill" type="button" data-wcat="${esc(c)}" aria-pressed="${STATE.cat === c}">${esc(c)}</button>`).join("")}
      </div>
      <label class="search-box">
        ${icon("search")}
        <input id="wSearch" type="search" value="${esc(STATE.q)}" placeholder="Filtrar por tema, técnica o tag…">
      </label>
    </div>
    <div class="grid-2">
      ${filtered.length ? filtered.map(writeupCard).join("") : '<article class="card proj-card"><p>No hay writeups que coincidan con el filtro.</p></article>'}
    </div>`;
}

async function renderWriteupReader(slug) {
  const w = STATE.writeups.find((x) => x.slug === slug);
  const app = $("#app");
  if (!w) {
    app.innerHTML = `<article class="card article"><p>Writeup no encontrado.</p><a class="btn" href="#writeups">${icon("arrowL")} Volver a Writeups</a></article>`;
    return;
  }
  app.innerHTML = `<article class="card article"><p class="mono" style="color:var(--text-3)">Cargando ${esc(w.file)}…</p></article>`;
  let raw = STATE.mdCache.get(slug);
  if (!raw) {
    const r = await fetch(`writeups/${w.file}?v=1`, { cache: "no-store" });
    raw = r.ok ? await r.text() : "No se pudo cargar el contenido del artículo.";
    STATE.mdCache.set(slug, raw);
  }
  const { html, toc } = renderMarkdown(raw);
  app.innerHTML = `
    <div class="reader-grid">
      <article class="card article">
        <div class="article-top">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <a class="btn sm" href="#writeups">${icon("arrowL")} Volver a Writeups</a>
            <button class="btn sm" type="button" data-share-w="${esc(w.slug)}">Copiar enlace</button>
          </div>
          <div class="w-meta">
            <span class="chip em">${esc(w.category)}</span>
            ${w.difficulty ? `<span class="chip">${esc(w.difficulty)}</span>` : ""}
            <span>${esc(w.date)} · ${esc(w.readTime || "6 min")}</span>
          </div>
        </div>
        <h1>${esc(w.title)}</h1>
        <p class="article-sub">${esc(w.summary)}</p>
        <div class="proj-tags" style="margin-bottom:18px">${(w.tags || []).map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>
        <div class="md">${html}</div>
      </article>
      <aside class="card toc">
        <h4>En este artículo</h4>
        ${toc.length ? toc.map((t) => `<a href="#writeups/${esc(w.slug)}" data-toc="${esc(t.id)}" class="h${t.lvl}">${esc(t.txt)}</a>`).join("") : '<span class="mono" style="font-size:12px;color:var(--text-3)">Resumen</span>'}
      </aside>
    </div>`;
  document.title = `${w.title} · g0nxz`;
  hydrate(app);
}

/* ---------------- Router ---------------- */
async function route() {
  await loadWriteups();
  const hash = location.hash.replace(/^#/, "");
  const [seg, sub] = hash.split("/");
  const map = { inicio: "home", "": "home", contacto: "home", proyectos: "projects", writeups: "writeups", certificaciones: "certs" };
  STATE.view = map[seg] || "home";
  STATE.slug = STATE.view === "writeups" && sub ? sub : null;

  $$(".tab").forEach((t) => t.setAttribute("aria-selected", String(t.dataset.view === STATE.view)));
  const app = $("#app");

  if (STATE.view === "writeups" && STATE.slug) {
    await renderWriteupReader(STATE.slug);
    window.scrollTo({ top: 0 });
    return;
  }

  if (STATE.view === "home") app.innerHTML = renderHome();
  else if (STATE.view === "projects") app.innerHTML = renderProjects();
  else if (STATE.view === "certs") app.innerHTML = renderCerts();
  else if (STATE.view === "writeups") app.innerHTML = renderWriteupsList();

  hydrate(app);
  const titles = { home: "g0nxz · Xavi Siles", projects: "Proyectos · g0nxz", writeups: "Writeups · g0nxz", certs: "Certificaciones · g0nxz" };
  document.title = titles[STATE.view] || "g0nxz";
  if (seg === "contacto") {
    $("#contacto")?.scrollIntoView({ behavior: "smooth" });
  } else {
    window.scrollTo({ top: 0 });
  }
}

/* ---------------- Paleta de comandos ⌘K ---------------- */
function cmdItems() {
  const base = [
    { label: "Perfil / Inicio", meta: "sección", go: () => { location.hash = "#inicio"; } },
    { label: "Proyectos técnicos", meta: "sección", go: () => { location.hash = "#proyectos"; } },
    { label: "Writeups y artículos", meta: "sección", go: () => { location.hash = "#writeups"; } },
    { label: "Certificaciones y formación", meta: "sección", go: () => { location.hash = "#certificaciones"; } },
  ];
  const projs = PORTFOLIO.projects.map((p) => ({
    label: `Proyecto · ${p.name} (${p.lang})`,
    meta: "proyecto",
    go: () => { location.hash = p.writeup ? `#writeups/${p.writeup}` : "#proyectos"; },
  }));
  const ws = STATE.writeups.map((w) => ({
    label: `Writeup · ${w.title}`,
    meta: w.category,
    go: () => { location.hash = `#writeups/${w.slug}`; },
  }));
  return [...ws, ...projs, ...base];
}

let cmdIdx = 0;
let cmdFiltered = [];
function openCmd() {
  $("#cmdWrap").hidden = false;
  $("#cmdInput").value = "";
  drawCmd("");
  setTimeout(() => $("#cmdInput").focus(), 10);
}
function closeCmd() { $("#cmdWrap").hidden = true; }
function drawCmd(q) {
  const low = q.trim().toLowerCase();
  cmdFiltered = cmdItems().filter((x) => !low || `${x.label} ${x.meta}`.toLowerCase().includes(low));
  cmdIdx = 0;
  $("#cmdList").innerHTML = cmdFiltered.length
    ? cmdFiltered.map((x, i) => `<button type="button" class="cmd-item ${i === 0 ? "on" : ""}" data-ci="${i}"><span>${esc(x.label)}</span><small>${esc(x.meta)}</small></button>`).join("")
    : '<div style="padding:14px;font-size:13px;color:var(--text-3)">Sin coincidencias</div>';
}

/* ---------------- Eventos ---------------- */
document.addEventListener("DOMContentLoaded", () => {
  hydrate();
  $("#topGh").href = PORTFOLIO.links.github;
  if (PORTFOLIO.links.linkedin) {
    $("#topLi").href = PORTFOLIO.links.linkedin;
  } else {
    $("#topLi").href = "#contacto";
    $("#topLi").removeAttribute("target");
    $("#topLi").removeAttribute("rel");
  }

  $("#openCmd").addEventListener("click", openCmd);
  $("#cmdWrap").addEventListener("click", (e) => {
    if (e.target.closest("[data-close-cmd]")) return closeCmd();
    const it = e.target.closest("[data-ci]");
    if (it) { const item = cmdFiltered[+it.dataset.ci]; closeCmd(); item && item.go(); }
  });
  $("#cmdInput").addEventListener("input", (e) => drawCmd(e.target.value));
  $("#cmdInput").addEventListener("keydown", (e) => {
    if (e.key === "Escape") return closeCmd();
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!cmdFiltered.length) return;
      cmdIdx = (cmdIdx + (e.key === "ArrowDown" ? 1 : -1) + cmdFiltered.length) % cmdFiltered.length;
      $$(".cmd-item", $("#cmdList")).forEach((el, i) => el.classList.toggle("on", i === cmdIdx));
    }
    if (e.key === "Enter" && cmdFiltered[cmdIdx]) {
      e.preventDefault();
      const item = cmdFiltered[cmdIdx]; closeCmd(); item.go();
    }
  });

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openCmd(); }
    else if (e.key === "/" && !e.target.closest("input, textarea")) { e.preventDefault(); openCmd(); }
    else if (e.key === "Escape" && !$("#cmdWrap").hidden) closeCmd();
  });

  $("#app").addEventListener("click", (e) => {
    const tocLink = e.target.closest("[data-toc]");
    if (tocLink) {
      e.preventDefault();
      document.getElementById(tocLink.dataset.toc)?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const share = e.target.closest("[data-share-w]");
    if (share) {
      const url = `${location.origin}${location.pathname}#writeups/${share.dataset.shareW}`;
      navigator.clipboard?.writeText(url).then(() => toast("Enlace copiado al portapapeles"));
      return;
    }
    const wc = e.target.closest("[data-open-w]");
    if (wc) { location.hash = `#writeups/${wc.dataset.openW}`; return; }
    const cat = e.target.closest("[data-wcat]");
    if (cat) { STATE.cat = cat.dataset.wcat; $("#app").innerHTML = renderWriteupsList(); hydrate($("#app")); return; }
    const cp = e.target.closest(".code-copy");
    if (cp) {
      const code = cp.parentElement.querySelector("code")?.textContent || "";
      navigator.clipboard?.writeText(code).then(() => toast("Código copiado"));
    }
  });

  $("#app").addEventListener("input", (e) => {
    if (e.target.id === "wSearch") {
      STATE.q = e.target.value;
      const pos = e.target.selectionStart;
      $("#app").innerHTML = renderWriteupsList();
      hydrate($("#app"));
      const inp = $("#wSearch");
      if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
    }
  });

  window.addEventListener("hashchange", route);
  route();
});

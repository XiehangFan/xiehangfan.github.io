"use strict";
const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const icon = id => `<svg class="icon" aria-hidden="true"><use href="#i-${id}"/></svg>`;
let english = false;
const local = pair => pair[english ? 1 : 0];
const t = (zh, en) => english ? en : zh;
const art = name => window.embeddedArt?.[name] || `assets/${name}.webp`;

function featureCards() {
  $("#featured").innerHTML = works.filter(item => item.featured).map(item => `
    <article class="card">
      <div class="cover">
        <img src="${art(item.image)}" alt="" width="1050" height="525">
        <span class="tag">${icon(item.type)}${local(workTypes[item.type])}</span>
      </div>
      <h3><button data-detail="${item.id}">${local(item.title)}${icon("out")}</button></h3>
      <p>${local(item.brief)}</p>
    </article>`).join("");
}

const reader = $("#reader");
const body = $("#reader-body");
const groups = {
  all: ["全部", "All"],
  research: ["论文与研究", "Research"],
  resources: ["代码与数据", "Code & data"],
  compass: ["软件", "Software"],
};
let archive = null;
let returnItem = null;

function showReader(markup, back, focusSelector) {
  $("#back").hidden = !back;
  $("#reader-brand").hidden = back;
  body.innerHTML = markup;
  if (!reader.open) reader.showModal();
  reader.scrollTop = 0;
  const focusTarget = $(focusSelector || "#reader-title");
  if (focusTarget) focusTarget.focus({preventScroll: !focusSelector});
}

function uploadDate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== iso) return "";
  // Use the recorded calendar day regardless of the visitor's time zone.
  const [year, month, day] = iso.split("-");
  const label = t(`（${year}年${Number(month)}月${Number(day)}日）`, ` (${iso})`);
  return `<time datetime="${iso}">${label}</time>`;
}

function showArchive(group, focusSelector) {
  archive = group;
  const entries = works.filter(item => group === "all" || item.type === group ||
      (group === "research" && item.type === "paper") ||
      (group === "resources" && ["code", "data"].includes(item.type)));
  const buttons = Object.entries(groups).map(([key, label]) =>
    `<button data-filter="${key}" aria-pressed="${key === group}">${local(label)}</button>`).join("");
  const list = entries.map(item => `<button class="entry" data-detail="${item.id}">
    <img alt="" src="${art(item.image)}">
    <span><small>${local(workTypes[item.type])}${uploadDate(window.waveDates?.[item.id])}</small><strong>${local(item.title)}</strong></span>
    ${icon("right")}</button>`).join("");
  const status = group === "research" && !entries.some(entry => entry.type === "paper")
    ? `<p class="status">${t("目前收录的是研究手记，论文书目信息待补充。","Research notes are available. Publication details are pending.")}</p>` : "";
  showReader(`<h2 id="reader-title" tabindex="-1">${t("全部工作", "All work")}</h2>
    <div class="filters" role="group" aria-label="${t("分类", "Categories")}">${buttons}</div>${status}
    <div class="entries">${list}</div>`, false, focusSelector);
}

function downloads(files) {
  const links = files.map(file => {
    const offline = location.protocol === "file:" || window.embeddedArt;
    const href = offline && window.examples?.[file] ? window.examples[file] : "downloads/" + file;
    return `<a href="${href}" download="${file}">${icon("download")}${file}</a>`;
  }).join("");
  return `<div class="downloads">
    <h3>${t("复现实验", "Run the example")}</h3>
    <p>${t("下载两个文件，放进同一个目录，在该目录中执行以下命令。","Download both files into one folder and run this command from there.")}</p>
    <pre><code>python wave_axis.py</code></pre>
    <p>${t("预设方向轴为 40°，示例输出约为 40.08°。差值来自离散计算。","The preset axis is 40°. Discrete differences give an estimate of about 40.08°.")}</p>
    <div>${links}</div>
    <small>${t("示例代码与合成数据可自由使用、修改和分发。","You may use, modify, and share the example code and synthetic data freely.")}</small>
    </div>`;
}

function showDetail(id) {
  const item = works.find(entry => entry.id === id);
  if (!item) return;
  if (archive && !returnItem) returnItem = id;
  const next = works.find(entry => entry.id === item.related);
  const links = (item.links || []).map(link =>
    `<a class="text-action" href="${link.href}" target="_blank" rel="noopener noreferrer">${local(link.label)}${icon("out")}</a>`
  ).join("　");
  const extra = next ? `<button class="text-action" data-detail="${next.id}">${local(next.title)}${icon("right")}</button>` :
    item.demo ? `<a href="#app" class="text-action" data-demo>${t("体验方向轴", "Try the dial")}${icon("right")}</a>` : "";
  showReader(`<div class="detail">
    <div class="kicker">${local(workTypes[item.type])}</div>
    <h2 id="reader-title" tabindex="-1">${local(item.title)}</h2>
    ${item.citation ? `<p>${local(item.citation)}</p>` : ""}
    <img class="reader-art" alt="" src="${art(item.image)}">
    ${item.paragraphs.map(pair => `<p>${local(pair)}</p>`).join("")}
    ${item.downloads ? downloads(item.downloads) : ""}${links}${extra}</div>`, !!archive);
}

$("#back").addEventListener("click", () => {
  showArchive(archive, `#reader-body [data-detail="${returnItem}"]`);
  returnItem = null;
});
$("#close").addEventListener("click", () => reader.close());
reader.addEventListener("close", () => { archive = null; returnItem = null; });
reader.addEventListener("click", event => {
  if (event.target !== reader) return;
  const r = reader.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) reader.close();
});

const menu = $("#menu");
function mobileNav(open) {
  menu.setAttribute("aria-expanded", String(open));
  menu.querySelector("use").setAttribute("href", open ? "#i-close" : "#i-menu");
  $("#nav").classList.toggle("open", open);
}
menu.addEventListener("click", event => {
  const open = menu.getAttribute("aria-expanded") !== "true";
  mobileNav(open);
  if (open && event.detail === 0) $("#nav a").focus();
});
document.addEventListener("focusin", event => {
  if ($("#nav").classList.contains("open") && !event.target.closest("header")) mobileNav(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && $("#nav").classList.contains("open")) {
    mobileNav(false);
    menu.focus();
  }
});
document.addEventListener("click", event => {
  const target = event.target.closest("button, a");
  if (target === menu) return;
  if ($("#nav").classList.contains("open")) {
    if (target && target.dataset.archive) menu.focus();
    mobileNav(false);
  }
  if (!target) return;
  if (target.dataset.archive) showArchive(target.dataset.archive);
  if (target.dataset.filter) showArchive(target.dataset.filter, `[data-filter="${target.dataset.filter}"]`);
  if (target.dataset.detail) showDetail(target.dataset.detail);
  if (target.hasAttribute("data-demo")) {
    reader.close();
    $("#angle").focus({preventScroll:true});
  }
});

const sound = $("#sound");
function soundLabel() {
  $("#sound-text").textContent = sound.getAttribute("aria-pressed") === "true" ? t("暂停", "Pause") : t("听海", "Listen");
}
new MutationObserver(soundLabel).observe(sound, {attributes:true, attributeFilter:["aria-pressed"]});
sound.addEventListener("sounderror", () => {
  setTimeout(() => { $("#sound-text").textContent = t("播放失败，重试", "Retry audio"); }, 0);
});

const translatable = $$("[data-en]").map(el => [el, el.innerHTML]);
const ariaLabels = $$("[data-aria-en]").map(el => [el, el.getAttribute("aria-label")]);
function setLanguage(useEnglish) {
  english = useEnglish;
  document.documentElement.lang = t("zh-CN", "en");
  document.title = t("撷浪手记 · Wave Notes", "Wave Notes · Wave Sensing Journal");
  for (const [el, original] of translatable) {
    if (english) el.textContent = el.dataset.en;
    else el.innerHTML = original;
  }
  for (const [el, label] of ariaLabels) el.setAttribute("aria-label", t(label, el.dataset.ariaEn));
  featureCards();
  soundLabel();
}
$("#language").addEventListener("click", () => {
  setLanguage(!english);
  try { localStorage.setItem("wavenotes-lang", english ? "en" : "zh"); } catch {}
});
let savedEnglish = false;
try { savedEnglish = localStorage.getItem("wavenotes-lang") === "en"; } catch {}
setLanguage(savedEnglish);

// Angle is relative to the screen. The wave crests run across the two-ended needle.
$("#ticks").innerHTML = Array.from({length:72}, (_, i) =>
  `<path d="M0 -108v${i % 6 ? 5 : 12}" transform="rotate(${5 * i})" stroke="#d7eee7" opacity="${i % 6 ? .55 : 1}"/>`).join("");
const lines = Array.from({length:100}, (_, i) => {
  const y = 10 * i - 500;
  const path = Array.from({length:101}, (_, j) => {
    const x = 10 * j - 500;
    const h = y + 9 * Math.cos(.023 * (x + .45*y)) + 5*Math.sin(.037*x - .022*y);
    return (j ? "L" : "M") + x + "," + h.toFixed(1);
  }).join("");
  return `<path d="${path}" stroke-opacity="${.22 + .18*Math.cos(i * Math.PI / 5)}"/>`;
});
$("#swell").innerHTML = `<g stroke="#7aefdb" fill="none">${lines.join("")}</g>`;
function rotateAxis() {
  const value = $("#angle").value;
  $("#needle").setAttribute("transform", `rotate(${value})`);
  $("#swell g").setAttribute("transform", `rotate(${value})`);
  $("#degrees").value = value + "°";
  $("#angle").setAttribute("aria-valuetext", value + "°");
}
$("#angle").addEventListener("input", rotateAxis);
rotateAxis();

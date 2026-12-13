// Shared site layer: nav, footer, reveal, content loading and Markdown.
// Every page sets <html data-root="..."> to the relative path of the site root ("" or "../").

export const ROOT = document.documentElement.dataset.root || '';
document.documentElement.classList.add('js');

// Main navigation. Add a page here and it shows up everywhere.
export const NAV = [
    { label: 'Blog', href: 'blog/' },
    { label: 'Resume', href: 'resume/' },
    { label: 'Contact', href: 'index.html#contact' }
];

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = window.matchMedia('(pointer: fine)').matches;
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Resolve a root-relative content path ("assets/...", "blog/...") for the current page
export function url(path)
{
    if (!path)
        return '';
    if (/^(https?:|mailto:|tel:|#|\/|data:)/.test(path))
        return path;
    return ROOT + path;
}

export function esc(s)
{
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const jsonCache = new Map();
export function getJSON(path)
{
    if (!jsonCache.has(path))
        jsonCache.set(path, fetch(url(path), { cache: 'no-cache' }).then((r) =>
        {
            if (!r.ok)
                throw new Error(`${path}: ${r.status}`);
            return r.json();
        }));
    return jsonCache.get(path);
}

export async function getText(path)
{
    const r = await fetch(url(path), { cache: 'no-cache' });
    if (!r.ok)
        throw new Error(`${path}: ${r.status}`);
    return r.text();
}

export const getProfile = () => getJSON('content/profile.json');
export const getPosts = async () => (await getJSON('content/posts.json')).filter(p => !p.draft).sort((a, b) => b.date.localeCompare(a.date));
export const getResume = () => getJSON('content/resume.json');

export function formatDate(iso, opts = { year: 'numeric', month: 'short', day: '2-digit' })
{
    const d = new Date(iso + 'T00:00:00');
    return isNaN(d) ? iso : d.toLocaleDateString('en-GB', opts);
}

// --- Markdown -------------------------------------------------------------------------------------

let mdTools = null;
async function loadMarkdown()
{
    if (mdTools)
        return mdTools;
    const [{ marked }, hljsMod, cpp, lua, matlab, glsl, csharp, bash, json] = await Promise.all([
        import('marked'), import('hljs/core.min.js'),
        import('hljs/languages/cpp.min.js'), import('hljs/languages/lua.min.js'), import('hljs/languages/matlab.min.js'),
        import('hljs/languages/glsl.min.js'), import('hljs/languages/csharp.min.js'), import('hljs/languages/bash.min.js'),
        import('hljs/languages/json.min.js')
    ]);
    const hljs = hljsMod.default;
    hljs.registerLanguage('cpp', cpp.default);
    hljs.registerLanguage('c', cpp.default);
    hljs.registerLanguage('lua', lua.default);
    hljs.registerLanguage('matlab', matlab.default);
    hljs.registerLanguage('glsl', glsl.default);
    hljs.registerLanguage('csharp', csharp.default);
    hljs.registerLanguage('bash', bash.default);
    hljs.registerLanguage('json', json.default);
    mdTools = { marked, hljs };
    return mdTools;
}

const EMOJI = { heavy_check_mark: '✔️', white_check_mark: '✅', x: '❌', warning: '⚠️', construction: '🚧' };

// Paths inside Markdown are relative to the site root, like everywhere else in content/.
export async function renderMarkdown(text)
{
    const { marked, hljs } = await loadMarkdown();
    const box = document.createElement('div');
    box.innerHTML = marked.parse(text.replace(/^﻿/, ''), { gfm: true });
    $$('img', box).forEach((img) =>
    {
        img.src = url(img.getAttribute('src'));
        img.loading = 'lazy';
        img.decoding = 'async';
    });
    $$('a[href]', box).forEach((a) =>
    {
        const h = a.getAttribute('href');
        if (h.startsWith('#'))
            return;
        a.href = url(h);
        if (/^https?:/.test(a.getAttribute('href')))
        {
            a.target = '_blank';
            a.rel = 'noopener';
        }
    });
    // GitHub emoji shortcodes, outside code
    const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());)
        if (!n.parentElement.closest('pre, code'))
            n.textContent = n.textContent.replace(/:([a-z_]+):/g, (s, k) => EMOJI[k] || s);
    // The page title is the only h1: demote headings inside the article
    if ($('h1', box))
        for (let lvl = 5; lvl >= 1; lvl--)
            $$(`h${lvl}`, box).forEach((h) =>
            {
                const n = document.createElement(`h${lvl + 1}`);
                n.innerHTML = h.innerHTML;
                h.replaceWith(n);
            });
    $$('pre code', box).forEach((c) =>
    {
        const lang = (c.className.match(/language-([\w+#-]+)/) || [])[1];
        const map = { 'c++': 'cpp', 'hpp': 'cpp', 'cs': 'csharp', 'c#': 'csharp', 'sh': 'bash' };
        const l = map[lang] || lang;
        if (l && hljs.getLanguage(l))
            c.innerHTML = hljs.highlight(c.textContent, { language: l }).value;
        else
            c.innerHTML = hljs.highlightAuto(c.textContent).value;
        c.parentElement.classList.add('code-block');
    });
    $$('table', box).forEach((t) =>
    {
        const wrap = document.createElement('div');
        wrap.className = 'table-wrap';
        t.replaceWith(wrap);
        wrap.appendChild(t);
    });
    return box;
}

// --- Chrome ---------------------------------------------------------------------------------------

function currentSection()
{
    const path = location.pathname;
    for (const n of NAV)
    {
        const seg = n.href.split('/')[0];
        if (n.href.endsWith('/') && path.includes(`/${seg}/`))
            return n.href;
    }
    return null;
}

async function renderNav()
{
    const host = $('[data-nav]');
    if (!host)
        return;
    const active = currentSection();
    host.innerHTML = `
        <a class="brand" href="${url('index.html')}" aria-label="Home">
            <img src="${url('assets/img/mark.svg?v=2')}" alt="" width="30" height="30">
            <span class="brand-name">FAHIM FUAD</span>
            <span class="brand-handle">/ridhwandll</span>
        </a>
        <nav class="nav-links" id="nav-links" aria-label="Main">
            ${NAV.map((n) => `<a href="${url(n.href)}"${n.href === active ? ' class="active" aria-current="page"' : ''}>${esc(n.label)}</a>`).join('')}
        </nav>
        <button class="nav-toggle" id="nav-toggle" aria-label="Menu" aria-expanded="false" aria-controls="nav-links"><span></span><span></span></button>`;
    const toggle = $('#nav-toggle'), links = $('#nav-links');
    toggle.addEventListener('click', () =>
    {
        const open = !links.classList.contains('open');
        links.classList.toggle('open', open);
        host.classList.toggle('menu-open', open);
        toggle.setAttribute('aria-expanded', String(open));
    });
    links.addEventListener('click', () =>
    {
        links.classList.remove('open');
        host.classList.remove('menu-open');
        toggle.setAttribute('aria-expanded', 'false');
    });
    const onScroll = () => host.classList.toggle('scrolled', window.scrollY > 30);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
}

async function renderFooter()
{
    const host = $('[data-footer]');
    if (!host)
        return;
    let profile = null;
    try { profile = await getProfile(); } catch { /* offline file:// preview */ }
    const socials = profile?.socials ?? [];
    host.innerHTML = `
        <div class="wrap footer-inner">
            <div class="footer-brand">
                <img src="${url('assets/img/mark.svg?v=2')}" alt="" width="40" height="40" loading="lazy">
                <div><b>${esc(profile?.name ?? 'Fahim Fuad')}</b><span>${esc(profile?.role ?? '')}</span></div>
            </div>
            <nav class="footer-links" aria-label="Social">
                ${socials.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join('')}
            </nav>
            <p class="footer-note">&copy; ${new Date().getFullYear()} ${esc(profile?.name ?? 'Fahim Fuad')}</p>
        </div>`;
}

export function initReveal(root = document)
{
    const io = new IntersectionObserver((entries) =>
    {
        for (const e of entries)
        {
            if (!e.isIntersecting)
                continue;
            e.target.classList.add('in');
            io.unobserve(e.target);
        }
    }, { rootMargin: '0px 0px -6% 0px' });
    $$('.reveal:not(.in)', root).forEach((el, i) =>
    {
        el.style.setProperty('--rd', `${(i % 4) * 70}ms`);
        io.observe(el);
    });
}

export function setTitle(t)
{
    document.title = t ? `${t} | Fahim Fuad` : 'Fahim Fuad';
}

renderNav();
renderFooter();
console.log('%cHey, you opened the console.', 'font: 700 14px monospace; color: #888');
console.log('No engine here, just a 2D canvas: assets/js/pages/home.js. The engine I actually care about is at github.com/ridhwandll/Surge_Expired');
document.addEventListener('DOMContentLoaded', () => initReveal());
if (document.readyState !== 'loading')
    initReveal();

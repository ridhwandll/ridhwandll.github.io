// Home: an asteroid field, about, skills, posts, contact.
import { $, esc, url, getProfile, getPosts, getResume, formatDate, initReveal, reducedMotion } from '../site.js?v=2';

async function main()
{
    asteroids($('#hero-canvas'));
    const [profile, posts, resume] = await Promise.all([getProfile(), getPosts(), getResume()]);

    renderAbout(profile);
    renderSkills(resume.skills || []);
    renderPosts(posts.slice(0, 3));
    renderContact(profile);
    initReveal();
}

// --- Hero: an asteroid field. Click a rock to shatter it -------------------------------
// Plain 2D canvas. The loop only runs while the hero is on screen.

function asteroids(canvas)
{
    const ctx = canvas.getContext('2d');
    const rocks = [], sparks = [], rings = [];
    let w = 0, h = 0, running = false, last = 0, respawn = 0;

    const rock = (x, y, r, vx, vy) =>
    {
        const n = 8 + Math.floor(Math.random() * 5);
        const pts = Array.from({ length: n }, (_, i) =>
        {
            const a = (i / n) * Math.PI * 2, d = r * (0.68 + Math.random() * 0.36);
            return [Math.cos(a) * d, Math.sin(a) * d];
        });
        return { x, y, r, vx, vy, a: Math.random() * 6.28, va: (Math.random() - 0.5) * 0.7, pts };
    };
    const target = () => Math.round(Math.min(13, Math.max(5, (w * h) / 110000)));
    const spawn = (fromEdge) =>
    {
        const r = 22 + Math.random() * 40, ang = Math.random() * Math.PI * 2, sp = 12 + Math.random() * 26;
        let x = Math.random() * w, y = Math.random() * h;
        if (fromEdge)
        {
            if (Math.random() < 0.5)
                x = Math.random() < 0.5 ? -r : w + r;
            else
                y = Math.random() < 0.5 ? -r : h + r;
        }
        rocks.push(rock(x, y, r, Math.cos(ang) * sp, Math.sin(ang) * sp));
    };

    const resize = () =>
    {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        w = canvas.clientWidth;
        h = canvas.clientHeight;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        draw();
    };

    const update = (dt) =>
    {
        for (const r of rocks)
        {
            r.x += r.vx * dt;
            r.y += r.vy * dt;
            r.a += r.va * dt;
            // Wrap around the screen edges, like the real thing
            if (r.x < -r.r) r.x = w + r.r;
            else if (r.x > w + r.r) r.x = -r.r;
            if (r.y < -r.r) r.y = h + r.r;
            else if (r.y > h + r.r) r.y = -r.r;
        }
        for (const s of sparks)
        {
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.life -= dt;
        }
        for (const g of rings)
            g.t += dt;
        for (let i = sparks.length - 1; i >= 0; i--)
            if (sparks[i].life <= 0)
                sparks.splice(i, 1);
        for (let i = rings.length - 1; i >= 0; i--)
            if (rings[i].t > 0.45)
                rings.splice(i, 1);
        respawn -= dt;
        if (rocks.length < target() && respawn <= 0)
        {
            spawn(true);
            respawn = 1.2;
        }
    };

    const draw = () =>
    {
        ctx.clearRect(0, 0, w, h);
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (const r of rocks)
        {
            const c = Math.cos(r.a), s = Math.sin(r.a);
            r.pts.forEach(([px, py], i) =>
            {
                const x = r.x + px * c - py * s, y = r.y + px * s + py * c;
                if (i === 0)
                    ctx.moveTo(x, y);
                else
                    ctx.lineTo(x, y);
            });
            ctx.closePath();
        }
        for (const sp of sparks)
        {
            ctx.moveTo(sp.x, sp.y);
            ctx.lineTo(sp.x - sp.vx * 0.04, sp.y - sp.vy * 0.04);
        }
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        for (const g of rings)
        {
            ctx.beginPath();
            ctx.arc(g.x, g.y, 8 + g.t * 260, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 255, 255, ${(0.5 * (1 - g.t / 0.45)).toFixed(3)})`;
            ctx.stroke();
        }
    };

    const frame = (now) =>
    {
        if (!running)
            return;
        const dt = Math.min(0.05, (now - last) / 1000 || 1 / 60);
        last = now;
        update(dt);
        draw();
        requestAnimationFrame(frame);
    };
    const setRunning = (on) =>
    {
        if (on === running)
            return;
        running = on;
        if (on)
        {
            last = performance.now();
            requestAnimationFrame(frame);
        }
    };

    canvas.addEventListener('pointerdown', (e) =>
    {
        const b = canvas.getBoundingClientRect();
        const x = e.clientX - b.left, y = e.clientY - b.top;
        let hit = null, best = Infinity;
        for (const r of rocks)
        {
            const d = Math.hypot(r.x - x, r.y - y);
            if (d < r.r * 1.1 && d < best)
            {
                best = d;
                hit = r;
            }
        }
        if (hit)
        {
            rocks.splice(rocks.indexOf(hit), 1);
            if (hit.r > 18)
                for (let i = 0; i < 2 + (hit.r > 40 ? 1 : 0); i++)
                {
                    const ang = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 50;
                    rocks.push(rock(hit.x, hit.y, hit.r * 0.55, hit.vx + Math.cos(ang) * sp, hit.vy + Math.sin(ang) * sp));
                }
            for (let i = 0; i < 16; i++)
            {
                const ang = Math.random() * Math.PI * 2, sp = 80 + Math.random() * 220;
                sparks.push({ x: hit.x, y: hit.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 0.3 + Math.random() * 0.4 });
            }
        }
        else
            rings.push({ x, y, t: 0 });
        if (!running)
            draw();
    });

    resize();
    for (let i = 0; i < target(); i++)
        spawn(false);
    draw();
    window.addEventListener('resize', resize);
    if (!reducedMotion)
        new IntersectionObserver(([e]) => setRunning(e.isIntersecting)).observe(canvas);
}

// --- About ---------------------------------------------------------------------------------------------

function renderAbout(profile)
{
    $('#bio').innerHTML = profile.bio.map(p => `<p>${esc(p)}</p>`).join('');
    $('#now').innerHTML = `<b>Now${profile.nowUpdated ? ` <span>(${esc(profile.nowUpdated)})</span>` : ''}:</b> ${esc(profile.now)}`;
}

// --- Skills, posts, contact ------------------------------------------------------------------------------

function renderSkills(groups)
{
    $('#skills').innerHTML = groups.map(g => `<dt>${esc(g.group)}</dt><dd>${g.items.map(esc).join(', ')}</dd>`).join('');
}

function renderPosts(posts)
{
    $('#posts').innerHTML = posts.length ? posts.map(p => `
        <li><a href="${url(`blog/post.html?p=${encodeURIComponent(p.slug)}`)}">
            <time datetime="${esc(p.date)}">${esc(formatDate(p.date, { year: 'numeric', month: 'short' }))}</time>
            <span><b>${esc(p.title)}</b>${p.summary ? `<i>${esc(p.summary)}</i>` : ''}</span>
        </a></li>`).join('') : '<li class="note">Nothing yet.</li>';
}

function renderContact(profile)
{
    // Absolute URL: a url() inside a custom property resolves against the stylesheet, not the page
    const icon = (name) => name ? `<i class="ico" style="--ico:url(${new URL(url(`assets/img/icons/${name}.svg`), location.href).href})"></i>` : '<i class="ico ico-link"></i>';
    const insta = profile.socials.find(s => s.icon === 'instagram');
    if (insta)
        $('#contact-cta').innerHTML = `<a class="btn btn-solid" href="${esc(insta.url)}" target="_blank" rel="noopener">${icon('instagram')}DM me on Instagram</a>`;

    const links = profile.socials.map(s => ({ label: s.label, href: s.url, icon: icon(s.icon) }));
    if (profile.email)
        links.push({ label: 'Email', href: `mailto:${profile.email}`, icon: '' });
    $('#socials').innerHTML = links.map(l => `
        <li><a href="${esc(l.href)}" ${/^https?:/.test(l.href) ? 'target="_blank" rel="noopener"' : ''}>${l.icon}${esc(l.label)}</a></li>`).join('');
}

main().catch((err) =>
{
    console.error(err);
    document.querySelectorAll('.loading').forEach(el => { el.classList.remove('loading'); el.textContent = 'Could not load content. Serve the site over http (see README).'; });
});

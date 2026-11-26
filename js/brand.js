// KB Media brand behaviour: intro, viewfinder hero, page shutter, header glow, title reveals.
(function () {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;

    // Header glow only while at the top of the page.
    const onScroll = () => document.body.classList.toggle('kb-scrolled', window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    // Intro (home page, once per visit). The head script decides whether to show it.
    const intro = document.querySelector('.kb-intro');
    if (intro && root.classList.contains('kb-intro-on')) {
        const finish = () => {
            intro.classList.add('out');
            setTimeout(() => root.classList.remove('kb-intro-on'), 420);
        };
        try { sessionStorage.setItem('kbIntro', '1'); } catch (e) {}
        const timer = setTimeout(finish, 3000);
        const skip = intro.querySelector('.skip');
        if (skip) skip.addEventListener('click', () => { clearTimeout(timer); finish(); });
    }

    // Shutter curtains between pages.
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('kb-shut')));
    window.addEventListener('pageshow', () => root.classList.remove('kb-shut'));
    if (!reduce) {
        document.addEventListener('click', (e) => {
            const a = e.target.closest('a[href]');
            if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            if (a.target === '_blank' || a.hasAttribute('download')) return;
            const url = new URL(a.href, location.href);
            if (url.origin !== location.origin) return;
            if (url.pathname === location.pathname && url.search === location.search) return;
            e.preventDefault();
            try { sessionStorage.setItem('kbNav', '1'); } catch (err) {}
            root.classList.add('kb-shut');
            setTimeout(() => { location.href = url.href; }, 260);
        });
    }

    // Section titles go from blurred to sharp as they come into view.
    const titles = document.querySelectorAll('main h2, section h2, .section-label, .portfolio-header h1');
    if ('IntersectionObserver' in window && !reduce) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('kb-in'); io.unobserve(en.target); } });
        }, { threshold: 0.2 });
        titles.forEach((t) => { if (!t.closest('.kb-hero')) { t.classList.add('kb-reveal'); io.observe(t); } });
    }

    // Viewfinder hero (home page).
    const hero = document.getElementById('hero');
    if (!hero) return;
    const slides = [...hero.querySelectorAll('.slide')];
    const dotsBox = hero.querySelector('.slide-dots');
    const dots = slides.map((_, i) => {
        const d = document.createElement('span');
        if (i === 0) d.className = 'active';
        dotsBox.appendChild(d);
        return d;
    });
    const af = hero.querySelector('.kb-af');
    const iris = hero.querySelector('.kb-iris');
    const ex = hero.querySelector('.kb-hud .ex b');
    const tc = hero.querySelector('.kb-hud .tc b');
    let cur = 0;

    function loadSlide(i) {
        const img = slides[i].querySelector('img');
        if (!img.dataset.src) return;
        const dir = window.innerWidth <= 900 ? 'images/thumbs/' : 'images/';
        const jpg = dir + img.dataset.src;
        img.onerror = () => { img.onerror = null; img.src = jpg; };
        img.src = jpg.replace(/\.jpg$/i, '.webp');
        delete img.dataset.src;
    }
    function setSlide(i) {
        const s = slides[i].dataset;
        const [x, y] = (s.af || '55,50').split(',');
        af.style.setProperty('--ax', x + '%');
        af.style.setProperty('--ay', y + '%');
        ex.textContent = s.exp || '';
    }
    function swap() {
        slides[cur].classList.remove('active'); dots[cur].classList.remove('active');
        cur = (cur + 1) % slides.length;
        slides[cur].classList.add('active'); dots[cur].classList.add('active');
        setSlide(cur);
        loadSlide((cur + 1) % slides.length);
    }
    function animR(from, to, ms, done) {
        const st = performance.now();
        function step(n) {
            const p = Math.min(1, (n - st) / ms);
            const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
            iris.style.setProperty('--r', (from + (to - from) * e) + '%');
            if (p < 1) requestAnimationFrame(step); else if (done) done();
        }
        requestAnimationFrame(step);
    }
    function next() {
        if (reduce) { swap(); return; }
        af.classList.add('lock');
        setTimeout(() => {
            af.classList.remove('lock');
            animR(150, 0, 380, () => { swap(); animR(0, 150, 520); });
        }, 450);
    }

    setSlide(0);
    window.addEventListener('load', () => loadSlide(1));

    // Timecode in mm:ss:frames (25 fps).
    const t0 = performance.now();
    setInterval(() => {
        const ms = performance.now() - t0;
        const s = Math.floor(ms / 1000), f = Math.floor(ms / 40) % 25;
        tc.textContent = [Math.floor(s / 60), s % 60, f].map((n) => String(n).padStart(2, '0')).join(':');
    }, 80);

    // Cycle every 5 s, only while the hero is on screen and the tab is visible.
    let visible = true, timer = null;
    const start = () => { if (!timer) timer = setInterval(() => { if (visible && !document.hidden) next(); }, 5000); };
    if ('IntersectionObserver' in window) {
        new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { threshold: 0.3 }).observe(hero);
    }
    setTimeout(start, root.classList.contains('kb-intro-on') ? 2600 : 0);
})();

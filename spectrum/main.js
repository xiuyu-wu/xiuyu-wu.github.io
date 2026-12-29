(() => {
  const root = document.documentElement;
  const theme = document.querySelector('.theme');
  const header = document.querySelector('header');
  const links = [...header.querySelectorAll('nav a')];
  const sections = links.map(link => document.querySelector(link.hash));
  const dialog = document.querySelector('#wechat-dialog');
  const trigger = document.querySelector('.wechat');
  const email = document.querySelector('.email');
  const address = email.querySelector('#email-address');
  const mailto = email.querySelector('a');
  const tip = email.querySelector('.email-tip');
  const feedback = email.querySelector('.email-feedback');

  function showTheme(dark) {
    root.dataset.theme = dark ? 'dark' : 'light';
    const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
    theme.title = label;
    theme.setAttribute('aria-label', label);
    document.querySelector('meta[name="theme-color"]').content = dark ? '#121317' : '#f7f8fa';
  }

  let dark = root.dataset.theme === 'dark';
  let switching = false;
  showTheme(dark);
  theme.addEventListener('click', async () => {
    dark = !dark;
    try { localStorage.setItem('homepage-theme', dark ? 'dark' : 'light'); } catch {}
    if (!document.startViewTransition) {
      root.classList.add('crossfade');
      showTheme(dark);
      return;
    }
    // Coalesce clicks during a sweep instead of flashing through skipped frames.
    if (switching) return;
    switching = true;
    try {
      // Let a very fast double tap cancel before snapshot capture briefly
      // suspends hit testing in WebKit.
      await new Promise(resolve => setTimeout(resolve, 32));
      while (dark !== (root.dataset.theme === 'dark')) {
        const transition = document.startViewTransition(() => {
          // Only the outgoing page is a snapshot. The live controls underneath
          // can receive another click before the first exposure has finished.
          root.classList.add('developing');
          showTheme(dark);
        });
        await transition.finished;
        root.classList.remove('developing');
      }
    } catch {
      root.classList.remove('developing');
      showTheme(dark);
    } finally {
      switching = false;
    }
  });

  // A first tap substitutes for hover. The link itself still opens the mail app.
  let clearTimer;
  let touch = false;
  function placeTip() {
    const rect = email.getBoundingClientRect();
    const space = tip.offsetHeight + 12;
    const below = innerHeight - rect.bottom >= space || rect.top - header.offsetHeight < space;
    tip.classList.toggle('below', below);
  }
  function revealTip() {
    email.classList.remove('dismissed');
    placeTip();
  }
  function clearCopy() {
    clearTimeout(clearTimer);
    delete email.dataset.result;
    feedback.textContent = '';
  }
  function dismissTip() {
    clearCopy();
    email.classList.remove('pinned');
    if (document.activeElement === tip) mailto.focus({preventScroll: true});
    email.classList.add('dismissed');
  }
  mailto.addEventListener('pointerdown', event => { touch = event.pointerType === 'touch'; });
  mailto.addEventListener('click', event => {
    if (event.detail && (touch || matchMedia('(hover: none)').matches) && !email.classList.contains('pinned')) {
      event.preventDefault();
      email.classList.add('pinned');
      revealTip();
    }
  });
  email.addEventListener('pointerenter', revealTip);
  email.addEventListener('focusin', revealTip);
  email.addEventListener('focusout', event => {
    if (event.relatedTarget && !email.contains(event.relatedTarget)) dismissTip();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') dismissTip();
  });
  document.addEventListener('pointerdown', event => {
    if (!email.contains(event.target)) dismissTip();
  });
  tip.addEventListener('click', async () => {
    clearCopy();
    revealTip();
    try {
      await navigator.clipboard.writeText(address.textContent);
      email.dataset.result = 'copied';
      feedback.textContent = 'Copied';
      clearTimer = setTimeout(clearCopy, 2000);
    } catch {
      // Keep the real, selectable address visible if clipboard access is denied.
      email.dataset.result = 'manual';
      feedback.textContent = 'Copy manually';
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
  });

  trigger.addEventListener('click', () => dialog.showModal());
  dialog.querySelector('.dismiss').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => trigger.focus({preventScroll:true}));

  let pending = false;
  function indicateSection() {
    pending = false;
    if (email.dataset.result || email.matches(':hover, :focus-within, .pinned')) placeTip();
    const atBottom = window.scrollY + window.innerHeight >= root.scrollHeight - 4;
    const boundary = header.offsetHeight + 44;
    const active = atBottom ? links.length - 1 : sections.findLastIndex(section => section.getBoundingClientRect().top <= boundary);
    header.classList.toggle('scrolled', window.scrollY > 8);
    links.forEach((link, i) => {
      if (i === active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }

  function scheduleIndicator() {
    if (!pending) requestAnimationFrame(indicateSection);
    pending = true;
  }

  indicateSection();
  window.addEventListener('scroll', scheduleIndicator, {passive: true});
  window.addEventListener('resize', scheduleIndicator);
  new ResizeObserver(scheduleIndicator).observe(document.body);
})();

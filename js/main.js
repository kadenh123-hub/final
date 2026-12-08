document.addEventListener('DOMContentLoaded', () => {
  const path = currentPath();
  document.querySelectorAll('[data-nav-path]').forEach((link) => {
    const linkPath = link.getAttribute('data-nav-path');
    const active = linkPath === '/'
      ? path === '/'
      : path === linkPath || path.startsWith(linkPath + '/');
    if (active) link.classList.add('is-active');
  });

  document.querySelectorAll('.nav-item').forEach((item) => {
    const parent = item.querySelector('.nav-parent');
    const setOpen = (open) => {
      if (parent) parent.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    item.addEventListener('mouseenter', () => {
      item.classList.remove('nav-suppress');
      setOpen(true);
    });
    item.addEventListener('mouseleave', () => {
      item.classList.remove('nav-suppress');
      setOpen(false);
    });
    item.addEventListener('focusin', () => {
      if (!item.classList.contains('nav-suppress')) setOpen(true);
    });
    item.addEventListener('focusout', (e) => {
      if (!item.contains(e.relatedTarget)) {
        item.classList.remove('nav-suppress');
        setOpen(false);
      }
    });
    item.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      item.classList.add('nav-suppress');
      setOpen(false);
      if (parent) parent.focus();
    });
  });

  const menuBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', () => {
      const isOpen = !mobileMenu.classList.contains('hidden');
      mobileMenu.classList.toggle('hidden', isOpen);
      menuBtn.setAttribute('aria-expanded', String(!isOpen));
    });
  }
  document.querySelectorAll('[data-accordion-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const panel = document.getElementById(btn.getAttribute('data-accordion-toggle'));
      if (panel) panel.classList.toggle('hidden');
      const icon = btn.querySelector('[data-accordion-icon]');
      if (icon) icon.classList.toggle('rotate-45');
    });
  });

  document.querySelectorAll('.ba-slider').forEach((slider) => {
    const afterImg = slider.querySelector('.ba-after');
    const handle = slider.querySelector('.ba-handle');
    if (!afterImg || !handle) return;
    let dragging = false;

    const setPct = (pct) => {
      pct = Math.max(0, Math.min(100, pct));
      afterImg.style.clipPath = `inset(0 0 0 ${pct}%)`;
      handle.style.left = pct + '%';
      const rounded = String(Math.round(pct));
      handle.setAttribute('aria-valuenow', rounded);
      handle.setAttribute('aria-valuetext', rounded + ' percent before');
    };

    const setFromClientX = (clientX) => {
      const rect = slider.getBoundingClientRect();
      if (!rect.width) return;
      setPct(((clientX - rect.left) / rect.width) * 100);
    };

    setPct(Number(handle.getAttribute('aria-valuenow') || '50'));

    handle.addEventListener('pointerdown', (e) => {
      dragging = true;
      handle.setPointerCapture(e.pointerId);
    });
    const stopDrag = () => { dragging = false; };
    handle.addEventListener('pointerup', stopDrag);
    handle.addEventListener('pointercancel', stopDrag);
    slider.addEventListener('pointermove', (e) => {
      if (dragging) setFromClientX(e.clientX);
    });
    slider.addEventListener('pointerdown', (e) => {
      if (e.target === handle || handle.contains(e.target)) return;
      setFromClientX(e.clientX);
    });
    handle.addEventListener('keydown', (e) => {
      const current = Number(handle.getAttribute('aria-valuenow') || '50');
      let next = null;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = current - 5;
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = current + 5;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = 100;
      else return;
      e.preventDefault();
      setPct(next);
    });
  });
});

function currentPath() {
  let path = window.location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
  return path || '/';
}

// Leads submit to Netlify Forms (form name "quote-request", declared in quote.html).
// Submissions land in Netlify dashboard -> Forms. Turn on email notifications there.
function encodeFormData(data) {
  return Object.keys(data).map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(data[k] == null ? '' : data[k])).join('&');
}
let selectedServices = [];
let squareFootage = 2500;

function validateStep1() {
  const checks = document.querySelectorAll('.q-check:checked');
  if (checks.length === 0) { document.getElementById('q-error-1').classList.remove('hidden'); return; }
  document.getElementById('q-error-1').classList.add('hidden');
  selectedServices = Array.from(checks).map((c) => c.value);
  squareFootage = parseInt(document.getElementById('q-sqft').value, 10);
  goToQuoteStep(2);
}

function showSubmitError() {
  const submitError = document.getElementById('q-error-submit');
  if (submitError) submitError.classList.remove('hidden');
}

async function submitQuote() {
  const nameEl = document.getElementById('q-name');
  const emailEl = document.getElementById('q-email');
  const phoneEl = document.getElementById('q-phone');
  const cityEl = document.getElementById('q-city-select');
  const n = nameEl.value.trim();
  const e = emailEl.value.trim();
  const p = phoneEl.value.trim();
  const c = cityEl.value;
  const submitError = document.getElementById('q-error-submit');
  if (submitError) submitError.classList.add('hidden');
  if (!n || !e || !p || !c || !e.includes('@')) {
    document.getElementById('q-error-2').classList.remove('hidden');
    return;
  }
  document.getElementById('q-error-2').classList.add('hidden');

  // Each range is about half as wide as before, centered on the same midpoint.
  const rateTable = [
    { match: 'House Washing', min: 0.193, max: 0.298 },
    { match: 'Roof Washing', min: 0.263, max: 0.388 },
    { match: 'Concrete Cleaning', min: 0.178, max: 0.293 },
    { match: 'Deck Staining', min: 0.235, max: 0.345 },
    { match: 'Commercial Building Cleaning', min: 0.313, max: 0.438 },
    { match: 'Pressure Washing', min: 0.208, max: 0.323 },
  ];
  const defaultRate = { min: 0.193, max: 0.298 };

  const serviceBreakdown = selectedServices.map((s) => {
    const rate = rateTable.find((r) => s === r.match) || defaultRate;
    const minPrice = Math.max(199, Math.round(squareFootage * rate.min));
    // The old max floor was a flat $249 (the $199 floor plus $50). Tie it to the
    // min instead so a small job still shows a range and the max cannot fall
    // to or below the min when the floor is what sets the price.
    const maxPrice = Math.max(minPrice + 50, Math.round(squareFootage * rate.max));
    return { name: s, minPrice, maxPrice };
  });

  const totalMin = serviceBreakdown.reduce((sum, s) => sum + s.minPrice, 0);
  const totalMax = serviceBreakdown.reduce((sum, s) => sum + s.maxPrice, 0);
  const estimatedPriceRange = `$${totalMin.toLocaleString()} - $${totalMax.toLocaleString()}`;
  const priceBreakdown = serviceBreakdown.map((s) => `${s.name}: $${s.minPrice.toLocaleString()} - $${s.maxPrice.toLocaleString()}`).join(' | ');
  const bot = document.querySelector('form[name="quote-request"] input[name="bot-field"]');
  const leadPayload = {
    "form-name": "quote-request",
    "bot-field": bot ? bot.value : "",
    fullName: n,
    email: e,
    phone: p,
    city: c,
    services: selectedServices.join(', '),
    squareFootage: String(squareFootage),
    estimatedPriceRange,
    priceBreakdown,
    source: "Website Instant Quote Funnel",
  };

  const btn = document.getElementById('submit-btn');
  const origText = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<span>Sending your request...</span>';
  try {
    const response = await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: encodeFormData(leadPayload),
    });
    if (!response.ok) throw new Error('Form submission failed (' + response.status + ')');
  } catch (err) {
    console.warn('Lead capture: the quote form could not be submitted.', err);
    showSubmitError();
    btn.disabled = false;
    btn.innerHTML = origText;
    return;
  }

  btn.disabled = false;
  btn.innerHTML = origText;
  const breakdownEl = document.getElementById('res-breakdown');
  breakdownEl.innerHTML = serviceBreakdown.map((s) => `
    <div class="flex justify-between items-center py-2 border-b border-slate-100 last:border-0">
      <span class="text-sm font-semibold text-slate-700">${s.name}</span>
      <span class="text-sm font-bold text-brand-navy">$${s.minPrice.toLocaleString()} - $${s.maxPrice.toLocaleString()}</span>
    </div>`).join('');
  document.getElementById('res-sqft').innerText = `${squareFootage.toLocaleString()} SQ FT`;
  document.getElementById('res-price').innerText = estimatedPriceRange;
  document.getElementById('res-name').innerText = n.split(' ')[0];
  document.getElementById('res-email').innerText = e;
  goToQuoteStep(3);
}

function goToQuoteStep(step) {
  [1, 2, 3].forEach((i) => document.getElementById('q-step-' + i).classList.add('hidden'));
  document.getElementById('q-step-' + step).classList.remove('hidden');
  [1, 2, 3].forEach((i) => {
    const tab = document.getElementById('q-tab-' + i);
    if (!tab) return;
    const circle = tab.querySelector('span');
    if (i < step) { tab.className = 'text-green-500 flex flex-col items-center gap-1'; circle.className = 'w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center font-bold'; circle.innerHTML = '&#10003;'; }
    else if (i === step) { tab.className = 'text-brand-coral flex flex-col items-center gap-1'; circle.className = 'w-8 h-8 rounded-full bg-brand-coral text-white flex items-center justify-center font-bold'; circle.innerHTML = String(i); }
    else { tab.className = 'text-slate-400 flex flex-col items-center gap-1'; circle.className = 'w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold'; circle.innerHTML = String(i); }
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

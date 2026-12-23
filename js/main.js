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

  setupServiceMaps();
  setupQuoteForm();
  setupReferral();
  setupCustomRequest();
  setupReviewsCarousel();
});

const SERVICE_CITIES = [
  { name: 'Atlanta', lat: 33.7490, lng: -84.3880, href: '/locations/atlanta' },
  { name: 'Sandy Springs', lat: 33.9304, lng: -84.3733, href: '/locations/sandy-springs' },
  { name: 'Alpharetta', lat: 34.0754, lng: -84.2941, href: '/locations/alpharetta' },
  { name: 'Marietta', lat: 33.9526, lng: -84.5499, href: '/locations/marietta' },
  { name: 'Roswell', lat: 34.0232, lng: -84.3616, href: '/locations/roswell' },
  { name: 'Johns Creek', lat: 34.0289, lng: -84.1986, href: '/locations/johns-creek' },
  { name: 'Milton', lat: 34.1321, lng: -84.3007, href: '/locations/milton' },
  { name: 'Woodstock', lat: 34.1015, lng: -84.5194, href: '/locations/woodstock' },
  { name: 'Canton', lat: 34.2368, lng: -84.4908, href: '/locations/canton' },
  { name: 'Dunwoody', lat: 33.9462, lng: -84.3346, href: '/locations/dunwoody' },
  { name: 'Brookhaven', lat: 33.8651, lng: -84.3366, href: '/locations/brookhaven' },
  { name: 'Smyrna', lat: 33.8839, lng: -84.5144, href: '/locations/smyrna' },
  { name: 'Vinings', lat: 33.8676, lng: -84.4649, href: '/locations/vinings' },
  { name: 'Buckhead', lat: 33.8407, lng: -84.3806, href: '/locations/buckhead' },
  { name: 'Peachtree Corners', lat: 33.9698, lng: -84.2216, href: '/locations/peachtree-corners' },
];

function loadLeaflet() {
  if (window.L) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    css.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
    css.crossOrigin = '';
    document.head.appendChild(css);
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
    script.crossOrigin = '';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Leaflet failed to load'));
    document.head.appendChild(script);
  });
}

function initServiceMap(el) {
  const map = L.map(el, { scrollWheelZoom: false, zoomControl: true });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
  }).addTo(map);
  const icon = L.divIcon({
    className: 'city-pin',
    html: '<span class="city-pin-dot"></span>',
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
  const bounds = [];
  const markers = [];
  SERVICE_CITIES.forEach((city) => {
    const marker = L.marker([city.lat, city.lng], { icon, title: city.name, keyboard: true, alt: city.name }).addTo(map);
    marker.city = city;
    marker.bindTooltip(city.name, { direction: 'top', offset: [0, -14] });
    markers.push(marker);
    bounds.push([city.lat, city.lng]);
  });
  markers.forEach((marker) => {
    marker.on('click', () => {
      const origin = map.latLngToContainerPoint(marker.getLatLng());
      const cluster = markers.filter((other) => origin.distanceTo(map.latLngToContainerPoint(other.getLatLng())) < 36);
      if (cluster.length < 2) {
        window.location.href = marker.city.href;
        return;
      }
      const links = cluster.map((other) => '<a href="' + other.city.href + '">' + other.city.name + '</a>').join('');
      marker.bindPopup('<div class="city-cluster">' + links + '</div>').openPopup();
    });
  });
  const fit = () => {
    if (el.clientHeight < 1) return;
    map.invalidateSize();
    if (!el.dataset.fitted) {
      map.fitBounds(bounds, { padding: [28, 28] });
      el.dataset.fitted = '1';
    }
  };
  map.whenReady(() => {
    requestAnimationFrame(() => requestAnimationFrame(fit));
  });
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => fit());
    ro.observe(el);
  } else {
    window.addEventListener('resize', () => map.invalidateSize());
  }
  el.addEventListener('click', () => { map.scrollWheelZoom.enable(); }, { once: true });
}

function setupServiceMaps() {
  const maps = document.querySelectorAll('[data-service-map]');
  if (!maps.length) return;
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    loadLeaflet().then(() => maps.forEach(initServiceMap)).catch((err) => console.warn(err));
  };
  if (!('IntersectionObserver' in window)) {
    start();
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      observer.disconnect();
      start();
    }
  }, { rootMargin: '240px' });
  maps.forEach((el) => observer.observe(el));
}

function currentPath() {
  let path = window.location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
  return path || '/';
}

// Leads submit to Netlify Forms (form name "quote-request", declared in quote.html).
// Submissions land in Netlify dashboard -> Forms. Turn on email notifications there.
// Netlify stores one file per named field, so each photo uses its own field name.
const PHOTO_FIELD_NAMES = ['projectPhotos', 'projectPhoto2', 'projectPhoto3', 'projectPhoto4', 'projectPhoto5'];
const PHOTO_MAX_COUNT = 5;
const PHOTO_MAX_TOTAL_BYTES = 8 * 1024 * 1024;
const PHOTO_MAX_FILE_BYTES = 8 * 1024 * 1024;
const COMMERCIAL_CUSTOM_TYPES = [
  'Large building',
  'Multiple buildings',
  'Parking lot',
  'Shopping center',
  'School or university',
  'Post-construction cleanup',
  'Square footage unknown',
];

function encodeFormData(data) {
  return Object.keys(data).map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(data[k] == null ? '' : data[k])).join('&');
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function validatePhotoFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return { files: [], error: '' };
  if (files.length > PHOTO_MAX_COUNT) {
    return { files, error: 'Please attach no more than ' + PHOTO_MAX_COUNT + ' photos.' };
  }
  let total = 0;
  for (const file of files) {
    const type = String(file.type || '').toLowerCase();
    const name = String(file.name || '').toLowerCase();
    const imageLike = type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif|gif)$/.test(name);
    if (!imageLike) {
      return { files, error: file.name + ' is not a photo. Attach JPG, PNG, WEBP, or HEIC files.' };
    }
    if (file.size > PHOTO_MAX_FILE_BYTES) {
      return { files, error: file.name + ' is ' + formatBytes(file.size) + '. Each photo must be 8 MB or smaller.' };
    }
    total += file.size;
  }
  if (total > PHOTO_MAX_TOTAL_BYTES) {
    return { files, error: 'Those photos total ' + formatBytes(total) + '. Please keep the combined size at 8 MB or less.' };
  }
  return { files, error: '' };
}

function renderPhotoSelection(input, listId, errorId) {
  const list = document.getElementById(listId);
  const errorEl = document.getElementById(errorId);
  const result = validatePhotoFiles(input && input.files);
  if (list) {
    list.innerHTML = '';
    result.files.forEach((file) => {
      const item = document.createElement('li');
      item.textContent = file.name + ' (' + formatBytes(file.size) + ')';
      list.appendChild(item);
    });
    list.classList.toggle('hidden', result.files.length === 0);
  }
  if (errorEl) {
    errorEl.textContent = result.error;
    errorEl.classList.toggle('hidden', !result.error);
  }
  if (input) input.setAttribute('aria-invalid', result.error ? 'true' : 'false');
  return result;
}

function setupPhotoInput(inputId, listId, errorId) {
  const input = document.getElementById(inputId);
  if (!input) return;
  input.addEventListener('change', () => {
    renderPhotoSelection(input, listId, errorId);
  });
}

async function postNetlifyForm(fields, files) {
  const body = new FormData();
  Object.keys(fields).forEach((key) => {
    body.append(key, fields[key] == null ? '' : String(fields[key]));
  });
  const photoCheck = validatePhotoFiles(files);
  if (photoCheck.error) throw new Error(photoCheck.error);
  photoCheck.files.forEach((file, index) => {
    body.append(PHOTO_FIELD_NAMES[index], file, file.name);
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  let response;
  try {
    response = await fetch('/', { method: 'POST', body, signal: controller.signal });
  } catch (err) {
    if (err && err.name === 'AbortError') throw new Error('Form submission timed out');
    throw err;
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) throw new Error('Form submission failed (' + response.status + ')');
  return response;
}

// Most rates are dollars per sq ft. Window Cleaning is dollars per window.
// Unmatched service names use the house rate.
// Round in integer hundredths so 0.35 * sqft lands on the decimal half-step.
// Plain Math.round(sqft * 0.35) is $1 low wherever the true product is x.5,
// because 0.35 is not exact in binary (650 sq ft is 227.5, which must be $228).
const QUOTE_RATES = [
  { match: 'House Washing', min: 0.15, max: 0.25 },
  { match: 'Roof Washing', min: 0.20, max: 0.35 },
  { match: 'Concrete Cleaning', min: 0.10, max: 0.17 },
  { match: 'Deck Staining', min: 0.75, max: 1.25 },
  { match: 'Commercial Building Cleaning', min: 0.10, max: 0.25 },
  { match: 'Pressure Washing', min: 0.10, max: 0.20 },
  // min/max is the base per-window rate. screensMin/screensMax applies when
  // "Screens on windows?" is checked.
  { match: 'Window Cleaning', min: 5, max: 9, screensMin: 7, screensMax: 11, unit: 'windows' },
];
const DEFAULT_QUOTE_RATE = { min: 0.15, max: 0.25 };
const JOB_MINIMUM = 200;
const SQFT_MIN = 500;
const SQFT_MAX = 6000;
const COMMERCIAL_SQFT_MAX = 250000;
const SQFT_STEP = 100;
const WINDOW_MAX = 90;
const COMMERCIAL_WINDOW_MAX = 2000;

function roundRate(quantity, rate) {
  const hundredths = Math.round(rate * 100);
  return Math.round((quantity * hundredths) / 100);
}

function rateFor(name) {
  return QUOTE_RATES.find((r) => name === r.match) || DEFAULT_QUOTE_RATE;
}

function priceLine(name, quantity, options) {
  const rate = rateFor(name);
  const screens = !!(options && options.screens && rate.screensMin != null);
  const min = screens ? rate.screensMin : rate.min;
  const max = screens ? rate.screensMax : rate.max;
  return {
    name,
    quantity,
    unit: rate.unit || 'sqft',
    screens,
    rateMin: min,
    rateMax: max,
    minPrice: roundRate(quantity, min),
    maxPrice: roundRate(quantity, max),
  };
}

function windowRateLabel(screens) {
  const rate = rateFor('Window Cleaning');
  const min = screens ? rate.screensMin : rate.min;
  const max = screens ? rate.screensMax : rate.max;
  return '$' + min + '-$' + max + ' per window';
}

function formatQuantity(line) {
  const n = line.quantity.toLocaleString('en-US');
  if (line.unit === 'windows') return n + (line.quantity === 1 ? ' window' : ' windows');
  return n + ' sq ft';
}

function formatQuantityDetail(line) {
  const quantity = formatQuantity(line);
  if (line.unit !== 'windows') return quantity;
  const screens = line.screens ? 'screens yes' : 'screens no';
  return quantity + ' · $' + line.rateMin + '-$' + line.rateMax + ' per window · ' + screens;
}

function formatQuantitySummary(line) {
  if (line.unit === 'windows') {
    const noun = line.quantity === 1 ? ' window' : ' windows';
    const screens = line.screens ? 'screens yes' : 'screens no';
    return line.name + ': ' + line.quantity.toLocaleString('en-US') + noun + ', ' + screens;
  }
  return line.name + ': ' + line.quantity.toLocaleString('en-US') + ' SQ FT';
}

function formatQuantityField(line) {
  if (line.unit === 'windows') {
    return line.name + ': ' + line.quantity + ' windows, screens: ' + (line.screens ? 'Yes' : 'No');
  }
  return line.name + ': ' + line.quantity;
}

// Line prices stay raw. The $200 floor applies once, to the job total:
// if the summed high end is under $200 the total is a flat $200;
// otherwise the low end is raised to $200 when the raw sum is lower,
// and the high end is left exactly where the rates put it.
function priceJob(lines) {
  const sumMin = lines.reduce((sum, line) => sum + line.minPrice, 0);
  const sumMax = lines.reduce((sum, line) => sum + line.maxPrice, 0);
  if (sumMax < JOB_MINIMUM) {
    return { sumMin, sumMax, totalMin: JOB_MINIMUM, totalMax: JOB_MINIMUM, flat: true };
  }
  return { sumMin, sumMax, totalMin: Math.max(JOB_MINIMUM, sumMin), totalMax: sumMax, flat: false };
}

function formatDollars(amount) {
  return '$' + amount.toLocaleString('en-US');
}

function formatRange(min, max) {
  return formatDollars(min) + ' - ' + formatDollars(max);
}

function formatJobTotal(job) {
  if (job.flat) return formatDollars(JOB_MINIMUM);
  return formatRange(job.totalMin, job.totalMax);
}

function typedQuantity(input) {
  if (input.validity && input.validity.badInput) return null;
  const text = input.value.trim();
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  const n = Number(text);
  if (!Number.isInteger(n)) return null;
  return n;
}

function isCommercialProperty() {
  return selectedProperty('q-property') === 'Commercial';
}

function commercialProjectType() {
  const picked = document.querySelector('input[name="q-commercial-type"]:checked');
  return picked ? picked.value : '';
}

function commercialNeedsCustomEstimate(items) {
  if (!isCommercialProperty()) return false;
  const type = commercialProjectType();
  if (COMMERCIAL_CUSTOM_TYPES.indexOf(type) !== -1) return true;
  return (items || []).some((item) => {
    if (item.unpriced) return true;
    if (item.unit === 'windows') return item.quantity > WINDOW_MAX;
    return item.quantity > SQFT_MAX;
  });
}

function quantityBounds(input) {
  const attr = (name) => (input.getAttribute ? input.getAttribute(name) : null);
  const unit = attr('data-unit') || 'sqft';
  const minAttr = attr('data-min');
  const maxAttr = attr('data-max');
  const stepAttr = attr('data-step');
  const commercial = isCommercialProperty();
  const fallback = unit === 'windows'
    ? { min: 10, max: commercial ? COMMERCIAL_WINDOW_MAX : WINDOW_MAX, step: 1 }
    : { min: SQFT_MIN, max: commercial ? COMMERCIAL_SQFT_MAX : SQFT_MAX, step: SQFT_STEP };
  let max = maxAttr == null ? fallback.max : Number(maxAttr);
  if (commercial && unit === 'sqft') max = Math.max(max, COMMERCIAL_SQFT_MAX);
  if (commercial && unit === 'windows') max = Math.max(max, COMMERCIAL_WINDOW_MAX);
  if (!commercial && unit === 'sqft') max = Math.min(max, SQFT_MAX);
  if (!commercial && unit === 'windows') max = Math.min(max, WINDOW_MAX);
  return {
    unit,
    min: minAttr == null ? fallback.min : Number(minAttr),
    max,
    step: stepAttr == null ? fallback.step : Number(stepAttr),
  };
}

function readQuantity(input) {
  const bounds = quantityBounds(input);
  const card = input.closest ? input.closest('.q-service') : null;
  const unsure = card ? card.querySelector('.q-unsure') : null;
  if (unsure && unsure.checked) return { skip: true };
  if (input.validity && input.validity.badInput) return { error: 'Enter a whole number.' };
  const text = input.value.trim();
  if (text === '') return { skip: true };
  const n = typedQuantity(input);
  if (n == null) return { error: 'Enter a whole number.' };
  if (n < bounds.min || n > bounds.max) {
    return { error: 'Enter between ' + bounds.min.toLocaleString('en-US') + ' and ' + bounds.max.toLocaleString('en-US') + '.' };
  }
  return { value: n, unit: bounds.unit };
}

function showSqftError(card, message) {
  const err = card.querySelector('.q-sqft-error');
  const input = card.querySelector('.q-sqft-input');
  if (err) {
    err.textContent = message;
    err.classList.remove('hidden');
  }
  if (input) input.setAttribute('aria-invalid', 'true');
}

function clearSqftError(card) {
  const err = card.querySelector('.q-sqft-error');
  const input = card.querySelector('.q-sqft-input');
  if (err) {
    err.textContent = '';
    err.classList.add('hidden');
  }
  if (input) input.removeAttribute('aria-invalid');
}

function collectServices() {
  const checks = Array.from(document.querySelectorAll('.q-check:checked'));
  const items = [];
  let invalid = false;
  let firstInvalid = null;
  checks.forEach((check) => {
    const card = check.closest('.q-service');
    const input = card.querySelector('.q-sqft-input');
    const result = readQuantity(input);
    const screensEl = card.querySelector('.q-screens-check');
    const screens = !!(screensEl && screensEl.checked);
    if (result.skip) {
      clearSqftError(card);
      items.push({ name: check.value, quantity: null, screens, unpriced: true });
    } else if (result.error) {
      invalid = true;
      if (!firstInvalid) firstInvalid = input;
      showSqftError(card, result.error);
    } else {
      clearSqftError(card);
      items.push({
        name: check.value,
        quantity: result.value,
        unit: result.unit,
        screens,
        unpriced: false,
      });
    }
  });
  return { items, invalid, empty: checks.length === 0, firstInvalid };
}

function setStep1Error(message) {
  const banner = document.getElementById('q-error-1');
  if (!banner) return;
  if (!message) {
    banner.textContent = '';
    banner.classList.add('hidden');
    return;
  }
  banner.textContent = message;
  banner.classList.remove('hidden');
}

function syncServiceCard(check) {
  const card = check.closest('.q-service');
  if (!card) return;
  const panel = card.querySelector('.q-sqft');
  const on = check.checked;
  card.classList.toggle('is-checked', on);
  if (panel) {
    panel.classList.toggle('hidden', !on);
    panel.setAttribute('aria-hidden', on ? 'false' : 'true');
  }
  if (!on) clearSqftError(card);
}

function stepQuantity(input, dir) {
  const bounds = quantityBounds(input);
  const current = typedQuantity(input);
  let next = current == null ? bounds.min : current + dir * bounds.step;
  if (next < bounds.min) next = bounds.min;
  if (next > bounds.max) next = bounds.max;
  input.value = String(next);
  const card = input.closest('.q-service');
  if (card) clearSqftError(card);
}

function readReferral() {
  const selected = document.querySelector('.q-referral-btn[aria-pressed="true"]');
  const preset = selected ? selected.getAttribute('data-source') || '' : '';
  const textEl = document.getElementById('q-referral-text');
  const text = textEl ? textEl.value.trim() : '';
  if (preset && text) return preset + ' — ' + text;
  return preset || text;
}

function setupQuoteForm() {
  if (!document.querySelector('.q-check')) return;
  const preset = new URLSearchParams(window.location.search).get('property');
  if (preset === 'commercial' || preset === 'residential') {
    const value = preset === 'commercial' ? 'Commercial' : 'Residential';
    const radio = document.querySelector('input[name="q-property"][value="' + value + '"]');
    if (radio) radio.checked = true;
  }
  const syncCommercialPanel = () => {
    const panel = document.getElementById('q-commercial-panel');
    if (panel) panel.classList.toggle('hidden', !isCommercialProperty());
    document.querySelectorAll('.q-sqft-input').forEach((input) => {
      const bounds = quantityBounds(input);
      input.setAttribute('max', String(bounds.max));
      input.setAttribute('data-max', String(bounds.max));
    });
  };
  document.querySelectorAll('input[name="q-property"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      syncCommercialPanel();
      setStep1Error('');
    });
  });
  document.querySelectorAll('input[name="q-commercial-type"]').forEach((radio) => {
    radio.addEventListener('change', () => setStep1Error(''));
  });
  syncCommercialPanel();
  document.querySelectorAll('.q-check').forEach((check) => {
    syncServiceCard(check);
    check.addEventListener('change', () => {
      syncServiceCard(check);
      setStep1Error('');
      if (check.checked && check.value === 'Commercial Building Cleaning' && !document.querySelector('input[name="q-property"]:checked')) {
        const commercial = document.querySelector('input[name="q-property"][value="Commercial"]');
        if (commercial) {
          commercial.checked = true;
          syncCommercialPanel();
        }
      }
    });
  });
  setupPhotoInput('q-photos', 'q-photo-list', 'q-photo-error');
  document.querySelectorAll('.q-step').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wrap = btn.closest('.q-stepper');
      const input = wrap ? wrap.querySelector('.q-sqft-input') : null;
      if (!input) return;
      stepQuantity(input, Number(btn.getAttribute('data-dir')) || 1);
    });
  });
  document.querySelectorAll('.q-sqft').forEach((panel) => {
    if (panel.querySelector('.q-unsure')) return;
    const label = document.createElement('label');
    label.className = 'flex items-center gap-2 mt-3 cursor-pointer';
    label.innerHTML = '<input type="checkbox" class="q-unsure w-4 h-4 accent-brand-coral"> <span class="text-sm font-semibold text-slate-600">I\'m not sure of the size</span>';
    panel.appendChild(label);
    const box = label.querySelector('input');
    box.addEventListener('change', () => {
      const card = panel.closest('.q-service');
      if (box.checked) {
        const input = panel.querySelector('.q-sqft-input');
        if (input) input.value = '';
        if (card) clearSqftError(card);
      }
    });
  });
  document.querySelectorAll('.q-sqft-input').forEach((input) => {
    input.addEventListener('blur', () => {
      const card = input.closest('.q-service');
      const check = card ? card.querySelector('.q-check') : null;
      if (!card || !check || !check.checked) return;
      const result = readQuantity(input);
      if (result.error) showSqftError(card, result.error);
      else clearSqftError(card);
    });
    input.addEventListener('wheel', (event) => {
      event.preventDefault();
    }, { passive: false });
  });
  const screens = document.getElementById('q-window-screens');
  if (screens) {
    const syncRate = () => {
      const label = document.getElementById('q-windows-rate');
      if (label) label.textContent = windowRateLabel(screens.checked);
    };
    screens.addEventListener('change', syncRate);
    syncRate();
  }
}

function setupReferral() {
  if (!document.querySelector('.q-referral-btn')) return;
  document.querySelectorAll('.q-referral-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wasOn = btn.getAttribute('aria-pressed') === 'true';
      document.querySelectorAll('.q-referral-btn').forEach((other) => {
        other.setAttribute('aria-pressed', 'false');
        other.classList.remove('is-selected');
      });
      if (!wasOn) {
        btn.setAttribute('aria-pressed', 'true');
        btn.classList.add('is-selected');
      }
      const err = document.getElementById('q-error-referral');
      if (err) err.classList.add('hidden');
    });
  });
  const referralText = document.getElementById('q-referral-text');
  if (referralText) {
    referralText.addEventListener('input', () => {
      const err = document.getElementById('q-error-referral');
      if (err) err.classList.add('hidden');
    });
  }
}

function selectedProperty(name) {
  const picked = document.querySelector('input[name="' + name + '"]:checked');
  return picked ? picked.value : '';
}

function validateStep1() {
  if (!selectedProperty('q-property')) {
    setStep1Error('Choose residential or commercial.');
    return;
  }
  if (isCommercialProperty() && !commercialProjectType()) {
    setStep1Error('Choose the commercial project type.');
    return;
  }
  const collected = collectServices();
  if (collected.empty) {
    setStep1Error('Please select at least one service.');
    return;
  }
  if (collected.invalid) {
    setStep1Error('Enter a size for each selected service.');
    if (collected.firstInvalid) collected.firstInvalid.focus();
    return;
  }
  setStep1Error('');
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
  const addressEl = document.getElementById('q-address');
  const notesEl = document.getElementById('q-notes');
  const photoEl = document.getElementById('q-photos');
  const address = addressEl ? addressEl.value.trim() : '';
  const notes = notesEl ? notesEl.value.trim() : '';
  const submitError = document.getElementById('q-error-submit');
  if (submitError) submitError.classList.add('hidden');
  const photoCheck = renderPhotoSelection(photoEl, 'q-photo-list', 'q-photo-error');
  if (photoCheck.error) return;
  const contactOk = Boolean(n && e && p && c && address && e.includes('@'));
  const referral = readReferral();
  const referralError = document.getElementById('q-error-referral');
  document.getElementById('q-error-2').classList.toggle('hidden', contactOk);
  if (referralError) referralError.classList.toggle('hidden', Boolean(referral));
  if (!contactOk || !referral) return;

  const collected = collectServices();
  if (collected.empty || collected.invalid) {
    if (collected.empty) setStep1Error('Please select at least one service.');
    else setStep1Error('Enter a size for each selected service.');
    goToQuoteStep(1);
    if (collected.firstInvalid) collected.firstInvalid.focus();
    return;
  }

  const customCommercial = commercialNeedsCustomEstimate(collected.items);
  const pricedItems = customCommercial ? [] : collected.items.filter((item) => !item.unpriced);
  const unpricedItems = customCommercial
    ? collected.items.map((item) => Object.assign({}, item, { unpriced: true }))
    : collected.items.filter((item) => item.unpriced);
  const serviceBreakdown = pricedItems.map((item) => priceLine(item.name, item.quantity, { screens: item.screens }));
  const hasPrices = serviceBreakdown.length > 0;
  const job = hasPrices ? priceJob(serviceBreakdown) : null;
  const estimatedPriceRange = hasPrices ? formatJobTotal(job) : 'Custom estimate';
  const projectTypeDetail = commercialProjectType();
  const buildingCountEl = document.getElementById('q-building-count');
  const buildingCount = buildingCountEl ? buildingCountEl.value.trim() : '';
  const describeUnpriced = (item) => {
    if (item.quantity == null) return item.name + ': size not provided';
    if (item.unit === 'windows' || item.name === 'Window Cleaning') {
      return item.name + ': ' + item.quantity + ' windows, custom estimate';
    }
    return item.name + ': ' + item.quantity + ' sq ft, custom estimate';
  };
  const priceBreakdown = serviceBreakdown.map((s) => `${s.name} (${formatQuantityDetail(s)}): ${formatRange(s.minPrice, s.maxPrice)}`).concat(unpricedItems.map(describeUnpriced)).join(' | ');
  const squareFootage = serviceBreakdown.map((s) => formatQuantityField(s)).concat(unpricedItems.map(describeUnpriced)).join('; ');
  const windowItem = collected.items.find((item) => item.name === 'Window Cleaning');
  const windowScreens = windowItem ? (windowItem.screens ? 'Yes' : 'No') : 'N/A';
  const propertyType = selectedProperty('q-property');
  const bot = document.querySelector('form[name="quote-request"] input[name="bot-field"]');
  const leadPayload = {
    "form-name": "quote-request",
    "bot-field": bot ? bot.value : "",
    fullName: n,
    email: e,
    phone: p,
    city: c,
    propertyType,
    referralSource: referral,
    services: collected.items.map((item) => item.name).join(', '),
    squareFootage,
    windowScreens,
    estimatedPriceRange,
    priceBreakdown,
    address,
    notes,
    commercialProjectType: projectTypeDetail,
    buildingCount,
    source: "Website Instant Quote Funnel",
  };

  const btn = document.getElementById('submit-btn');
  const origText = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<span>Sending your request...</span>';
  try {
    await postNetlifyForm(leadPayload, photoEl ? photoEl.files : null);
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
  const pricedHtml = serviceBreakdown.map((s) => `
    <div class="q-line py-2 border-b border-slate-100">
      <span class="text-sm font-semibold text-slate-700">${s.name}<span class="block text-xs font-semibold text-slate-500">${formatQuantityDetail(s)}</span></span>
      <span class="q-line-price text-sm font-bold text-brand-navy">${formatRange(s.minPrice, s.maxPrice)}</span>
    </div>`).join('');
  const unpricedHtml = unpricedItems.map((item) => {
    const detail = item.quantity == null
      ? 'Size not provided'
      : (item.unit === 'windows' || item.name === 'Window Cleaning'
        ? item.quantity.toLocaleString('en-US') + ' windows'
        : item.quantity.toLocaleString('en-US') + ' sq ft');
    return `
    <div class="q-line py-2 border-b border-slate-100">
      <span class="text-sm font-semibold text-slate-700">${item.name}<span class="block text-xs font-semibold text-slate-500">${detail}</span></span>
      <span class="q-line-price text-sm font-bold text-brand-navy">Custom</span>
    </div>`;
  }).join('');
  breakdownEl.innerHTML = pricedHtml + unpricedHtml;
  document.getElementById('res-sqft').innerText = serviceBreakdown.map((s) => formatQuantitySummary(s)).concat(unpricedItems.map((item) => {
    if (item.quantity == null) return item.name + ': size not provided';
    if (item.unit === 'windows' || item.name === 'Window Cleaning') return item.name + ': ' + item.quantity.toLocaleString('en-US') + ' windows';
    return item.name + ': ' + item.quantity.toLocaleString('en-US') + ' SQ FT';
  })).join('\n');
  document.getElementById('res-price').innerText = estimatedPriceRange;
  const minimumEl = document.getElementById('res-minimum');
  if (minimumEl) {
    minimumEl.textContent = hasPrices
      ? 'A $200 minimum applies to the priced part of the job.'
      : 'No range yet. We will price this from the address and any photos.';
  }
  document.getElementById('res-property').innerText = propertyType;
  document.getElementById('res-city').innerText = c;
  document.getElementById('res-address').innerText = address;
  const notesOut = document.getElementById('res-notes');
  if (notesOut) notesOut.textContent = notes ? notes : '';
  const photosOut = document.getElementById('res-photos');
  if (photosOut) {
    const count = photoEl && photoEl.files ? photoEl.files.length : 0;
    photosOut.textContent = count ? count + (count === 1 ? ' photo attached.' : ' photos attached.') : '';
  }
  document.getElementById('res-name').innerText = n.split(' ')[0];
  document.getElementById('res-email').innerText = e;
  if (window.UP_TRACKING && typeof window.UP_TRACKING.lead === 'function') {
    window.UP_TRACKING.lead({
      form_name: 'quote-request',
      property_type: propertyType,
      city: c,
    });
  }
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

function setupCustomRequest() {
  const root = document.getElementById('custom-request');
  if (!root) return;
  const hide = (id) => {
    const err = document.getElementById(id);
    if (err) err.classList.add('hidden');
  };
  ['c-name', 'c-phone', 'c-email', 'c-city'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => hide('c-error-contact'));
    el.addEventListener('change', () => hide('c-error-contact'));
  });
  const description = document.getElementById('c-description');
  if (description) description.addEventListener('input', () => hide('c-error-description'));
  const syncCommercialFields = () => {
    const fields = document.getElementById('c-commercial-fields');
    if (fields) fields.classList.toggle('hidden', selectedProperty('c-property') !== 'Commercial');
  };
  document.querySelectorAll('input[name="c-property"]').forEach((radio) => {
    radio.addEventListener('change', syncCommercialFields);
  });
  const preset = new URLSearchParams(window.location.search).get('property');
  if (preset === 'commercial' || preset === 'residential') {
    const value = preset === 'commercial' ? 'Commercial' : 'Residential';
    const radio = document.querySelector('input[name="c-property"][value="' + value + '"]');
    if (radio) radio.checked = true;
  }
  syncCommercialFields();
  setupPhotoInput('c-photos', 'c-photo-list', 'c-photo-error');
}

async function submitCustomRequest() {
  const nameEl = document.getElementById('c-name');
  const emailEl = document.getElementById('c-email');
  const phoneEl = document.getElementById('c-phone');
  const cityEl = document.getElementById('c-city');
  const descriptionEl = document.getElementById('c-description');
  const serviceEl = document.getElementById('c-service');
  const n = nameEl.value.trim();
  const e = emailEl.value.trim();
  const p = phoneEl.value.trim();
  const c = cityEl.value;
  const description = descriptionEl.value.trim();
  const serviceRequested = serviceEl ? serviceEl.value.trim() : '';
  const propertyType = selectedProperty('c-property');
  const submitError = document.getElementById('c-error-submit');
  if (submitError) submitError.classList.add('hidden');
  const photoEl = document.getElementById('c-photos');
  const photoCheck = renderPhotoSelection(photoEl, 'c-photo-list', 'c-photo-error');
  if (photoCheck.error) return;
  const addressEl = document.getElementById('c-address');
  const typeEl = document.getElementById('c-commercial-type');
  const buildingEl = document.getElementById('c-building-count');
  const contactOk = Boolean(n && e && p && c && propertyType && serviceRequested && e.includes('@'));
  const referral = readReferral();
  const descriptionOk = description.length > 0;
  document.getElementById('c-error-contact').classList.toggle('hidden', contactOk);
  const referralError = document.getElementById('q-error-referral');
  if (referralError) referralError.classList.toggle('hidden', Boolean(referral));
  document.getElementById('c-error-description').classList.toggle('hidden', descriptionOk);
  if (!contactOk || !referral || !descriptionOk) return;

  const bot = document.querySelector('form[name="custom-request"] input[name="bot-field"]');
  const payload = {
    "form-name": "custom-request",
    "bot-field": bot ? bot.value : "",
    fullName: n,
    email: e,
    phone: p,
    city: c,
    propertyType,
    serviceRequested,
    referralSource: referral,
    description,
    address: addressEl ? addressEl.value.trim() : '',
    commercialProjectType: typeEl ? typeEl.value : '',
    buildingCount: buildingEl ? buildingEl.value.trim() : '',
    source: "Website Custom Request",
  };

  const btn = document.getElementById('c-submit');
  const origText = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<span>Sending your request...</span>';
  try {
    await postNetlifyForm(payload, photoEl ? photoEl.files : null);
  } catch (err) {
    console.warn('Lead capture: the custom request could not be submitted.', err);
    if (submitError) submitError.classList.remove('hidden');
    btn.disabled = false;
    btn.innerHTML = origText;
    return;
  }

  btn.disabled = false;
  btn.innerHTML = origText;
  document.getElementById('c-form').classList.add('hidden');
  document.getElementById('c-success').classList.remove('hidden');
  document.getElementById('c-res-name').innerText = n.split(' ')[0];
  document.getElementById('c-res-email').innerText = e;
  document.getElementById('c-res-property').innerText = propertyType;
  document.getElementById('c-res-city').innerText = c;
  document.getElementById('c-res-service').innerText = serviceRequested;
  document.getElementById('c-res-description').innerText = description;
  if (window.UP_TRACKING && typeof window.UP_TRACKING.lead === 'function') {
    window.UP_TRACKING.lead({
      form_name: 'custom-request',
      property_type: propertyType,
      city: c,
    });
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setupReviewsCarousel() {
  const root = document.querySelector('[data-reviews-carousel]');
  if (!root) return;

  const viewport = root.querySelector('.reviews-carousel-viewport');
  const track = root.querySelector('.reviews-carousel-track');
  const slides = Array.from(track ? track.querySelectorAll('.review-card') : []);
  const prevBtn = root.querySelector('[data-carousel-prev]');
  const nextBtn = root.querySelector('[data-carousel-next]');
  const dotsWrap = root.querySelector('.reviews-carousel-dots');
  const status = root.querySelector('.reviews-carousel-status');
  if (!viewport || !track || !slides.length || !prevBtn || !nextBtn || !dotsWrap) return;

  const AUTO_MS = 6500;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let page = 0;
  let perView = 1;
  let timer = null;
  let hovering = false;
  let focused = false;
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let dragging = false;
  let swiped = false;
  let heightTimer = null;
  let keyboardNav = false;

  const gapPx = () => {
    const styles = window.getComputedStyle(track);
    return parseFloat(styles.columnGap || styles.gap) || 16;
  };

  const getPerView = () => {
    if (window.matchMedia('(min-width: 1024px)').matches) return 3;
    if (window.matchMedia('(min-width: 768px)').matches) return 2;
    return 1;
  };

  const pageCount = () => Math.max(1, Math.ceil(slides.length / perView));

  const startIndex = (pageIndex) => {
    const maxStart = Math.max(0, slides.length - perView);
    return Math.min(pageIndex * perView, maxStart);
  };

  const stopTimer = () => {
    if (timer) {
      window.clearInterval(timer);
      timer = null;
    }
  };

  const canAutoplay = () => !reduceMotion.matches && !hovering && !focused && !document.hidden && !dragging;

  const startTimer = () => {
    stopTimer();
    if (!canAutoplay()) return;
    timer = window.setInterval(() => {
      goTo(page + 1);
    }, AUTO_MS);
  };

  const renderDots = () => {
    const count = pageCount();
    dotsWrap.replaceChildren();
    for (let i = 0; i < count; i += 1) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'reviews-carousel-dot';
      btn.setAttribute('aria-label', 'Show review page ' + (i + 1) + ' of ' + count);
      btn.addEventListener('click', () => goTo(i, true));
      dotsWrap.appendChild(btn);
    }
  };

  const updateUi = () => {
    const start = startIndex(page);
    const end = Math.min(slides.length, start + perView);
    slides.forEach((slide, i) => {
      const visible = i >= start && i < end;
      slide.setAttribute('aria-hidden', visible ? 'false' : 'true');
      if (visible) slide.removeAttribute('inert');
      else slide.setAttribute('inert', '');
    });
    Array.from(dotsWrap.children).forEach((dot, i) => {
      const active = i === page;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-current', active ? 'true' : 'false');
    });
    if (status) {
      status.textContent = start + 1 === end
        ? 'Showing review ' + end + ' of ' + slides.length
        : 'Showing reviews ' + (start + 1) + ' to ' + end + ' of ' + slides.length;
    }
  };

  const pageHeight = (pageIndex) => {
    viewport.style.height = 'auto';
    slides.forEach((slide) => {
      slide.style.minHeight = '';
    });
    const start = startIndex(pageIndex);
    const end = Math.min(slides.length, start + perView);
    let maxHeight = 0;
    for (let i = start; i < end; i += 1) {
      maxHeight = Math.max(maxHeight, slides[i].offsetHeight);
    }
    return maxHeight;
  };

  const applyPageHeight = (pageIndex) => {
    const maxHeight = pageHeight(pageIndex);
    const start = startIndex(pageIndex);
    const end = Math.min(slides.length, start + perView);
    slides.forEach((slide) => {
      slide.style.minHeight = '';
    });
    for (let i = start; i < end; i += 1) {
      slides[i].style.minHeight = maxHeight + 'px';
    }
    viewport.style.height = maxHeight + 'px';
  };

  const goTo = (nextPage, user) => {
    const count = pageCount();
    const fromPage = page;
    page = ((nextPage % count) + count) % count;
    const gap = gapPx();
    const cardWidth = slides[0].getBoundingClientRect().width;
    const offset = startIndex(page) * (cardWidth + gap);
    const nextHeight = Math.max(pageHeight(fromPage), pageHeight(page));
    viewport.style.height = nextHeight + 'px';
    track.style.transition = reduceMotion.matches ? 'none' : 'transform 0.45s ease';
    track.style.transform = 'translateX(' + (-offset) + 'px)';
    updateUi();
    if (heightTimer) window.clearTimeout(heightTimer);
    heightTimer = window.setTimeout(() => applyPageHeight(page), reduceMotion.matches ? 0 : 460);
    if (user) startTimer();
  };

  const layout = () => {
    const nextPerView = getPerView();
    const perViewChanged = nextPerView !== perView;
    perView = nextPerView;
    if (page >= pageCount()) page = pageCount() - 1;
    const gap = gapPx();
    const cardWidth = Math.max(0, (viewport.clientWidth - gap * (perView - 1)) / perView);
    slides.forEach((slide) => {
      slide.style.flex = '0 0 ' + cardWidth + 'px';
      slide.style.width = cardWidth + 'px';
      slide.style.minHeight = '';
    });
    if (perViewChanged || dotsWrap.children.length !== pageCount()) renderDots();
    applyPageHeight(page);
    goTo(page);
  };

  prevBtn.addEventListener('click', () => goTo(page - 1, true));
  nextBtn.addEventListener('click', () => goTo(page + 1, true));

  root.addEventListener('mouseenter', () => {
    hovering = true;
    stopTimer();
  });
  root.addEventListener('mouseleave', () => {
    hovering = false;
    startTimer();
  });
  root.addEventListener('pointerdown', () => {
    keyboardNav = false;
  });
  root.addEventListener('keydown', () => {
    keyboardNav = true;
  });
  root.addEventListener('focusin', () => {
    if (!keyboardNav) return;
    focused = true;
    stopTimer();
  });
  root.addEventListener('focusout', (event) => {
    if (!root.contains(event.relatedTarget)) {
      focused = false;
      startTimer();
    }
  });
  root.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(page - 1, true);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(page + 1, true);
    } else if (event.key === 'Home') {
      event.preventDefault();
      goTo(0, true);
    } else if (event.key === 'End') {
      event.preventDefault();
      goTo(pageCount() - 1, true);
    }
  });

  viewport.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    dragging = true;
    swiped = false;
    stopTimer();
  });
  viewport.addEventListener('pointermove', (event) => {
    if (!dragging || event.pointerId !== pointerId) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) swiped = true;
  });
  const endSwipe = (event) => {
    if (!dragging || (event && event.pointerId !== pointerId)) return;
    dragging = false;
    const dx = (event ? event.clientX : startX) - startX;
    if (swiped && Math.abs(dx) > 40) goTo(dx < 0 ? page + 1 : page - 1, true);
    else startTimer();
    pointerId = null;
  };
  viewport.addEventListener('pointerup', endSwipe);
  viewport.addEventListener('pointercancel', endSwipe);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopTimer();
    else startTimer();
  });
  const onMotionChange = () => {
    if (reduceMotion.matches) stopTimer();
    else startTimer();
    goTo(page);
  };
  if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', onMotionChange);
  else if (reduceMotion.addListener) reduceMotion.addListener(onMotionChange);

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(layout, 120);
  });

  layout();
  startTimer();
}

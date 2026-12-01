'use strict';

const STORAGE_KEY = 'pulse-lang';
const SUPPORTED = ['es', 'en'];

const uiText = {
  es: { period: 'Últimos {days} días' },
  en: { period: 'Last {days} days' }
};

let lang = 'es';
const description = document.querySelector('meta[name="description"]');
const descriptionEs = description?.content;
try {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (SUPPORTED.includes(saved)) lang = saved;
} catch (error) {
  /* Se mantiene el idioma por defecto. */
}

function t(key) {
  return (uiText[lang] && uiText[lang][key]) || key;
}

function applyLang(next) {
  lang = SUPPORTED.includes(next) ? next : 'es';
  document.documentElement.lang = lang;
  if (description) {
    description.content = (lang === 'en' && description.dataset.enDescription) || descriptionEs;
  }

  document.querySelectorAll('[data-es]').forEach((el) => {
    const value = el.dataset[lang];
    if (typeof value === 'string') el.textContent = value;
  });

  document.querySelectorAll('[data-es-aria]').forEach((el) => {
    const value = el.dataset[lang + 'Aria'];
    if (typeof value === 'string') el.setAttribute('aria-label', value);
  });

  document.querySelectorAll('[data-demo-lang]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.demoLang === lang));
  });

  if (document.body.dataset['title' + (lang === 'es' ? 'Es' : 'En')]) {
    document.title = document.body.dataset['title' + (lang === 'es' ? 'Es' : 'En')];
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch (error) {
    /* Sin persistencia el cambio de idioma sigue funcionando. */
  }
  document.dispatchEvent(new Event('demo-language-change'));
}

/* ---------- Dashboard ---------- */
const dashData = {
  '7d': {
    kpis: { orders: 412, conversion: 0.038, churn: 0.012 },
    deltas: { orders: 0.041, conversion: -0.004, churn: 0.001 },
    revenue: [899, 1230, 1040, 1561, 1371, 1702, 1442, 1844, 1490, 1986, 1679, 2176],
    previousRevenue: [693, 1130, 1233, 950, 1387, 1233, 1720, 1489, 1618, 1823, 1772, 1976],
    channelSales: [7921, 5710, 2947, 1842],
    traffic: [55, 28, 17]
  },
  '30d': {
    kpis: { orders: 1684, conversion: 0.041, churn: 0.009 },
    deltas: { orders: 0.096, conversion: 0.006, churn: -0.002 },
    revenue: [3639, 5025, 4418, 6064, 5545, 6758, 5111, 7104, 6411, 7624, 6844, 8317],
    previousRevenue: [3019, 3774, 4246, 5095, 4435, 5756, 5190, 5756, 6227, 6888, 6605, 7831],
    channelSales: [34973, 19672, 12386, 5829],
    traffic: [62, 22, 16]
  },
  '90d': {
    kpis: { orders: 4912, conversion: 0.044, churn: 0.008 },
    deltas: { orders: 0.142, conversion: 0.009, churn: -0.001 },
    revenue: [12190, 11215, 15116, 14140, 18041, 16822, 19748, 18529, 21211, 20235, 22917, 24136],
    previousRevenue: [9340, 10602, 9340, 12369, 13379, 14641, 14893, 16913, 20194, 16913, 19942, 21709],
    channelSales: [79291, 70719, 42860, 21430],
    traffic: [58, 24, 18]
  }
};

function initDashboard() {
  const rangeWrap = document.querySelector('[data-range-group]');
  if (!rangeWrap) return;

  const buttons = Array.from(rangeWrap.querySelectorAll('[data-range]'));
  const salesChannels = document.querySelectorAll('[data-sales-channel]');
  const trafficDonut = document.querySelector('[data-traffic-donut]');
  const trafficLeading = document.querySelector('[data-traffic-leading]');
  const trafficShares = document.querySelectorAll('[data-traffic-share]');
  const orderRows = document.querySelectorAll('[data-order-age]');
  const revenueTicks = document.querySelectorAll('[data-revenue-tick]');
  const revenueRows = document.querySelectorAll('[data-revenue-values] tr');
  const period = document.querySelector('[data-period]');
  const line = document.querySelector('[data-revenue-line]');
  const area = document.querySelector('[data-revenue-area]');
  const previous = document.querySelector('[data-revenue-previous]');
  const links = Array.from(document.querySelectorAll('.dash-nav a'));
  let activeRange = '30d';

  function renderRevenue(current, prior, currency, whole) {
    const intervals = revenueTicks.length - 1;
    const roundedStep = Math.ceil(Math.max(...current, ...prior) / (intervals * 1000)) * 1000;
    const maximum = roundedStep * intervals;
    revenueTicks.forEach((tick, index) => {
      tick.textContent = whole.format(maximum - index * roundedStep);
    });

    const chartPath = (series) => series.map((value, index) => {
      const x = Math.round(index * 640 / (series.length - 1));
      const y = Math.round(210 - value * 210 / maximum);
      return `${index === 0 ? 'M' : 'L'}${x} ${y}`;
    }).join(' ');

    const currentPath = chartPath(current);
    line.setAttribute('d', currentPath);
    area.setAttribute('d', `${currentPath} L640 210 L0 210 Z`);
    previous.setAttribute('d', chartPath(prior));

    revenueRows.forEach((row, index) => {
      const [currentAmount, previousAmount] = row.querySelectorAll('data');
      currentAmount.value = current[index];
      currentAmount.textContent = currency.format(current[index]);
      previousAmount.value = prior[index];
      previousAmount.textContent = currency.format(prior[index]);
    });
  }

  function updateNav() {
    const hash = window.location.hash || '#demo-main';
    links.forEach((link) => {
      const active = link.hash === hash;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  const update = (range) => {
    const data = dashData[range];
    if (!data) return;
    const locale = lang === 'es' ? 'es-BO' : 'en-US';
    const currency = new Intl.NumberFormat(locale, {
      style: 'currency', currency: 'USD', maximumFractionDigits: 0
    });
    const shortCurrency = new Intl.NumberFormat(locale, {
      style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0
    });
    const whole = new Intl.NumberFormat(locale);
    const percentOptions = { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 };
    const percent = new Intl.NumberFormat(locale, percentOptions);
    const delta = new Intl.NumberFormat(locale, { ...percentOptions, signDisplay: 'exceptZero' });
    const formatters = { revenue: currency, orders: whole, conversion: percent, churn: percent };

    const revenue = data.revenue.reduce((total, amount) => total + amount, 0);
    const previousRevenue = data.previousRevenue.reduce((total, amount) => total + amount, 0);
    const kpis = { ...data.kpis, revenue };
    const deltas = { ...data.deltas, revenue: (revenue - previousRevenue) / previousRevenue };

    Object.entries(kpis).forEach(([key, value]) => {
      const el = document.querySelector(`[data-kpi="${key}"]`);
      if (el) el.textContent = formatters[key].format(value);
    });

    Object.entries(deltas).forEach(([key, value]) => {
      const el = document.querySelector(`[data-kpi-delta="${key}"]`);
      if (el) {
        el.textContent = delta.format(value);
        const isDown = value < 0;
        const isUnfavorable = key === 'churn' ? !isDown : isDown;
        el.parentElement.classList.toggle('is-down', isUnfavorable);
        el.parentElement.querySelector('svg')?.classList.toggle('trend-down', isDown);
      }
    });

    const largestSale = Math.max(...data.channelSales);
    salesChannels.forEach((channel, index) => {
      const sales = data.channelSales[index];
      const amount = channel.querySelector('data');
      amount.value = sales;
      amount.textContent = shortCurrency.format(sales);
      channel.querySelector('.sales-bar span').style.setProperty('--h', `${sales * 100 / largestSale}%`);
    });

    const [directShare, searchShare] = data.traffic;
    trafficDonut.style.setProperty('--direct-end', `${directShare}%`);
    trafficDonut.style.setProperty('--search-end', `${directShare + searchShare}%`);
    trafficLeading.textContent = `${directShare}%`;
    trafficShares.forEach((share, index) => {
      share.textContent = `${data.traffic[index]}%`;
    });

    const days = Number.parseInt(range, 10);
    orderRows.forEach((row) => {
      row.hidden = Number(row.dataset.orderAge) >= days;
    });
    period.textContent = t('period').replace('{days}', days);
    renderRevenue(data.revenue, data.previousRevenue, shortCurrency, whole);
  };

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      buttons.forEach((btn) =>
        btn.setAttribute('aria-pressed', String(btn === button))
      );
      activeRange = button.dataset.range;
      update(activeRange);
    });
  });
  document.addEventListener('demo-language-change', () => update(activeRange));
  window.addEventListener('hashchange', updateNav);
  updateNav();
  update(activeRange);
  rangeWrap.hidden = false;
}

function init() {
  if (new URLSearchParams(window.location.search).has('preview')) {
    document.body.classList.add('is-preview');
  }

  document.querySelectorAll('[data-demo-lang]').forEach((button) => {
    button.addEventListener('click', () => applyLang(button.dataset.demoLang));
  });

  applyLang(lang);
  initDashboard();
}

init();

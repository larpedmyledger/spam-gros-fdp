// Verdex — live swap calculator (demo).
// Pricing uses public market data (CoinGecko simple/price). No real funds move.

const COINS = [
  { symbol: "BTC", name: "Bitcoin", id: "bitcoin", decimals: 6 },
  { symbol: "ETH", name: "Ethereum", id: "ethereum", decimals: 5 },
  { symbol: "USDT", name: "Tether", id: "tether", decimals: 2 },
  { symbol: "USDC", name: "USD Coin", id: "usd-coin", decimals: 2 },
  { symbol: "BNB", name: "BNB", id: "binancecoin", decimals: 4 },
  { symbol: "SOL", name: "Solana", id: "solana", decimals: 4 },
  { symbol: "XRP", name: "XRP", id: "ripple", decimals: 3 },
  { symbol: "ADA", name: "Cardano", id: "cardano", decimals: 2 },
  { symbol: "DOGE", name: "Dogecoin", id: "dogecoin", decimals: 2 },
  { symbol: "LTC", name: "Litecoin", id: "litecoin", decimals: 4 },
  { symbol: "MATIC", name: "Polygon", id: "matic-network", decimals: 2 },
  { symbol: "XMR", name: "Monero", id: "monero", decimals: 4 },
];

const FEE_RATE = 0.005; // flat 0.5% service fee on the received amount

// Fallback USD prices used if the live API is unavailable, so the demo always works.
const FALLBACK_USD = {
  bitcoin: 68000,
  ethereum: 3500,
  tether: 1,
  "usd-coin": 1,
  binancecoin: 580,
  solana: 165,
  ripple: 0.52,
  cardano: 0.45,
  dogecoin: 0.16,
  litecoin: 85,
  "matic-network": 0.72,
  monero: 165,
};

let prices = { ...FALLBACK_USD };
let usingLive = false;

const bySymbol = Object.fromEntries(COINS.map((c) => [c.symbol, c]));

function fmt(num, decimals) {
  if (!isFinite(num)) return "0";
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

function usd(num) {
  return "$" + num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fillSelect(select, selectedSymbol) {
  select.innerHTML = COINS.map(
    (c) => `<option value="${c.symbol}">${c.symbol}</option>`
  ).join("");
  select.value = selectedSymbol;
}

// Convert `amount` of `fromSym` into `toSym`, applying the fee to the output.
function convert(amount, fromSym, toSym) {
  const from = bySymbol[fromSym];
  const to = bySymbol[toSym];
  const fromUsd = prices[from.id] || FALLBACK_USD[from.id];
  const toUsd = prices[to.id] || FALLBACK_USD[to.id];
  const grossUsd = amount * fromUsd;
  const grossOut = grossUsd / toUsd;
  const fee = grossOut * FEE_RATE;
  const net = grossOut - fee;
  const rate = fromUsd / toUsd; // 1 fromSym = rate toSym (pre-fee)
  return { grossUsd, grossOut, fee, net, rate, toDecimals: to.decimals };
}

async function fetchPrices() {
  const ids = COINS.map((c) => c.id).join(",");
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`;
  try {
    const res = await fetch(url, { headers: { accept: "application/json" } });
    if (!res.ok) throw new Error("bad status " + res.status);
    const data = await res.json();
    let count = 0;
    for (const c of COINS) {
      if (data[c.id] && typeof data[c.id].usd === "number") {
        prices[c.id] = data[c.id].usd;
        count++;
      }
    }
    usingLive = count > 0;
  } catch (e) {
    usingLive = false;
  }
}

/* ---------- Hero quick-swap ---------- */
const heroEls = {
  fromAmount: document.getElementById("fromAmount"),
  fromCoin: document.getElementById("fromCoin"),
  toAmount: document.getElementById("toAmount"),
  toCoin: document.getElementById("toCoin"),
  rate: document.getElementById("heroRate"),
  meta: document.getElementById("swapMeta"),
  toggle: document.getElementById("swapDirection"),
};

function renderHero() {
  const amount = parseFloat(heroEls.fromAmount.value) || 0;
  const fromSym = heroEls.fromCoin.value;
  const toSym = heroEls.toCoin.value;
  if (fromSym === toSym) {
    heroEls.toAmount.value = fmt(amount, bySymbol[toSym].decimals);
    heroEls.rate.textContent = "1 : 1";
    heroEls.meta.textContent = "Choose two different assets to swap.";
    return;
  }
  const r = convert(amount, fromSym, toSym);
  heroEls.toAmount.value = fmt(r.net, r.toDecimals);
  heroEls.rate.textContent = `1 ${fromSym} ≈ ${fmt(r.rate, r.toDecimals)} ${toSym}`;
  heroEls.meta.textContent = amount > 0
    ? `${fmt(amount, bySymbol[fromSym].decimals)} ${fromSym} → ${fmt(r.net, r.toDecimals)} ${toSym} (after 0.5% fee)`
    : "Enter an amount to see your quote.";
}

/* ---------- Calculator ---------- */
const calcEls = {
  fromAmount: document.getElementById("calcFromAmount"),
  fromCoin: document.getElementById("calcFromCoin"),
  toAmount: document.getElementById("calcToAmount"),
  toCoin: document.getElementById("calcToCoin"),
  toggle: document.getElementById("calcSwapDirection"),
  chips: document.getElementById("calcChips"),
  qRate: document.getElementById("qRate"),
  qFee: document.getElementById("qFee"),
  qSend: document.getElementById("qSend"),
  qReceive: document.getElementById("qReceive"),
  updated: document.getElementById("calcUpdated"),
};

function renderCalc() {
  const amount = parseFloat(calcEls.fromAmount.value) || 0;
  const fromSym = calcEls.fromCoin.value;
  const toSym = calcEls.toCoin.value;
  if (fromSym === toSym) {
    calcEls.toAmount.value = fmt(amount, bySymbol[toSym].decimals);
    calcEls.qRate.textContent = "1 : 1";
    calcEls.qFee.textContent = "—";
    calcEls.qSend.textContent = `${fmt(amount, bySymbol[fromSym].decimals)} ${fromSym}`;
    calcEls.qReceive.textContent = `${fmt(amount, bySymbol[toSym].decimals)} ${toSym}`;
    return;
  }
  const r = convert(amount, fromSym, toSym);
  calcEls.toAmount.value = fmt(r.net, r.toDecimals);
  calcEls.qRate.textContent = `1 ${fromSym} ≈ ${fmt(r.rate, r.toDecimals)} ${toSym}`;
  calcEls.qFee.textContent = `${fmt(r.fee, r.toDecimals)} ${toSym} (${usd(r.grossUsd * FEE_RATE)})`;
  calcEls.qSend.textContent = `${fmt(amount, bySymbol[fromSym].decimals)} ${fromSym} (${usd(r.grossUsd)})`;
  calcEls.qReceive.textContent = `${fmt(r.net, r.toDecimals)} ${toSym}`;
}

function updateSource() {
  const label = usingLive ? "Live market rates" : "Estimated rates (offline)";
  const time = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  calcEls.updated.textContent = `${label} · updated ${time}`;
}

function renderAll() {
  renderHero();
  renderCalc();
  updateSource();
}

function swapPair(fromSel, toSel, render) {
  const a = fromSel.value;
  fromSel.value = toSel.value;
  toSel.value = a;
  render();
}

function init() {
  // Populate selects
  fillSelect(heroEls.fromCoin, "ETH");
  fillSelect(heroEls.toCoin, "USDT");
  fillSelect(calcEls.fromCoin, "USDT");
  fillSelect(calcEls.toCoin, "BTC");

  // Hero events
  heroEls.fromAmount.addEventListener("input", renderHero);
  heroEls.fromCoin.addEventListener("change", renderHero);
  heroEls.toCoin.addEventListener("change", renderHero);
  heroEls.toggle.addEventListener("click", () => swapPair(heroEls.fromCoin, heroEls.toCoin, renderHero));

  // Calc events
  calcEls.fromAmount.addEventListener("input", () => {
    setActiveChip(null);
    renderCalc();
  });
  calcEls.fromCoin.addEventListener("change", renderCalc);
  calcEls.toCoin.addEventListener("change", renderCalc);
  calcEls.toggle.addEventListener("click", () => swapPair(calcEls.fromCoin, calcEls.toCoin, renderCalc));

  calcEls.chips.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-amt]");
    if (!btn) return;
    calcEls.fromAmount.value = btn.dataset.amt;
    setActiveChip(btn);
    renderCalc();
  });

  document.getElementById("startSwapBtn").addEventListener("click", (e) => {
    e.preventDefault();
    alert("This is a design demo — no real swap is executed.");
  });

  document.getElementById("year").textContent = new Date().getFullYear();

  renderAll();

  // Fetch live prices, then re-render and keep refreshing.
  fetchPrices().then(renderAll);
  setInterval(() => fetchPrices().then(renderAll), 30000);
}

function setActiveChip(activeBtn) {
  calcEls.chips.querySelectorAll("button").forEach((b) => b.classList.toggle("is-active", b === activeBtn));
}

document.addEventListener("DOMContentLoaded", init);

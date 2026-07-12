const form = document.getElementById("submit-form");
const sendBtn = document.getElementById("send-btn");
const startBtn = document.getElementById("start-btn");
const stopBtn = document.getElementById("stop-btn");
const clearBtn = document.getElementById("clear-btn");
const consoleEl = document.getElementById("console");

const MAX_COUNT = 1000000;
const MIN_DELAY = 1;
let running = false;
let cancelRun = false;

function showEmptyState() {
  consoleEl.innerHTML =
    '<div class="console__empty">Console ready. Fill the form and click Send.</div>';
}
showEmptyState();

function log(message, type = "muted", block) {
  const empty = consoleEl.querySelector(".console__empty");
  if (empty) empty.remove();

  const time = new Date().toLocaleTimeString("en-GB", { hour12: false });
  const line = document.createElement("div");
  line.className = `log ${type}`;

  const timeEl = document.createElement("span");
  timeEl.className = "log__time";
  timeEl.textContent = time;

  const bodyEl = document.createElement("span");
  bodyEl.className = "log__body";
  bodyEl.textContent = message;

  if (block !== undefined) {
    const pre = document.createElement("pre");
    pre.textContent =
      typeof block === "string" ? block : JSON.stringify(block, null, 2);
    bodyEl.appendChild(pre);
  }

  line.appendChild(timeEl);
  line.appendChild(bodyEl);
  consoleEl.appendChild(line);
  consoleEl.scrollTop = consoleEl.scrollHeight;
}

clearBtn.addEventListener("click", showEmptyState);

function getPayload() {
  return {
    email: document.getElementById("email").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    pseudo: document.getElementById("pseudo").value.trim(),
  };
}

async function sendRequest(payload, label) {
  const prefix = label ? `${label} ` : "";
  log(`${prefix}POST /api/submit`, "info");
  log(`${prefix}Request body`, "muted", payload);

  const started = performance.now();

  try {
    const res = await fetch("/api/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    const elapsed = Math.round(performance.now() - started);

    if (res.ok && data.ok) {
      log(
        `${prefix}Response ${data.status} ${data.statusText || ""} - ${data.durationMs ?? elapsed}ms`.trim(),
        "success"
      );
    } else {
      log(
        `${prefix}Response ${data.status || res.status} - ${data.durationMs ?? elapsed}ms`,
        "error"
      );
    }

    if (data.error) log(`${prefix}Error`, "error", data.error);
    if (data.response !== undefined) log(`${prefix}Response body`, "muted", data.response);
  } catch (err) {
    log(`${prefix}Network error`, "error", err && err.message ? err.message : String(err));
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (running) return;

  sendBtn.disabled = true;
  sendBtn.classList.add("loading");
  try {
    await sendRequest(getPayload());
  } finally {
    sendBtn.disabled = false;
    sendBtn.classList.remove("loading");
  }
});

function setRunningState(isRunning) {
  running = isRunning;
  startBtn.disabled = isRunning;
  startBtn.classList.toggle("loading", isRunning);
  sendBtn.disabled = isRunning;
  stopBtn.disabled = !isRunning;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

startBtn.addEventListener("click", async () => {
  if (running) return;

  let count = parseInt(document.getElementById("count").value, 10);
  let delay = parseInt(document.getElementById("delay").value, 10);

  if (!Number.isFinite(count) || count < 1) count = 1;
  if (count > MAX_COUNT) {
    count = MAX_COUNT;
    log(`Count clamped to hard cap of ${MAX_COUNT}`, "warn");
  }
  if (!Number.isFinite(delay) || delay < MIN_DELAY) {
    delay = MIN_DELAY;
    log(`Delay raised to minimum of ${MIN_DELAY}ms`, "warn");
  }

  document.getElementById("count").value = count;
  document.getElementById("delay").value = delay;

  cancelRun = false;
  setRunningState(true);
  log(`Starting bounded run: ${count} request(s), ${delay}ms apart`, "info");

  const payload = getPayload();
  let done = 0;

  for (let i = 1; i <= count; i++) {
    if (cancelRun) break;
    await sendRequest(payload, `[${i}/${count}]`);
    done = i;
    if (i < count && !cancelRun) await sleep(delay);
  }

  setRunningState(false);
  if (cancelRun) log(`Stopped after ${done} of ${count} request(s)`, "warn");
  else log(`Run complete: ${done} request(s) sent`, "success");
});

stopBtn.addEventListener("click", () => {
  if (!running) return;
  cancelRun = true;
  stopBtn.disabled = true;
  log("Stop requested - finishing current request...", "warn");
});

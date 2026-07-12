const form = document.getElementById("submit-form");
const sendBtn = document.getElementById("send-btn");
const clearBtn = document.getElementById("clear-btn");
const consoleEl = document.getElementById("console");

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

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const payload = {
    email: document.getElementById("email").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    pseudo: document.getElementById("pseudo").value.trim(),
  };

  sendBtn.disabled = true;
  sendBtn.classList.add("loading");

  log("POST /api/submit", "info");
  log("Request body", "muted", payload);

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
        `Response ${data.status} ${data.statusText || ""} - ${data.durationMs ?? elapsed}ms`.trim(),
        "success"
      );
    } else {
      log(
        `Response ${data.status || res.status} - ${data.durationMs ?? elapsed}ms`,
        "error"
      );
    }

    if (data.error) log("Error", "error", data.error);
    if (data.response !== undefined) log("Response body", "muted", data.response);
  } catch (err) {
    log("Network error", "error", err && err.message ? err.message : String(err));
  } finally {
    sendBtn.disabled = false;
    sendBtn.classList.remove("loading");
  }
});

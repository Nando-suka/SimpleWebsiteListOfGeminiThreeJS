(() => {
  const script = document.currentScript;
  if (!script || !script.src) {
    return;
  }

  const baseUrl = new URL(".", script.src);
  const manifestUrl = new URL("demos.json", baseUrl);
  const enabledKey = "demo-tour-enabled";
  const intervalKey = "demo-tour-interval";
  const normalizePath = (pathname) => {
    const path = decodeURIComponent(pathname).replace(/\/+$/, "");
    return path.endsWith(".html") ? path : `${path}/index.html`;
  };

  const host = document.createElement("div");
  host.id = "demo-tour-controls";
  host.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:2147483647";
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `
    <style>
      :host { color-scheme: dark; font: 13px/1.4 system-ui, sans-serif; }
      * { box-sizing: border-box; }
      .panel {
        width: min(330px, calc(100vw - 24px)); padding: 11px 12px;
        color: #f8fafc; background: rgba(10, 15, 28, .94);
        border: 1px solid rgba(148, 163, 184, .42); border-radius: 12px;
        box-shadow: 0 8px 28px rgba(0, 0, 0, .34); backdrop-filter: blur(12px);
      }
      .status { display: block; margin-bottom: 8px; color: #cbd5e1; }
      .controls { display: flex; align-items: center; gap: 7px; }
      button, select, a {
        min-height: 32px; border: 1px solid #475569; border-radius: 7px;
        padding: 5px 9px; color: #f8fafc; background: #1e293b;
        font: inherit; text-decoration: none; cursor: pointer;
      }
      button:hover, select:hover, a:hover { background: #334155; }
      button:focus-visible, select:focus-visible, a:focus-visible {
        outline: 2px solid #38bdf8; outline-offset: 2px;
      }
      .interval { margin-left: auto; }
      @media (max-width: 480px) {
        :host { right: 8px !important; bottom: 8px !important; }
        .panel { width: calc(100vw - 16px); }
      }
    </style>
    <section class="panel" aria-label="Automatic demo tour controls">
      <span class="status" id="tour-status" role="status" aria-live="polite">Loading demo playlist…</span>
      <div class="controls">
        <button id="toggle" type="button">Pause</button>
        <button id="next" type="button">Next demo</button>
        <a id="gallery" href="#">Gallery</a>
        <select id="interval" class="interval" aria-label="Seconds per demo">
          <option value="10">10 sec</option>
          <option value="15">15 sec</option>
        </select>
      </div>
    </section>`;
  document.body.append(host);

  const status = shadow.getElementById("tour-status");
  const toggleButton = shadow.getElementById("toggle");
  const nextButton = shadow.getElementById("next");
  const intervalSelect = shadow.getElementById("interval");
  const galleryLink = shadow.getElementById("gallery");
  galleryLink.href = new URL("index.html", baseUrl).href;

  let demos = [];
  let enabled = sessionStorage.getItem(enabledKey) !== "false";
  let intervalSeconds = sessionStorage.getItem(intervalKey) === "10" ? 10 : 15;
  let timerId = 0;
  let nextAt = 0;
  let currentIndex = -1;

  intervalSelect.value = String(intervalSeconds);
  toggleButton.textContent = enabled ? "Pause" : "Resume";

  const navigateTo = (index) => {
    const destination = new URL(demos[index].href, baseUrl);
    window.location.assign(destination.href);
  };

  const updateStatus = () => {
    const remaining = Math.max(0, Math.ceil((nextAt - Date.now()) / 1000));
    if (currentIndex < 0) {
      status.textContent = `Gallery · ${demos.length} demos · tour starts in ${remaining}s`;
      return;
    }
    status.textContent = `Demo ${currentIndex + 1} of ${demos.length} · next in ${remaining}s`;
  };

  const stopTimer = () => {
    window.clearInterval(timerId);
    timerId = 0;
  };

  const startTimer = () => {
    stopTimer();
    if (!enabled || demos.length === 0) {
      status.textContent = "Tour paused · use Next demo to continue";
      return;
    }
    nextAt = Date.now() + intervalSeconds * 1000;
    updateStatus();
    timerId = window.setInterval(() => {
      if (Date.now() >= nextAt) {
        stopTimer();
        navigateTo((currentIndex + 1) % demos.length);
        return;
      }
      updateStatus();
    }, 250);
  };

  toggleButton.addEventListener("click", () => {
    enabled = !enabled;
    sessionStorage.setItem(enabledKey, String(enabled));
    toggleButton.textContent = enabled ? "Pause" : "Resume";
    startTimer();
  });

  nextButton.addEventListener("click", () => {
    if (demos.length > 0) {
      navigateTo((currentIndex + 1) % demos.length);
    }
  });

  intervalSelect.addEventListener("change", () => {
    intervalSeconds = Number(intervalSelect.value) === 10 ? 10 : 15;
    sessionStorage.setItem(intervalKey, String(intervalSeconds));
    startTimer();
  });

  fetch(manifestUrl)
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Playlist request failed (${response.status})`);
      }
      return response.json();
    })
    .then((playlist) => {
      if (!Array.isArray(playlist) || playlist.length === 0) {
        throw new Error("The demo playlist is empty or invalid.");
      }

      demos = playlist;
      const pagePath = normalizePath(window.location.pathname);
      currentIndex = demos.findIndex(
        (demo) => normalizePath(new URL(demo.href, baseUrl).pathname) === pagePath,
      );

      const list = document.getElementById("demo-list");
      if (list) {
        const fragment = document.createDocumentFragment();
        demos.forEach((demo, index) => {
          const link = document.createElement("a");
          link.className = "demo-card";
          link.href = new URL(demo.href, baseUrl).href;
          const title = document.createElement("strong");
          title.textContent = demo.title;
          const filename = document.createElement("span");
          filename.textContent = demo.href;
          const number = document.createElement("span");
          number.className = "demo-number";
          number.textContent = String(index + 1).padStart(2, "0");
          link.append(number, title, filename);
          fragment.append(link);
        });
        list.replaceChildren(fragment);
        const count = document.getElementById("demo-count");
        if (count) {
          count.textContent = `${demos.length} interactive pages`;
        }
      }

      const startLink = document.getElementById("start-tour");
      if (startLink) {
        startLink.href = new URL(demos[0].href, baseUrl).href;
      }

      startTimer();
    })
    .catch((error) => {
      stopTimer();
      enabled = false;
      toggleButton.textContent = "Resume";
      status.textContent = `Demo tour unavailable: ${error.message}`;
      console.error("Could not load the demo tour playlist.", error);
    });
})();

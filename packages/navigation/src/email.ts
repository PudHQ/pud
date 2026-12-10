/** Renders one live region per document. A native button triggers this handler
 * before or after a client-side route swap, including links in rendered Markdown. */
export function installEmailCopy(doc: Document) {
  if (!doc.defaultView) return () => {};
  const win = doc.defaultView;
  const controller = new win.AbortController();
  const options = { signal: controller.signal };
  const panel = doc.createElement("div");
  panel.dataset.emailFeedback = "";
  const status = doc.createElement("div");
  status.dataset.emailStatus = "";
  status.id = "pud-email-copy-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.setAttribute("aria-atomic", "true");
  const manual = doc.createElement("div");
  manual.dataset.emailManual = "";
  manual.hidden = true;
  const field = doc.createElement("input");
  field.type = "text"; field.readOnly = true; field.spellcheck = false;
  field.setAttribute("aria-label", "Email address to copy");
  field.setAttribute("aria-describedby", status.id);
  const close = doc.createElement("button");
  close.type = "button"; close.textContent = "Close";
  manual.appendChild(field); manual.appendChild(close);
  panel.appendChild(status); panel.appendChild(manual);
  let version = 0, timer = 0, trigger: HTMLButtonElement | null = null;

  function mount() { if (!panel.isConnected) doc.body.appendChild(panel); }
  function clear(restore = false) {
    version++; win.clearTimeout(timer);
    status.textContent = ""; field.value = ""; manual.hidden = true;
    if (restore && trigger?.isConnected) trigger.focus({ preventScroll: true });
    trigger = null;
  }
  async function copy(button: HTMLButtonElement, address: string) {
    clear(); mount(); trigger = button;
    const id = version;
    try {
      await win.navigator.clipboard.writeText(address);
      if (id !== version) return;
      status.textContent = `${address} copied`;
      timer = win.setTimeout(() => clear(), 3800);
    } catch {
      if (id !== version) return;
      status.textContent = "Copy the selected email address manually.";
      field.value = address;
      manual.hidden = false;
      field.focus({ preventScroll: true }); field.select();
    }
  }

  mount();
  doc.addEventListener("click", event => {
    const button = event.target instanceof win.Element
      ? event.target.closest<HTMLButtonElement>("button[data-copy-email]") : null;
    if (button?.dataset.copyEmail) void copy(button, button.dataset.copyEmail);
  }, options);
  close.addEventListener("click", () => clear(true), options);
  field.addEventListener("focus", () => field.select(), options);
  panel.addEventListener("keydown", e => {
    if (e.key === "Escape") { e.preventDefault(); clear(true); }
  }, options);
  win.addEventListener("pagehide", () => clear(), options);
  // Astro replaces the body while preserving document-level listeners.
  doc.addEventListener("astro:before-swap", () => clear(), options);
  doc.addEventListener("astro:after-swap", mount, options);
  return () => { clear(); controller.abort(); panel.remove(); };
}

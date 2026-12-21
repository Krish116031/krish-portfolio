/* Collect editable content before the portfolio renders its project cards. */
(() => {
  let config = window.offlineConfig || {};
  try {
    const request = new XMLHttpRequest();
    request.open("GET", "/api/site", false);
    request.send();
    if (request.status === 200) config = JSON.parse(request.responseText);
  } catch (_) {}
  const fields = [];
  const excluded = "script,style,dialog,#project-grid,.filter-row,.empty-results";
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    if (!node.textContent.trim() || node.parentElement.closest(excluded)) continue;
    const id = "text-" + fields.length;
    const original = node.textContent;
    const value = config.fields?.[id];
    fields.push({id, kind:"text", label: node.parentElement.tagName.toLowerCase() + " · " + original.trim().slice(0,65), value: value ?? original.trim()});
    if (typeof value === "string") node.textContent = original.replace(original.trim(), () => value);
  }
  for (const el of document.querySelectorAll("img[src], a[href], meta[name=description], title")) {
    if (el.closest(excluded)) continue;
    const attr = el.tagName === "IMG" ? "src" : el.tagName === "A" ? "href" : el.tagName === "META" ? "content" : null;
    if (attr === "href" && el.getAttribute(attr).startsWith("#")) continue;
    const original = attr ? el.getAttribute(attr) : el.textContent;
    const id = "attr-" + fields.filter(f => f.kind === "attribute").length;
    const value = config.fields?.[id] ?? original;
    fields.push({id, kind:"attribute", label: el.tagName.toLowerCase() + " " + (attr || "title") + " · " + original.slice(0,55), value});
    if (attr === "href" || attr === "src") {
      try {
        const protocol = new URL(value, location.href).protocol;
        if (["http:", "https:", "file:", "mailto:", "tel:"].includes(protocol)) el.setAttribute(attr, value);
      } catch (_) {}
    } else if (attr) el.setAttribute(attr, value); else el.textContent = value;
  }
  for (const [index, img] of [...document.querySelectorAll("img[alt]")].filter(el => !el.closest(excluded)).entries()) {
    const id = "alt-" + index;
    const value = config.fields?.[id] ?? img.alt;
    fields.push({id, kind:"attribute", label:"Image description · " + (img.getAttribute("src") || "").slice(0,45), value});
    img.alt = value;
  }
  window.editorFields = fields;
  window.siteProjects = config.projects;
  if (config.accent) document.documentElement.style.setProperty("--purple", config.accent);
})();

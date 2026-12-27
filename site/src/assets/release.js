// Which installers the latest release really has. Without them the site leads with the source
// install instead of a dead download link, and switches over by itself once they're published.
const API = "https://api.github.com/repos/Sidali-Djeghbal/wikae/releases/latest";
const BASE = "https://github.com/Sidali-Djeghbal/wikae/releases/latest/download/";
const FILES = {
  mac: ["Wikae-mac-apple-silicon.dmg", "Wikae-mac-intel.dmg"],
  windows: ["Wikae-windows-setup.exe"],
  linux: ["Wikae-linux-amd64.deb", "Wikae-linux-x86_64.rpm", "Wikae-linux-x86_64.AppImage"],
};

export function detectOs() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod|Android/i.test(ua)) return null;
  const p = (navigator.userAgentData?.platform || navigator.platform || ua).toLowerCase();
  return p.includes("win") ? "windows" : /linux|x11|cros/.test(p) ? "linux" : p.includes("mac") ? "mac" : null;
}

let request;
/** { version, mac: [urls], windows: [urls], linux: [urls] }, or null when GitHub can't be reached. */
export function latestRelease() {
  return (request ??= fetch(API).then((r) => (r.ok ? r.json() : null)).then((d) => {
    if (!d) return null;
    const names = new Set((d.assets ?? []).map((a) => a.name)), out = { version: d.tag_name };
    for (const [os, files] of Object.entries(FILES)) out[os] = files.filter((f) => names.has(f)).map((f) => BASE + f);
    return out;
  }).catch(() => null));
}

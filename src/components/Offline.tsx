import { useEffect, useState } from "react";
import { Button } from "./shared";
import { useLang, flash } from "../state";
export default function Offline() {
  const l = useLang(),
    [on, set] = useState(false),
    [busy, B] = useState(false);
  const supported = import.meta.env.PROD && location.protocol !== "file:" && "serviceWorker" in navigator,
    base = import.meta.env.BASE_URL;
  useEffect(() => {
    if (supported)
      void navigator.serviceWorker
        .getRegistration(base)
        .then((r) => set(r?.scope === new URL(base, location.origin).href));
  }, [supported, base]);
  if (!supported) return null;
  async function toggle() {
    B(true);
    try {
      if (on) {
        const r = await navigator.serviceWorker.getRegistration(base);
        if (r?.scope === new URL(base, location.origin).href)
          await r.unregister();
        for (const k of await caches.keys())
          if (k.startsWith("deutschlab-static-")) await caches.delete(k);
      } else {
        await navigator.serviceWorker.register(base + "sw.js", { scope: base });
        await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((_, reject) => setTimeout(reject, 30000)),
        ]);
      }
      set(!on);
    } catch {
      flash(l("Offline cache unavailable", "Offline-Speicher nicht verfügbar"));
    } finally {
      B(false);
    }
  }
  return (
    <Button variant="outline" disabled={busy} onClick={toggle}>
      {busy
        ? "…"
        : on
          ? l("Disable offline access", "Offlinezugriff ausschalten")
          : l("Enable offline access", "Offlinezugriff aktivieren")}
    </Button>
  );
}

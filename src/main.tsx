import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  Component,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  HashRouter,
  Routes,
  Route,
  Link,
  NavLink,
  useLocation,
} from "react-router-dom";
import {
  FlaskConical,
  House,
  BookOpen,
  Map,
  Image,
  Pencil,
  History,
  MessageCircle,
  ChartNoAxesColumn,
  Notebook,
  Settings,
  Moon,
  Sun,
  Search,
  Menu,
  Flame,
  X,
} from "lucide-react";
import { change, useUI, usePrefs, useLang } from "./state";
import { day, streak } from "./engines/metrics";
import { db, defaults, uid } from "./database";
import { useLiveQuery } from "dexie-react-hooks";
import { topics } from "./content";
import Dashboard from "./features/Dashboard";
import "@fontsource-variable/inter/index.css";
import "./style.css";
const Library = lazy(() => import("./features/Library")),
  Lesson = lazy(() => import("./features/Lesson")),
  Practice = lazy(() => import("./features/Practice")),
  Lab = lazy(() => import("./features/Lab")),
  Analytics = lazy(() => import("./features/Analytics"));
const Revision = lazy(() => import("./features/Revision")),
  Personal = lazy(() => import("./features/Personal")),
  Speaking = lazy(() => import("./features/Speaking"));
const nav = [
  ["", "Dashboard", "Übersicht", House],
  ["library", "Grammar Library", "Grammatik", BookOpen],
  ["roadmap", "Learning Roadmap", "Lernpfad", Map],
  ["visual", "Visual Grammar", "Grammatik sehen", Image],
  ["practice", "Übungen", "Übungen", Pencil],
  ["lab", "Grammar Lab", "Grammatiklabor", FlaskConical],
  ["revision", "Revision", "Wiederholung", History],
  ["speaking", "Speaking Practice", "Sprechen", MessageCircle],
  ["analytics", "Analytics", "Statistik", ChartNoAxesColumn],
  ["notebook", "My Notebook", "Notizbuch", Notebook],
  ["settings", "Settings", "Einstellungen", Settings],
] as const;
function useActivity(path: string) {
  useEffect(() => {
    window.scrollTo(0, 0);
    useUI.setState({ menu: false });
    if (
      !/^\/(lesson|practice|speaking|visual|lab|revision|notebook)/.test(path)
    )
      return;
    let last = Date.now(),
      tick = last,
      id = uid(),
      date = day(),
      seconds = 0;
    function active() {
      last = Date.now();
    }
    function flush() {
      const now = Date.now(),
        dt = (now - tick) / 1000;
      tick = now;
      if (document.hidden || now - last > 60000 || dt > 15) return;
      if (date !== day()) {
        date = day();
        id = uid();
        seconds = 0;
      }
      seconds += dt;
      if (seconds >= 1) void db.sessions.put({ id, date, seconds, path });
    }
    const timer = setInterval(flush, 5000),
      events = ["pointerdown", "keydown", "scroll", "focus"];
    events.forEach((e) => window.addEventListener(e, active));
    return () => {
      clearInterval(timer);
      events.forEach((e) => window.removeEventListener(e, active));
      flush();
    };
  }, [path]);
}
function Shell() {
  const { pathname, search } = useLocation(),
    p = usePrefs(),
    l = useLang(),
    { menu, message } = useUI();
  useActivity(pathname + search);
  const [q, set] = useState(""),
    input = useRef<HTMLInputElement>(null);
  const days = useLiveQuery(
    async () =>
      new Set(
        (
          await Promise.all([
            db.sessions.toArray(),
            db.attempts.toArray(),
            db.progress.toArray(),
          ])
        )
          .flat()
          .map((x) => x.date),
      ),
    [],
  );
  useEffect(() => {
    document.documentElement.classList.toggle("dark", p.dark);
    document.documentElement.lang = p.de ? "de" : "en";
  }, [p]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.current?.focus();
      }
      if (e.key === "Escape") {
        set("");
        useUI.setState({ menu: false });
      }
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  const groups: Record<number, string> = {
    0: l("Learn", "Lernen"),
    4: l("Practice", "Üben"),
    8: l("Track", "Fortschritt"),
    10: l("Account", "Konto"),
  };
  const results = topics.filter((t) =>
    [t.title, t.english, t.category, ...t.summary]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  return (
    <>
      <a
        href="#main"
        className="skip"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Zum Inhalt
      </a>
      {menu && (
        <button
          className="shade"
          aria-label="Schließen"
          onClick={() => useUI.setState({ menu: false })}
        />
      )}
      <aside className={menu ? "open" : ""}>
        <Link className="brand" to="/">
          <FlaskConical />
          DeutschLab
        </Link>
        <nav>
          {nav.map(([url, en, de, I], i) => (
            <div key={url}>
              {groups[i] && <small>{groups[i]}</small>}
              <NavLink
                to={"/" + url}
                onClick={() => useUI.setState({ menu: false })}
              >
                <I />
                {l(en, de)}
              </NavLink>
            </div>
          ))}
        </nav>
      </aside>
      <header>
        <button
          className="mobile icon"
          aria-label="Menü"
          onClick={() => useUI.setState({ menu: true })}
        >
          <Menu />
        </button>
        <div
          className="search"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) set("");
          }}
        >
          <Search />
          <input
            ref={input}
            aria-label="Suche"
            placeholder={l("Search grammar…", "Grammatik suchen…")}
            value={q}
            onChange={(e) => set(e.target.value)}
          />
          {q ? (
            <button aria-label="Löschen" onClick={() => set("")}>
              <X />
            </button>
          ) : (
            <kbd>Ctrl K</kbd>
          )}
          {q && (
            <section>
              {results.map((t) => (
                <Link
                  className="row"
                  key={t.id}
                  onClick={() => set("")}
                  to={"/lesson/" + t.id}
                >
                  {t.title} · {p.de ? t.level : t.english}
                </Link>
              ))}
              {!results.length && l("No topics found", "Keine Treffer")}
            </section>
          )}
        </div>
        <div className="flex-1" />
        <Link to="/analytics" className="streak">
          <Flame />
          {streak(days ?? new Set())}{" "}
          <span>{l("day streak", "Tage in Folge")}</span>
        </Link>
        <button
          className="icon"
          aria-label={l("Toggle theme", "Farbschema")}
          onClick={() => change({ dark: !p.dark })}
        >
          {p.dark ? <Sun /> : <Moon />}
        </button>
        <Link className="avatar" to="/settings">
          {p.name[0]?.toUpperCase() || "D"}
        </Link>
      </header>
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<p role="status">…</p>}>
          <Routes key={pathname + search}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/library" element={<Library />} />
            <Route path="/roadmap" element={<Library roadmap />} />
            <Route path="/lesson/:id" element={<Lesson />} />
            <Route path="/practice" element={<Practice />} />
            <Route path="/lab" element={<Lab />} />
            <Route path="/visual" element={<Lab visual />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/revision" element={<Revision />} />
            <Route path="/settings" element={<Personal settings />} />
            <Route path="/notebook" element={<Personal />} />
            <Route path="/speaking" element={<Speaking />} />
            <Route path="*" element={<Link to="/">DeutschLab</Link>} />
          </Routes>
        </Suspense>
      </main>
      <nav className="bottom">
        {[0, 1, 4, 6].map((i) => {
          const [url, en, de, I] = nav[i];
          return (
            <NavLink key={url} to={"/" + url}>
              <I />
              {i === 1 ? l("Library", "Bibliothek") : l(en, de)}
            </NavLink>
          );
        })}
        <button onClick={() => useUI.setState({ menu: true })}>
          <Menu />
          {l("More", "Mehr")}
        </button>
      </nav>
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </>
  );
}
class Boundary extends Component<{ children: ReactNode }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <section>
        DeutschLab · Bitte neu laden. Check browser storage.{" "}
        <button onClick={() => location.reload()}>Reload</button>
      </section>
    ) : (
      this.props.children
    );
  }
}
const root = createRoot(document.getElementById("root")!);
async function init() {
  const prefs = (await db.preferences.get("user")) ?? defaults;
  useUI.setState({ prefs });
  await db.versions.bulkPut(topics.map(({ id, version }) => ({ id, version })));
  root.render(
    <Boundary>
      <HashRouter>
        <Shell />
      </HashRouter>
    </Boundary>,
  );
}
init().catch(() =>
  root.render(
    <section>
      IndexedDB unavailable. Bitte lokalen Speicher aktivieren.
    </section>,
  ),
);

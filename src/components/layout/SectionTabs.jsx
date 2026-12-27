import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";

/**
 * Onglets de navigation construits à partir des titres h2 de la page.
 * Affichés seulement si la page est longue et compte au moins trois sections.
 */
export function SectionTabs() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [tabs, setTabs] = useState([]);
  const [top, setTop] = useState(0);

  useEffect(() => {
    // L'accueil a déjà sa barre de menu : pas d'onglets de sections.
    if (pathname === "/") {
      setTabs([]);
      return;
    }
    let frame = 0;
    const scan = () => {
      frame = 0;
      const root = document.getElementById("contenu") || document.body;
      const titles = [...root.querySelectorAll("h2")].filter(
        (node) => node.offsetWidth > 1 && !node.closest("[role=dialog], [data-no-tab]"),
      );
      const long = document.documentElement.scrollHeight > window.innerHeight * 1.8;
      const next =
        long && titles.length >= 3
          ? titles.map((node, index) => ({ node, index, label: node.textContent.trim() }))
          : [];
      setTop(document.querySelector("header.sticky")?.offsetHeight || 0);
      setTabs((current) =>
        current.length === next.length &&
        current.every((tab, i) => tab.node === next[i].node && tab.label === next[i].label)
          ? current
          : next,
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(scan);
    };
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [pathname]);

  if (pathname === "/" || !tabs.length) return null;

  function goTo(node, event) {
    const bar = event.currentTarget.closest("nav");
    node.style.scrollMarginTop = `${top + bar.offsetHeight + 12}px`;
    node.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <nav
      aria-label="Sections de la page"
      className="sticky z-30 border-b border-[var(--filet)] bg-[var(--cendre)]"
      style={{ top }}
    >
      <ul className="mx-auto flex w-full max-w-[1100px] gap-[var(--s2)] overflow-x-auto px-[var(--s4)] py-[var(--s2)]">
        {tabs.map((tab) => (
          <li key={tab.index} className="shrink-0">
            <button
              type="button"
              className="whitespace-nowrap border border-[var(--filet)] px-[var(--s3)] py-[var(--s2)] text-[0.875rem] font-bold"
              onClick={(event) => goTo(tab.node, event)}
            >
              {tab.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default SectionTabs;
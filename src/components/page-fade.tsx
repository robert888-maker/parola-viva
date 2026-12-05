import { useEffect, useRef } from "react";

export function PageFade({ pathname, children }: { pathname: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = ref.current;
    if (!el) return;
    el.classList.remove("pv-page");
    void el.offsetWidth;
    el.classList.add("pv-page");
  }, [pathname]);

  return (
    <div ref={ref} className="pv-page">
      {children}
    </div>
  );
}

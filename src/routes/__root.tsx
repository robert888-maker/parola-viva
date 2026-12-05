import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { FaithIntro } from "@/components/faith-intro";
import { Shell } from "@/components/shell";
import appCss from "../styles.css?url";

const APP_NAME = "Parola Viva — sussidio e ripasso CEI 2008";
const APP_DESC = "Sussidio e ripasso della Scrittura CEI 2008. Non è una gara: è un ascolto.";

const BOOT_JS = `try{var p=location.pathname;if(sessionStorage.getItem("pv.faith-tree.session")==="1"||p==="/login"||p==="/admin")document.documentElement.classList.add("pv-booted");}catch(e){}`;

const SPLASH_CSS = `#pv-splash{position:fixed;inset:0;z-index:200;background:#e8e2d4;display:flex;align-items:center;justify-content:center}html.pv-booted #pv-splash:not(.is-out),#pv-splash[hidden]{display:none!important}html:not(.pv-booted) body>.min-h-dvh{visibility:hidden}.faith-tree-slot{position:absolute;top:6.25rem;bottom:13.25rem;left:0;right:0;width:min(22rem,86vw);height:auto;margin-inline:auto;opacity:0;overflow:hidden}.faith-intro-copy{position:absolute;opacity:0;pointer-events:none}`;

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: APP_NAME },
      { name: "description", content: APP_DESC },
      { name: "theme-color", content: "#e8e2d4" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Parola Viva" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg?v=3" },
      { rel: "icon", type: "image/png", sizes: "192x192", href: "/pv-mark-192.png?v=3" },
      { rel: "apple-touch-icon", href: "/pv-mark-180.png?v=3", sizes: "180x180" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;0,6..72,650;1,6..72,400;1,6..72,500&family=Source+Sans+3:ital,wght@0,400;0,500;0,600;0,700;1,400&display=optional",
      },
    ],
  }),
  notFoundComponent: NotFound,
  component: () => (
    <html lang="it" className="antialiased">
      <head>
        <HeadContent />
        <style dangerouslySetInnerHTML={{ __html: SPLASH_CSS }} />
        <script dangerouslySetInnerHTML={{ __html: BOOT_JS }} />
      </head>
      <body className="bg-paper text-ink">
        <PreviewHostBridge />
        <AuthProvider>
          <div id="pv-splash" className="faith-intro" role="dialog" aria-label="Albero della Fede" aria-modal="true">
            <FaithIntro />
          </div>
          <Shell>
            <Outlet />
          </Shell>
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  ),
});

function NotFound() {
  return (
    <div className="flex flex-col gap-3 py-10">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Pagina non trovata</p>
      <h1 className="font-display text-3xl">Questo sentiero non c'è</h1>
      <p className="text-sm text-muted">Forse cercavi la home, un libro o il quiz. Torna indietro in pace.</p>
      <a href="/" className="text-sm font-medium text-accent">
        Torna a Parola Viva
      </a>
    </div>
  );
}

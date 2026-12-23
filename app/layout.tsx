import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource/ma-shan-zheng/chinese-simplified.css";
import type { Metadata, Viewport } from "next";
import { ModalProvider } from "./modal-dialog";
import { StudyShell } from "./study-shell";
import "./style.css";
import "./motion.css";

export const metadata: Metadata = {
  title: "36Chinese · Học tiếng Trung",
  description: "Học chữ Hán, thanh điệu và từ vựng tiếng Trung cho người Việt.",
  appleWebApp: {
    capable: true,
    title: "36Chinese",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#bd4031",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{document.documentElement.dataset.theme=localStorage.getItem("36.theme")||"light"}catch{}',
          }}
        />
      </head>
      <body>
        <ModalProvider>
          <StudyShell>{children}</StudyShell>
        </ModalProvider>
      </body>
    </html>
  );
}

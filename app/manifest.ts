import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "36Chinese · Học tiếng Trung",
    short_name: "36Chinese",
    description:
      "Học chữ Hán, thanh điệu và từ vựng tiếng Trung cho người Việt.",
    start_url: "/",
    display: "standalone",
    background_color: "#fafaf7",
    theme_color: "#bd4031",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}

import type { MetadataRoute } from "next";
import { getMaterialThemeTokens } from "@/lib/material-theme";

export default function manifest(): MetadataRoute.Manifest {
  const theme = getMaterialThemeTokens(false);

  return {
    name: "Namesia — Le sens derrière chaque prénom",
    short_name: "Namesia",
    description: "Explorez les origines, les histoires et les traditions des prénoms avec Namesia.",
    start_url: "/",
    display: "standalone",
    background_color: theme["--md-sys-color-background"],
    theme_color: theme["--md-sys-color-primary"],
    icons: [
      {
        src: "/icons/icon-any",
        sizes: "512x512",
        type: "image/png",
        purpose: "any"
      },
      {
        src: "/icons/icon-maskable",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable"
      }
    ]
  };
}

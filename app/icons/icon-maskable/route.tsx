import { ImageResponse } from "next/og";
import { getMaterialThemeTokens } from "@/lib/material-theme";

export const runtime = "nodejs";

export function GET() {
  const theme = getMaterialThemeTokens(false);

  return new ImageResponse(
    <div style={{
      width: "100%",
      height: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme["--md-sys-color-primary-container"]
    }}>
      <svg width="512" height="512" viewBox="0 0 512 512" fill="none">
        <path
          d="M180 332V220C180 195 209 184 226 203L286 310C303 329 332 318 332 293V180"
          stroke={theme["--md-sys-color-on-primary-container"]}
          strokeWidth="30"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>,
    { width: 512, height: 512 }
  );
}

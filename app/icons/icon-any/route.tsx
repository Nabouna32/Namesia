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
      justifyContent: "center"
    }}>
      <svg width="512" height="512" viewBox="0 0 512 512" fill="none">
        <rect
          x="32"
          y="32"
          width="448"
          height="448"
          rx="140"
          fill={theme["--md-sys-color-primary-container"]}
        />
        <path
          d="M156 356V208C156 175 194 161 216 186L296 328C318 353 356 339 356 306V156"
          stroke={theme["--md-sys-color-on-primary-container"]}
          strokeWidth="38"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>,
    { width: 512, height: 512 }
  );
}

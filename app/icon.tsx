import { ImageResponse } from "next/og";
import { getMaterialThemeTokens } from "@/lib/material-theme";
import { namesiaMarkPaths } from "@/components/brand/namesia-mark-paths";

export const runtime = "nodejs";
export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  const theme = getMaterialThemeTokens(false);

  return new ImageResponse(
    <div style={{
      width: "100%",
      height: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center"
    }}>
      <svg width="64" height="64" viewBox="0 0 48 48" fill="none">
        <rect x="4" y="4" width="40" height="40" rx="14" fill={theme["--md-sys-color-primary-container"]} />
        <path
          d={namesiaMarkPaths.icon}
          stroke={theme["--md-sys-color-on-primary-container"]}
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>,
    { ...size }
  );
}

import { ImageResponse } from "next/og";
import { getMaterialThemeTokens } from "@/lib/material-theme";
import { namesiaMarkPaths } from "@/components/brand/namesia-mark-paths";

export const runtime = "nodejs";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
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
      <svg width="180" height="180" viewBox="0 0 48 48" fill="none">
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

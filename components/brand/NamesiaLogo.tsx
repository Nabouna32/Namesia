import { namesiaMarkPaths } from "@/components/brand/namesia-mark-paths";

type LogoVariant = "full" | "icon";

interface NamesiaLogoProps {
  variant?: LogoVariant;
  height?: number;
  className?: string;
}

export function NamesiaLogo({
  variant = "full",
  height = 48,
  className
}: NamesiaLogoProps) {
  const isIconOnly = variant === "icon";
  const viewBox = isIconOnly ? "0 0 48 48" : "0 0 232 48";
  const width = Math.round(height * (isIconOnly ? 1 : 232 / 48));

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox}
      width={width}
      height={height}
      fill="none"
      role="img"
      aria-label="Namesia"
      className={className}
    >
      <style>{`
        .namesia-mark-bg { fill: var(--md-sys-color-primary-container); }
        .namesia-mark-glyph { stroke: var(--md-sys-color-on-primary-container); }
        .namesia-wordmark { fill: var(--md-sys-color-on-surface); }
      `}</style>
      {isIconOnly ? (
        <>
          <rect className="namesia-mark-bg" x="4" y="4" width="40" height="40" rx="14" />
          <path
            className="namesia-mark-glyph"
            d={namesiaMarkPaths.icon}
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <>
          <rect className="namesia-mark-bg" x="2" y="4" width="40" height="40" rx="14" />
          <path
            className="namesia-mark-glyph"
            d={namesiaMarkPaths.full}
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            className="namesia-wordmark"
            x="52"
            y="31.5"
            fontFamily="inherit"
            fontSize="24"
            fontWeight="500"
            letterSpacing="-0.3"
          >
            Namesia
          </text>
        </>
      )}
    </svg>
  );
}

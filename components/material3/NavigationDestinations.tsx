"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties } from "react";
import { useRef } from "react";
import { Icon } from "@/components/material3/Icon";
import { motionSpecs } from "@/lib/material3-motion.mjs";
import { useMotionSpring } from "./useMotionSpring";
import { useRipple } from "./useRipple";

const destinations = [
  { href: "/", label: "Accueil", icon: "home", activeIcon: "home-filled" },
  { href: "/prenoms", label: "Explorer", icon: "search", activePaths: ["/tendances"] },
  { href: "/comparer", label: "Comparer", icon: "compare-arrows" },
  { href: "/favoris", label: "Favoris", icon: "favorite", activeIcon: "favorite-filled" }
] as const;

type Destination = (typeof destinations)[number];

function isActive(pathname: string, destination: Destination) {
  if (destination.href === "/") return pathname === "/";
  const activePaths = "activePaths" in destination
    ? [destination.href, ...destination.activePaths]
    : [destination.href];
  return activePaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

function NavigationDestination({ destination, active }: { destination: Destination; active: boolean }) {
  const icon = active && "activeIcon" in destination ? destination.activeIcon : destination.icon;
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const { rippleLayer, rippleHandlers } = useRipple(["Enter"], "span", 0, 0, true, undefined, indicatorRef);
  const indicatorProgress = useMotionSpring(active ? 1 : 0, motionSpecs.fastSpatial);
  const effectsProgress = useMotionSpring(active ? 1 : 0, motionSpecs.defaultEffects);
  const motionStyle = {
    "--navigation-indicator-progress": String(indicatorProgress),
    "--navigation-indicator-alpha": String(effectsProgress),
    "--navigation-color-progress": `${effectsProgress * 100}%`
  } as CSSProperties;

  return (
    <li>
      <Link
        className={`navigation-item${active ? " is-active" : ""}`}
        href={destination.href}
        aria-current={active ? "page" : undefined}
        style={motionStyle}
        {...rippleHandlers}
      >
        <span ref={indicatorRef} className="navigation-item-indicator">
          {rippleLayer}
          <Icon name={icon} size={24} />
        </span>
        <span className="navigation-item-label">{destination.label}</span>
      </Link>
    </li>
  );
}

export function NavigationDestinations() {
  const pathname = usePathname();

  return (
    <ul className="navigation-items">
      {destinations.map((destination) => (
        <NavigationDestination
          key={destination.href}
          destination={destination}
          active={isActive(pathname, destination)}
        />
      ))}
    </ul>
  );
}

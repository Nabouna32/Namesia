"use client";

import Link from "next/link";
import { createElement, type AnchorHTMLAttributes, type HTMLAttributes, type ReactNode } from "react";
import { useRipple } from "./useRipple";
import styles from "./Card.module.css";

export type CardVariant = "elevated" | "filled" | "outlined";

type CardBaseProps = {
  children: ReactNode;
  variant: CardVariant;
  className?: string;
};

type InteractiveCardProps = CardBaseProps & {
  href: string;
  interactive: true;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof CardBaseProps | "href">;

type StaticCardProps = CardBaseProps & {
  as: "div" | "section" | "header";
  interactive: false;
} & Omit<HTMLAttributes<HTMLElement>, keyof CardBaseProps>;

type CardProps = InteractiveCardProps | StaticCardProps;

function getClassName(variant: CardVariant, interactive: boolean, className?: string) {
  return [
    styles.card,
    styles[variant],
    interactive ? styles.interactive : "",
    className
  ].filter(Boolean).join(" ");
}

export function Card(props: CardProps) {
  const { rippleLayer, rippleHandlers } = useRipple(["Enter"], "div");
  const classes = getClassName(props.variant, props.interactive, props.className);

  if ("href" in props) {
    const { href, children, variant: _variant, interactive: _interactive, className: _className, ...linkProps } = props;
    return (
      <Link href={href} className={classes} {...linkProps} {...rippleHandlers}>
        {rippleLayer}
        {children}
      </Link>
    );
  }

  const { as: Component, children, variant: _variant, interactive: _interactive, className: _className, ...elementProps } = props;
  return createElement(Component, { ...elementProps, className: classes }, children);
}

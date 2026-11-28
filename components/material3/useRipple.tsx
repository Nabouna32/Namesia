"use client";

import {
  useCallback,
  useRef,
  useState,
  type AnimationEvent,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode
} from "react";
import styles from "./Ripple.module.css";

type InteractionId = number | string;
type RipplePhase = "expanding" | "expanded" | "releasing";

type RippleState = {
  id: number;
  interactionId: InteractionId;
  x: number;
  y: number;
  startRadius: number;
  endRadius: number;
  phase: RipplePhase;
  released: boolean;
};

type RippleStyle = CSSProperties & {
  "--ripple-x": string;
  "--ripple-y": string;
  "--ripple-start-radius": string;
  "--ripple-end-radius": string;
};

type RippleHandlers = {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onPointerUp: (event: PointerEvent<HTMLElement>) => void;
  onPointerLeave: (event: PointerEvent<HTMLElement>) => void;
  onPointerCancel: (event: PointerEvent<HTMLElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  onKeyUp: (event: KeyboardEvent<HTMLElement>) => void;
};

const defaultKeyboardKeys = ["Enter", " "] as const;

export function useRipple(keyboardKeys: readonly string[] = defaultKeyboardKeys, layerElement: "span" | "div" = "span") {
  const [ripples, setRipples] = useState<RippleState[]>([]);
  const nextId = useRef(0);

  const startRipple = useCallback((
    target: HTMLElement,
    x: number,
    y: number,
    interactionId: InteractionId
  ) => {
    const bounds = target.getBoundingClientRect();
    const startRadius = Math.max(bounds.width, bounds.height) * 0.3;
    const endRadius = Math.hypot(bounds.width, bounds.height) / 2 + 10;

    setRipples((current) => [
      ...current.filter((ripple) => ripple.interactionId !== interactionId),
      {
        id: ++nextId.current,
        interactionId,
        x,
        y,
        startRadius,
        endRadius,
        phase: "expanding",
        released: false
      }
    ]);
  }, []);

  const releaseRipple = useCallback((interactionId: InteractionId) => {
    setRipples((current) => current.map((ripple) => (
      ripple.interactionId === interactionId
        ? { ...ripple, released: true, phase: ripple.phase === "expanded" ? "releasing" : ripple.phase }
        : ripple
    )));
  }, []);

  const onPointerDown = useCallback((event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || !event.isPrimary) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    startRipple(
      event.currentTarget,
      event.clientX - bounds.left,
      event.clientY - bounds.top,
      event.pointerId
    );
  }, [startRipple]);

  const onPointerUp = useCallback((event: PointerEvent<HTMLElement>) => {
    releaseRipple(event.pointerId);
  }, [releaseRipple]);

  const onPointerLeave = useCallback((event: PointerEvent<HTMLElement>) => {
    releaseRipple(event.pointerId);
  }, [releaseRipple]);

  const onPointerCancel = useCallback((event: PointerEvent<HTMLElement>) => {
    releaseRipple(event.pointerId);
  }, [releaseRipple]);

  const onKeyDown = useCallback((event: KeyboardEvent<HTMLElement>) => {
    if (!keyboardKeys.includes(event.key) || event.repeat) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    startRipple(
      event.currentTarget,
      bounds.width / 2,
      bounds.height / 2,
      `key:${event.key}`
    );
  }, [keyboardKeys, startRipple]);

  const onKeyUp = useCallback((event: KeyboardEvent<HTMLElement>) => {
    releaseRipple(`key:${event.key}`);
  }, [releaseRipple]);

  const finishRipple = useCallback((id: number, phase: RipplePhase, event: AnimationEvent<HTMLSpanElement>) => {
    if (phase === "expanding" && event.target !== event.currentTarget) return;
    if (phase === "releasing" && event.target === event.currentTarget) return;
    setRipples((current) => current.flatMap((ripple) => {
      if (ripple.id !== id) return [ripple];
      if (phase === "expanding") {
        return [{
          ...ripple,
          phase: ripple.released ? "releasing" : "expanded"
        }];
      }
      if (phase === "releasing") return [];
      return [ripple];
    }));
  }, []);

  const rippleContents = ripples.map((ripple) => {
    const style: RippleStyle = {
      "--ripple-x": `${ripple.x}px`,
      "--ripple-y": `${ripple.y}px`,
      "--ripple-start-radius": `${ripple.startRadius}px`,
      "--ripple-end-radius": `${ripple.endRadius}px`
    };
    return (
      <span
        key={ripple.id}
        className={styles.wave}
        data-phase={ripple.phase}
        style={style}
        onAnimationEnd={(event) => finishRipple(ripple.id, ripple.phase, event)}
      >
        <span
          className={styles.circle}
          onAnimationEnd={(event) => finishRipple(ripple.id, ripple.phase, event)}
        />
      </span>
    );
  });

  const rippleLayer: ReactNode = ripples.length > 0
    ? layerElement === "div"
      ? <div className={`${styles.layer} m3-ripple-layer`} aria-hidden="true">{rippleContents}</div>
      : <span className={`${styles.layer} m3-ripple-layer`} aria-hidden="true">{rippleContents}</span>
    : null;

  const rippleHandlers: RippleHandlers = {
    onPointerDown,
    onPointerUp,
    onPointerLeave,
    onPointerCancel,
    onKeyDown,
    onKeyUp
  };

  return { rippleLayer, rippleHandlers };
}

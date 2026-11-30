"use client";

import {
  useCallback,
  useRef,
  useState,
  type AnimationEvent,
  type CSSProperties,
  type FocusEvent,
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
  onBlur: (event: FocusEvent<HTMLElement>) => void;
};

type RippleTargetRef = { readonly current: HTMLElement | null };

const defaultKeyboardKeys = ["Enter", " "] as const;

export function useRipple(keyboardKeys: readonly string[] = defaultKeyboardKeys, layerElement: "span" | "div" = "span", insetX = 0, insetY = 0, bounded = true, radius?: number, rippleTargetRef?: RippleTargetRef) {
  const [ripples, setRipples] = useState<RippleState[]>([]);
  const [pressed, setPressed] = useState(false);
  const activeInteractions = useRef(new Set<InteractionId>());
  const nextId = useRef(0);

  const updatePressed = useCallback((interactionId: InteractionId, active: boolean) => {
    if (active) activeInteractions.current.add(interactionId);
    else activeInteractions.current.delete(interactionId);
    setPressed(activeInteractions.current.size > 0);
  }, []);

  const startRipple = useCallback((
    target: HTMLElement,
    x: number,
    y: number,
    interactionId: InteractionId
  ) => {
    const bounds = target.getBoundingClientRect();
    const width = bounds.width - insetX * 2;
    const height = bounds.height - insetY * 2;
    const startRadius = Math.max(width, height) * 0.3;
    const endRadius = radius === undefined
      ? Math.hypot(width, height) / 2 + (bounded ? 10 : 0)
      : radius;
    const originX = bounded ? x : bounds.width / 2;
    const originY = bounded ? y : bounds.height / 2;

    const id = ++nextId.current;
    setRipples((current) => [
      ...current.filter((ripple) => ripple.interactionId !== interactionId),
      {
        id,
        interactionId,
        x: originX,
        y: originY,
        startRadius,
        endRadius,
        phase: "expanding",
        released: false
      }
    ]);
  }, [insetX, insetY, bounded, radius]);

  const releaseRipple = useCallback((interactionId: InteractionId) => {
    setRipples((current) => current.map((ripple) => (
      ripple.interactionId === interactionId
        ? { ...ripple, released: true, phase: ripple.phase === "expanded" ? "releasing" : ripple.phase }
        : ripple
    )));
  }, []);

  const onPointerDown = useCallback((event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || !event.isPrimary) return;
    const target = rippleTargetRef === undefined ? event.currentTarget : rippleTargetRef.current;
    if (target === null) throw new Error("La cible du ripple Material 3 doit être montée.");
    const bounds = target.getBoundingClientRect();
    const x = rippleTargetRef === undefined
      ? Math.max(0, Math.min(bounds.width - insetX * 2, event.clientX - bounds.left - insetX))
      : event.clientX - bounds.left - insetX;
    const y = rippleTargetRef === undefined
      ? Math.max(0, Math.min(bounds.height - insetY * 2, event.clientY - bounds.top - insetY))
      : event.clientY - bounds.top - insetY;
    updatePressed(event.pointerId, true);
    startRipple(target, x, y, event.pointerId);
  }, [startRipple, rippleTargetRef, insetX, insetY, updatePressed]);

  const onPointerUp = useCallback((event: PointerEvent<HTMLElement>) => {
    updatePressed(event.pointerId, false);
    releaseRipple(event.pointerId);
  }, [releaseRipple, updatePressed]);

  const onPointerLeave = useCallback((event: PointerEvent<HTMLElement>) => {
    updatePressed(event.pointerId, false);
    releaseRipple(event.pointerId);
  }, [releaseRipple, updatePressed]);

  const onPointerCancel = useCallback((event: PointerEvent<HTMLElement>) => {
    updatePressed(event.pointerId, false);
    releaseRipple(event.pointerId);
  }, [releaseRipple, updatePressed]);

  const onKeyDown = useCallback((event: KeyboardEvent<HTMLElement>) => {
    if ((!keyboardKeys.includes(event.key) && !keyboardKeys.includes(event.code)) || event.repeat) return;
    const target = rippleTargetRef === undefined ? event.currentTarget : rippleTargetRef.current;
    if (target === null) throw new Error("La cible du ripple Material 3 doit être montée.");
    const bounds = target.getBoundingClientRect();
    const interactionId = `key:${event.code}`;
    updatePressed(interactionId, true);
    startRipple(
      target,
      (bounds.width - insetX * 2) / 2,
      (bounds.height - insetY * 2) / 2,
      interactionId
    );
  }, [keyboardKeys, startRipple, rippleTargetRef, insetX, insetY, updatePressed]);

  const onKeyUp = useCallback((event: KeyboardEvent<HTMLElement>) => {
    if (!keyboardKeys.includes(event.key) && !keyboardKeys.includes(event.code)) return;
    const interactionId = `key:${event.code}`;
    updatePressed(interactionId, false);
    releaseRipple(interactionId);
  }, [keyboardKeys, releaseRipple, updatePressed]);

  const onBlur = useCallback(() => {
    activeInteractions.current.clear();
    setPressed(false);
    setRipples((current) => current.map((ripple) => (
      ripple.released
        ? ripple
        : { ...ripple, released: true, phase: ripple.phase === "expanded" ? "releasing" : ripple.phase }
    )));
  }, []);

  const finishExpansion = useCallback((id: number, phase: RipplePhase, event: AnimationEvent<HTMLSpanElement>) => {
    if (phase !== "expanding" || event.target !== event.currentTarget) return;
    setRipples((current) => current.map((ripple) => (
      ripple.id === id
        ? { ...ripple, phase: ripple.released ? "releasing" : "expanded" }
        : ripple
    )));
  }, []);

  const finishRelease = useCallback((id: number, phase: RipplePhase, event: AnimationEvent<HTMLSpanElement>) => {
    if (phase !== "releasing" || event.target !== event.currentTarget) return;
    setRipples((current) => current.filter((ripple) => ripple.id !== id));
  }, []);

  const rippleContents = ripples.map((ripple) => {
    const style: RippleStyle = {
      "--ripple-x": bounded ? `${ripple.x}px` : "50%",
      "--ripple-y": bounded ? `${ripple.y}px` : "50%",
      "--ripple-start-radius": `${ripple.startRadius}px`,
      "--ripple-end-radius": `${ripple.endRadius}px`
    };
    return (
      <span
        key={ripple.id}
        className={styles.wave}
        data-phase={ripple.phase}
        data-released={ripple.released ? "true" : "false"}
        style={style}
      >
        <span
          className={styles.circle}
          onAnimationEnd={(event) => finishExpansion(ripple.id, ripple.phase, event)}
        >
          <span
            className={styles.fill}
            onAnimationEnd={(event) => finishRelease(ripple.id, ripple.phase, event)}
          />
        </span>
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
    onKeyUp,
    onBlur
  };

  return { rippleLayer, rippleHandlers, pressed };
}

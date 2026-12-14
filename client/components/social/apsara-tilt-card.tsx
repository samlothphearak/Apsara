"use client";

import {
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  type TouchEvent,
} from "react";
import {
  ApsaraCardBackdrop,
  type ApsaraBackdropVariant,
} from "./apsara-card-backdrop";

type ApsaraTiltCardProps = {
  children: ReactNode;
  variant?: ApsaraBackdropVariant;
  intensity?: "subtle" | "rich";
  maxTiltDeg?: number;
  swipeOffsetX?: number;
  className?: string;
  onTouchStart?: (event: TouchEvent<HTMLDivElement>) => void;
  onTouchMove?: (event: TouchEvent<HTMLDivElement>) => void;
  onTouchEnd?: () => void;
};

type TiltState = {
  rx: number;
  ry: number;
  glowX: number;
  glowY: number;
  active: boolean;
};

const DEFAULT_TILT: TiltState = {
  rx: 0,
  ry: 0,
  glowX: 50,
  glowY: 20,
  active: false,
};

export function ApsaraTiltCard({
  children,
  variant = "gold",
  intensity = "rich",
  maxTiltDeg = 4.5,
  swipeOffsetX = 0,
  className = "",
  onTouchStart,
  onTouchMove,
  onTouchEnd,
}: ApsaraTiltCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState<TiltState>(DEFAULT_TILT);

  function updateFromClientPoint(clientX: number, clientY: number) {
    const el = cardRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const nx = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const ny = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));

    // Centered offsets in [-0.5, 0.5]
    const dx = nx - 0.5;
    const dy = ny - 0.5;

    setTilt({
      rx: Number((-dy * 2 * maxTiltDeg).toFixed(2)),
      ry: Number((dx * 2 * maxTiltDeg).toFixed(2)),
      glowX: Number((nx * 100).toFixed(1)),
      glowY: Number((ny * 100).toFixed(1)),
      active: true,
    });
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    updateFromClientPoint(event.clientX, event.clientY);
  }

  function handlePointerLeave() {
    setTilt(DEFAULT_TILT);
  }

  function handleTouchMoveInternal(event: TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    if (touch) {
      updateFromClientPoint(touch.clientX, touch.clientY);
    }
    onTouchMove?.(event);
  }

  function handleTouchEndInternal() {
    setTilt(DEFAULT_TILT);
    onTouchEnd?.();
  }

  const swipeRotate = swipeOffsetX * 0.04;
  const style: CSSProperties = {
    "--glow-x": `${tilt.glowX}%`,
    "--glow-y": `${tilt.glowY}%`,
    transform: `perspective(1000px) translate3d(${swipeOffsetX}px, 0px, 0px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry + swipeRotate}deg)`,
    transformStyle: "preserve-3d",
    transition: tilt.active
      ? "transform 90ms ease-out"
      : "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
  } as CSSProperties;

  return (
    <div
      ref={cardRef}
      style={style}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onTouchStart={onTouchStart}
      onTouchMove={handleTouchMoveInternal}
      onTouchEnd={handleTouchEndInternal}
      className={`relative overflow-hidden will-change-transform ${className}`}
    >
      <ApsaraCardBackdrop
        variant={variant}
        intensity={intensity}
        active={tilt.active}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

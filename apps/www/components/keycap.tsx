"use client";

import { WebLink } from "@/components/web-link";
import type { ComponentPropsWithRef, ReactNode, Ref } from "react";
import { keycapMotion } from "./keycap-motion";
import type { KeycapVariant } from "./keycap-variants";

type KeycapFace = {
  className?: string;
  contentClassName?: string;
  overlay?: ReactNode;
};

type KeycapAppearance = {
  variant?: KeycapVariant;
  size?: "standard" | "large";
  capRef?: Ref<HTMLSpanElement>;
  face?: KeycapFace;
  accessory?: ReactNode;
};

type KeycapProps<Tag extends "a" | "button"> = Omit<
  ComponentPropsWithRef<Tag>,
  keyof typeof keycapMotion
> & KeycapAppearance;

const frame = "keycap relative isolate inline-flex min-h-11.5 cursor-pointer touch-manipulation select-none text-sm leading-tight data-[keycap-size=large]:min-h-20 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ink";

/** Shared enamel reflection. The caller sets when the light crosses the face. */
export function KeycapSheen({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`pointer-events-none absolute inset-y-0 left-1/4 w-3/4 -skew-x-20 bg-linear-to-r from-transparent via-white/60 to-transparent opacity-0 mix-blend-screen ${className}`} />;
}

function KeycapSurface({ children, face, capRef }: {
  children: ReactNode;
  face?: KeycapFace;
  capRef?: Ref<HTMLSpanElement>;
}) {
  const padding = face?.className ?? "px-2.5 sm:px-3.5";
  const content = face?.contentClassName ?? "flex items-center justify-center gap-1.5";
  return (
    <span ref={capRef} className="keycap-cap relative flex w-full">
      <span className={`keycap-face relative isolate flex w-full items-center justify-center overflow-hidden py-0.25 ${padding}`}>
        {face?.overlay}
        <span className={`keycap-legend relative z-10 ${content}`}>{children}</span>
      </span>
    </span>
  );
}

export function KeycapLink({
  className = "", children, variant = "ivory", size = "standard", capRef, face, accessory, ...anchor
}: KeycapProps<"a">) {
  return (
    <WebLink {...anchor} {...keycapMotion} copyButtonProps={keycapMotion} data-keycap={variant} data-keycap-size={size} className={`${frame} ${className}`}>
      <KeycapSurface face={face} capRef={capRef}>{children}</KeycapSurface>
      {accessory}
    </WebLink>
  );
}

export function KeycapButton({
  className = "", children, variant = "ivory", size = "standard", capRef, face, accessory, type = "button", ...button
}: KeycapProps<"button">) {
  return (
    <button {...button} {...keycapMotion} type={type} data-keycap={variant} data-keycap-size={size}
      className={`${frame} disabled:cursor-not-allowed disabled:opacity-65 ${className}`}>
      <KeycapSurface face={face} capRef={capRef}>{children}</KeycapSurface>
      {accessory}
    </button>
  );
}

/** A latching key. The real radio keeps native arrow navigation, form state and
 * pre-hydration activation while the label shares the other keys' moving parts. */
export function KeycapRadio({
  children, className = "", variant = "ivory", face, ...input
}: Omit<ComponentPropsWithRef<"input">, "type" | "size" | "children" | "className"> &
  Pick<KeycapAppearance, "variant" | "face"> & { children: ReactNode; className?: string }) {
  return (
    <label {...keycapMotion} data-keycap={variant} className={`${frame} ${className}`}>
      <input {...input} type="radio" className="absolute inset-0 z-20 m-0 size-full cursor-pointer opacity-0" />
      <KeycapSurface face={face}>{children}</KeycapSurface>
    </label>
  );
}

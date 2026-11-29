"use client";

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

const frame = "keycap relative isolate inline-flex min-h-11.5 cursor-pointer touch-manipulation select-none text-sm leading-tight font-interface data-[keycap-size=large]:min-h-20 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ink";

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
        <span className={`relative z-10 ${content}`}>{children}</span>
      </span>
    </span>
  );
}

export function KeycapLink({
  className = "", children, variant = "ivory", size = "standard", capRef, face, accessory, ...anchor
}: KeycapProps<"a">) {
  return (
    <a {...anchor} {...keycapMotion} data-keycap={variant} data-keycap-size={size} className={`${frame} ${className}`}>
      <KeycapSurface face={face} capRef={capRef}>{children}</KeycapSurface>
      {accessory}
    </a>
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

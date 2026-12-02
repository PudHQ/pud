"use client";

import { useState } from "react";
import { KeycapButton } from "@/components/keycap";
import { keycapVariants } from "@/components/keycap-variants";

export function KeycapSamples() {
  const [finish, selectFinish] = useState<(typeof keycapVariants)[number]>(keycapVariants[1]);
  const [presses, setPresses] = useState(0);

  return (
    <div className="case-shell grid gap-7 rounded-xl p-4 sm:p-6 lg:grid-cols-2 lg:gap-8">
      <figure className="grid min-h-52 place-items-center gap-4 rounded-lg bg-stone-200 px-4 py-8 text-center sm:px-8">
        <KeycapButton variant={finish.value} size="large" className="w-full max-w-80 text-base sm:text-lg"
          onClick={() => setPresses(count => count + 1)}>
          {finish.name} <span className="font-mono" aria-hidden="true">↵</span>
        </KeycapButton>
        <figcaption className="font-mono text-xs text-stone-700">
          <output aria-label="Sample key presses">{presses} {presses === 1 ? "press" : "presses"}</output>
        </figcaption>
      </figure>
      <fieldset className="min-w-0">
        <legend className="mb-3 font-mono text-sm font-bold">Finish</legend>
        <div className="grid grid-cols-2 gap-x-2 gap-y-3 sm:gap-x-4">
          {keycapVariants.map(option => (
            <KeycapButton key={option.value} variant={option.value} aria-pressed={finish.value === option.value}
              face={{ className: "px-2.5 sm:px-3.5 phone:px-1.25" }} className="min-w-0 text-xs sm:text-sm"
              onClick={() => selectFinish(option)}>
              {option.name}
            </KeycapButton>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

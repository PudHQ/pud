import { describe, expect, given, it, pud } from "pud.dev";
import { quoteLine } from "./bar-tab.ts";

describe(quoteLine, () => {
  it("charges nothing for zero or negative quantities", {
    item: pud.bigint(),
    quantity: pud.bigint().lte(0n),
  }, ({ item, quantity }) => {
    expect(quoteLine(item, quantity)).toExactly(pud.bigint().eq(0n));
  });

  it("charges nothing for items off the menu", {
    item: pud.bigint(),
    quantity: pud.bigint(),
  }, ({ item, quantity }) => {
    given(item !== 1n && item !== 2n);
    expect(quoteLine(item, quantity)).toExactly(pud.bigint().eq(0n));
  });

  it("charges exactly the listed price times a positive quantity", {
    item: pud.bigint(),
    quantity: pud.bigint().gt(0n),
  }, ({ item, quantity }) => {
    given(item === 1n || item === 2n);
    expect(quoteLine(item, quantity)).toExactly(pud.bigint().eq(quantity * (item === 1n ? 600n : 400n)));
  });
});

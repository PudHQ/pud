import { test } from "bun:test";
import { verifyStills } from "../../../scripts/update-proof-stills";

test("initial paint and reduced motion use stills from the current tower and input displays", verifyStills);

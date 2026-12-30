import { test } from "node:test";
import assert from "node:assert/strict";
import { clusterByPixel } from "@/lib/cluster";

test("les repères proches sont regroupés, les éloignés restent séparés", () => {
  const items = [{ point: [1, 1] }, { point: [2, 2] }, { point: [500, 500] }];
  const groups = clusterByPixel(items, ([x, y]) => ({ x, y }));
  assert.deepEqual(groups.map((g) => g.length), [2, 1]);
});

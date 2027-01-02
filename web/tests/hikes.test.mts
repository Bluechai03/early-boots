import assert from "node:assert/strict";
import test from "node:test";
import { hasStory } from "../src/story/hikes.mts";

test("only the Shawka loop has a story", () => {
  assert.equal(hasStory("wadi-shawka-dam-loop"), true);
  assert.equal(hasStory("hidden-oasis-loop"), false);
});

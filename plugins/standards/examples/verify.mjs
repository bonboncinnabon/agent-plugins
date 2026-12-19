import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const config = JSON.parse(readFileSync("config.json", "utf8"));
assert(Number.isInteger(config.retries) && config.retries >= 0 && config.retries <= 3);

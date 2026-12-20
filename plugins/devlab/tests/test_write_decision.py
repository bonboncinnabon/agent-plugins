"""Run synthetic checks against the checkout and each clean host install."""

import os
import sys
import unittest
from pathlib import Path

ROOT = Path(os.environ.get("DEVLAB_TEST_ROOT", Path(__file__).parents[1]))
sys.path.insert(0, str(ROOT / "scripts"))
from write_decision import decide

DIRECT = dict(mode="direct", count=1, verified=True, clear=True, authorized=True,
              protected=False, match="new", previous="none")
CAPTURE = dict(DIRECT, mode="capture", source="first-party", confidence="high",
               sensitive=False, private=True, category="standalone tasks",
               project="absent", inbox_designated=True)


class WriteDecisionTests(unittest.TestCase):
    def check(self, base, expected, **changes):
        with self.subTest(changes=changes):
            self.assertEqual(decide({**base, **changes}), expected)

    def test_authority(self):
        self.check(DIRECT, "apply")
        self.check(DIRECT, "confirm", mode="interactive")
        self.check(DIRECT, "confirm", authorized=False)
        self.check(DIRECT, "confirm", protected=True)
        self.check(DIRECT, "review", clear=False)
        self.check(DIRECT, "stop", verified=False)
        self.check(DIRECT, "confirm", count=2)
        self.check(DIRECT, "apply", count=2, batches=True)

    def test_recurring_bounds(self):
        run = dict(DIRECT, mode="recurring", trigger_matches=True, inputs_match=True, limit=2)
        self.check(run, "apply", count=2)
        self.check(run, "stop", count=3)
        self.check(run, "stop", limit=None)
        self.check(run, "stop", trigger_matches=False)
        self.check(run, "stop", inputs_match=False)
        self.check(run, "stop", authorized=False)

    def test_inference_exclusions(self):
        for source in ("quote", "external", "another profile", "forwarded"):
            self.check(CAPTURE, "skip", source=source)
        self.check(CAPTURE, "skip", confidence="tentative")
        for field in ("sensitive", "private", "authorized", "confidence", "source"):
            self.check(CAPTURE, "skip", **{field: None})
        self.check(CAPTURE, "skip", sensitive=True)
        self.check(CAPTURE, "skip", private=False)
        self.check(CAPTURE, "skip", authorized=False)

    def test_destinations(self):
        self.check(CAPTURE, "apply")
        self.check(CAPTURE, "stop", inbox_designated=False)
        for project in ("validated", "invalid", "unknown"):
            self.check(CAPTURE, "stop", project=project)
        self.check(CAPTURE, "stop", category="project tasks")
        self.check(CAPTURE, "apply", category="project tasks", project="validated")
        self.check(CAPTURE, "stop", category="preferences")
        self.check(CAPTURE, "apply", category="preferences", native_memory=True, inbox_designated=False)

    def test_reconciliation(self):
        for base in (DIRECT, CAPTURE):
            self.check(base, "skip", match="unchanged")
            self.check(base, "review", match="ambiguous")
            self.check(base, "apply", match="correction")
            self.check(base, "apply", previous="verified")
            for outcome in ("timeout", "failure", "mismatch", None):
                self.check(base, "stop", previous=outcome)

    def test_edges(self):
        task = dict(DIRECT, match="existing")
        self.check(task, "apply", transition=["To Do", "In Progress"])
        self.check(task, "stop", transition=["Backlog", "In Progress"])
        self.check(task, "confirm", transition=["To Do", "Done"])
        self.check(task, "confirm", transition=["Done", "To Do"])
        self.check(CAPTURE, "stop", transition=["To Do", "In Progress"])


if __name__ == "__main__":
    unittest.main()

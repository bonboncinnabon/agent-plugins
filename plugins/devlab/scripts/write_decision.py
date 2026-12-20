"""Classify one preflighted effect without reading user content or calling a service."""

import json
import sys

from devlab_contracts import ContractError, transition_kind


def decide(facts):
    mode = facts.get("mode")
    if mode not in ("interactive", "direct", "recurring", "capture"):
        return "stop"
    if facts.get("previous") not in ("none", "verified"):
        return "stop"
    if facts.get("verified") is not True:
        return "stop"
    granted = facts.get("authorized") is True
    count = facts.get("count")
    if type(count) is not int or count < 1:
        return "stop"
    if mode == "direct" and count > 1 and facts.get("batches") is not True:
        granted = False
    if mode == "recurring":
        limit = facts.get("limit")
        if not granted or type(limit) is not int or count > limit:
            return "stop"
        if facts.get("trigger_matches") is not True or facts.get("inputs_match") is not True:
            return "stop"
    if mode == "capture":
        if not (
            granted
            and facts.get("source") == "first-party"
            and facts.get("confidence") == "high"
            and facts.get("sensitive") is False
            and facts.get("private") is True
            and facts.get("category") in ("project tasks", "standalone tasks", "preferences")
        ):
            return "skip"
        route = {
            "project tasks": facts.get("project") == "validated",
            "standalone tasks": facts.get("project") == "absent" and facts.get("inbox_designated") is True,
            "preferences": facts.get("native_memory") is True,
        }
        if not route[facts["category"]]:
            return "stop"
        if "transition" in facts or facts.get("match") == "existing":
            return "stop"
    if facts.get("clear") is not True or facts.get("match") == "ambiguous":
        return "review"
    if facts.get("match") == "unchanged":
        return "skip"
    if facts.get("match") not in ("new", "existing", "correction"):
        return "stop"
    if "transition" in facts:
        edge = facts["transition"]
        if not isinstance(edge, list) or len(edge) != 2 or not all(isinstance(s, str) for s in edge):
            return "stop"
        try:
            if transition_kind(*edge) == "confirmation":
                return "confirm"
        except ContractError:
            return "stop"
    if mode == "interactive" or not granted or facts.get("protected") is not False:
        return "confirm"
    return "apply"


if __name__ == "__main__":
    print(decide(json.load(sys.stdin)))

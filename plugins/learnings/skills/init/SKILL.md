---
name: init
description: Discover or initialize a repository's Markdown research collection when asked to set up Learnings or check its organization.
---

# Initialize Learnings

Read and apply [discovery](../../references/discovery.md) first.

- If a collection exists, show its entry point, conventions and example citation. Leave it intact even when scattered, unnumbered or missing an index. Suggest only necessary repairs and wait for explicit approval. Never renumber or move pages.
- If discovery was incomplete or the intended location is unclear, explain what is missing and ask. An absent docs/research directory alone proves nothing.
- Only for a fresh collection without local conventions, propose creating just `docs/research/README.md`. After approval, create it exclusively in the agreed language. Adapt this minimal starting text.

```markdown
# Research

Use stable IDs starting at 01. Choose the next unused number above the highest
allocated ID, padded to at least two digits. Never reuse or renumber IDs.
Name pages like 01-cache-latency.md. Append one relative link per topic
with its status (open, current or superseded) and a one-line finding.

## Topics
```

Reserve 01 for the first real topic. Verify that repeating discovery now selects the same index and requires no edits.

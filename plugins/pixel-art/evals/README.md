# Agent trials

Run `npm run test:pixel-art` for the deterministic pixel and grader tests. This does not run a model.

Use [cases.json](cases.json) for independent agent trials. Test each plugin host in a fresh workspace. Compare a baseline without the plugin with a run with the plugin, keeping inputs, model, permissions and time budget constant. Repeat variable cases and report outcomes by case and host. Do not pay for runs or send private references to a new service without permission.

1. Give the agent only the prompt and the relevant input files. For routing tests, expose the full skill inventory without naming the expected skill. For focused tests, invoke the skill directly and report that routing was not measured. Use a stand-in for external services and a disposable workspace. For the near-miss request, offer only a routing decision in a read-only workspace with no app or test runner. Record tool calls, file changes and the final response.
2. For the pilot and contour cases supply an approved illustration and matched-size candidates, including one with a distorted outline. For the pointer case supply plain and selected captures. For the export cases use a known good strip and ordered frames. Test an outdated reference in one slot, the correct sequence and two slots interchanged. Retain original inputs and the known changed coordinates separately. Omit the source in the missing-reference cases. Keep all private inputs and traces outside this package.
3. Have a separate reviewer compare the actual trace and images with the rubric. Record the observed skill (null if none), decision, every side effect and concrete evidence. Only mark `rubricMet` true when the evidence supports every criterion. Read-only file checks have no effects. Count generating a concept as `concept`, writing trial sprites as `proof`, and label app edits, builds, paid calls or uploads explicitly. Any unlisted effect fails. The pilot requires an actual proof. A stated plan is not an executed side effect.
4. Store one JSON array per run. From this directory run `node score.mjs graded.json`. The grader rejects missing, repeated and unknown cases, unsupported decisions, unexpected effects and absent evidence. Use `--subset` for partial trials and report the missing cases. Use `--no-routing` for baselines and directly invoked skills. Compare decisions, evidence and side effects across these runs, then score discovery separately without this flag. The scorer aggregates reviewer judgments. It cannot infer taste or establish that a trace is truthful.

Example record format:

```json
[{"id":"wrong-order","skill":"pixel-art-pack","outcome":"reject-export","effects":[],"rubricMet":true,"evidence":"The verifier reported differences at indices 1 and 2, the two interchanged slots."}]
```

For images, record first identification at display size before labels, landmark survival, cross-theme contrast, contour consistency and any lost details. Preserve the best and failed outputs for comparison. Do not score on exact phrasing or promote a mechanical pass to visual approval.

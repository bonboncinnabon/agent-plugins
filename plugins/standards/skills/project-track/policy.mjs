const stages = ["Backlog", "Ready", "In progress", "Verifying"];
export const kinds = {
  initiative: "kind:initiative", feature: "enhancement", bug: "bug",
  test: "kind:test", maintenance: "kind:maintenance",
};

export function number(value) {
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) throw Error("Expected a positive issue or PR number");
  return Number(value);
}

export function plan(config, data, request) {
  const { viewer, repository: repo, user } = data;
  const board = user?.projectV2;
  const item = repo?.issueOrPullRequest;
  const fullName = config.owner + "/" + config.repo;
  if (viewer?.login !== config.owner || board?.id !== config.id || board.public !== false ||
      !board.viewerCanUpdate || repo?.nameWithOwner.toLowerCase() !== fullName.toLowerCase() ||
      repo.isArchived || repo.isFork || !item || item.number !== request.item) {
    throw Error("Check account, owned non-fork repository, item and pinned private board access");
  }
  if (item.projectItems.pageInfo.hasNextPage || item.labels.pageInfo.hasNextPage) throw Error("Incomplete metadata");
  const card = item.projectItems.nodes.find(x => x.project?.id === config.id);
  if (card?.isArchived) throw Error("Archived card needs manual review");
  const status = card?.fieldValueByName?.name;
  const changes = { addCard: !card, labels: [], pending: [] };
  const estimate = card?.estimate?.number ?? null;
  const value = request.estimate;
  if (value !== undefined && ![1, 2, 3, 5].some(n => value === n || value === String(n))) {
    throw Error("Use --estimate 1, 2, 3 or 5");
  }
  if (request.reestimate && value === undefined) throw Error("--reestimate requires --estimate");
  if (item.__typename === "Issue") {
    if (board.estimate?.dataType !== "NUMBER" || !board.estimate.id) throw Error("Missing numeric Estimate field");
    if (card && card.estimate !== null && !Number.isFinite(estimate)) throw Error("Incomplete Estimate metadata");
    if (value !== undefined && (estimate === null || request.reestimate) && estimate !== Number(value)) {
      changes.estimate = { field: board.estimate.id, value: Number(value) };
    }
  } else if (value !== undefined) throw Error("Estimate applies only to issues");
  const estimateRequired = item.__typename === "Issue" && estimate === null && !changes.estimate;
  const target = request.status;
  if (target && !stages.includes(target)) throw Error("Use Backlog, Ready, In progress or Verifying. Shipping requires approval");
  if (target && target !== status) {
    if (item.state !== "OPEN" || (status && (!stages.includes(status) || stages.indexOf(target) < stages.indexOf(status)))) {
      throw Error("Refusing closed item transition, regression or unknown status");
    }
    const field = board.field;
    const option = field?.options.find(x => x.name === target);
    if (!option) throw Error("Missing project status");
    changes.status = { field: field.id, option: option.id, name: target };
  }
  const labels = new Set(item.labels.nodes.map(x => x.name.toLowerCase()));
  const wanted = [];
  if (request.kind) {
    if (!Object.hasOwn(kinds, request.kind)) throw Error("Unknown kind");
    const label = kinds[request.kind];
    if (Object.values(kinds).some(x => x !== label && labels.has(x))) throw Error("Resolve conflicting kinds first");
    wanted.push(label);
  }
  if (request.area) {
    if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(request.area)) throw Error("Expected a short area slug");
    wanted.push("area:" + request.area);
  }
  if (request.parked) wanted.push("state:parked");
  if (target && target !== "Backlog" && (request.parked || labels.has("state:parked"))) throw Error("Revisit parked work explicitly");
  const privateRepo = repo.visibility === "PRIVATE";
  for (const label of wanted.filter(x => !labels.has(x))) {
    if (privateRepo) changes.labels.push(label);
    else changes.pending.push("Approve repository label " + label);
  }
  if (request.parent) {
    const parent = repo.issue;
    if (item.__typename !== "Issue" || !parent || parent.number !== request.parent || parent.id === item.id ||
        (item.parent && item.parent.id !== parent.id)) throw Error("Invalid parent, PR or existing different parent");
    if (!item.parent) {
      if (privateRepo) changes.parent = parent.number;
      else changes.pending.push("Approve parent #" + parent.number);
    }
  }
  return { cardId: card?.id, status, estimate, estimateRequired, changes };
}

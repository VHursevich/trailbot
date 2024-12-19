"use strict";
function add(id, values) {
  const tr = document.createElement("tr");
  for (const value of values) {
    const cell = document.createElement("td");
    if (value instanceof Node) cell.append(value);
    else cell.textContent = value;
    tr.append(cell);
  }
  document.getElementById(id).append(tr);
}

const example = exact.passing;
function coordinates(path, tick) {
  const w = example.rows[0].length;
  const cell = path[Math.min(tick, path.length - 1)];
  return "(" + (cell % w) + ", " + Math.floor(cell / w) + ")";
}
for (let t = 0; t <= example.makespan; t++)
  add("positions", [t, coordinates(example.paths.a, t), coordinates(example.paths.b, t)]);

for (const plan of [limits.time, limits.nodes, exact.pocket])
  add("limits", [plan.horizon, plan.node_limit, plan.status]);

const names = {
  passing: "Passing loop",
  pocket: "Closed bypass",
  depot: "Freight depot",
  crossroads: "Single crossing",
  chokepoint: "Blocked goal",
  junction: "Case 56",
};
const score = (plan) => (plan.paths ? plan.makespan + " / " + plan.sum : "none");
for (const [key, label] of Object.entries(names)) {
  const a = plans[key],
    b = exact[key];
  const link = document.createElement("a");
  link.href = "index.html#" + key;
  link.textContent = label;
  add("scenes", [link, score(a), score(b), a.work.queue_pops, b.work.queue_pops]);
}

document.getElementById("method").textContent =
  "The generator creates " +
  results.count +
  " rooms, each six by four cells. Each cell starts with a 19% chance of being a wall. Six distinct cells are overwritten by the starts and goals of three robots. Each map uses seed " +
  results.seed +
  " plus the case index. Both solvers get " +
  results.horizon +
  " ticks. Priority planning tries all six orders and CBS may pop " +
  results.limit +
  " high-level nodes.";
const statuses = {
  tie: "Same last arrival and sum",
  shorter: "CBS finishes sooner",
  same_finish: "Same finish, lower CBS sum",
  exact_only: "Only CBS finds a route",
  priority_only: "Priority succeeds, CBS reaches its node budget",
  exhausted: "CBS proves no route within the horizon",
  unresolved: "No route found, CBS reaches its node budget",
};
for (const [key, name] of Object.entries(statuses))
  add("outcomes", [name, results.cases[key] || 0]);
document.getElementById("matched").textContent =
  "A* queue pops on the " +
  results.matched +
  " maps solved by both planners. Percentiles use the nearest rank.";
for (const [name, stats] of [
  ["Priority", results.priority_pops],
  ["CBS", results.cbs_pops],
])
  add("distribution", [name, stats[50], stats[90], stats[100]]);

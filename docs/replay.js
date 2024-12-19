"use strict";

const byId = (id) => document.getElementById(id);
const color = (i) =>
  ["#ad3d1f", "#1266af", "#167048", "#8542ae"][i] || "hsl(" + ((i * 137) % 360) + " 55% 34%)";

const notes = {
  passing: [
    "The four ticks saved by waiting",
    "Both robots want the middle cell at tick 1. In the priority plan, B takes the long way around. Step to tick 2 to see how one pause lets B use the passing pocket instead.",
  ],
  junction: [
    "What does a proof cost?",
    "Both plans finish on tick 8 with a total arrival time of 22. Priority planning tries six orders. CBS needs 1,428 search tree nodes to certify the same result.",
  ],
  pocket: [
    "What if the bypass is closed?",
    "Neither priority order finds a schedule. Conflict-based search still gets both robots home. Watch A wait and B duck into the pocket.",
  ],
  depot: [
    "Same finish, three ticks saved",
    "Both plans finish on tick 34. Compare B’s arrival time. A different choice of aisle reduces the sum of arrival times from 94 to 91.",
  ],
  crossroads: [
    "One crossing, two ways to yield",
    "Both robots would occupy the center at tick 3. Either one can wait a tick and let the other cross.",
  ],
  chokepoint: [
    "Why leave a parking spot?",
    "A’s destination lies in the only corridor to B’s goal. Step through ticks 2–4. A reaches its spot, leaves for one tick and parks again.",
  ],
};

// Treat all imported files as untrusted. Check space-time constraints before
// replacing the displayed schedule. Metrics are derived from the paths.
function decode(data) {
  const { rows, paths, order } = data;
  if (
    !Array.isArray(rows) ||
    !rows.length ||
    rows.length > 128 ||
    !rows.every(
      (r) => typeof r === "string" && /^[.#]{1,128}$/.test(r) && r.length === rows[0].length,
    )
  )
    throw Error("The occupancy grid is invalid.");
  if (
    typeof order !== "string" ||
    !/^[a-z]{1,26}$/.test(order) ||
    new Set(order).size !== order.length ||
    !paths ||
    Object.keys(paths).length !== order.length
  )
    throw Error("Check robot identifiers.");
  const w = rows[0].length,
    board = rows.join("");
  let waits = 0,
    sum = 0,
    end = 0;
  const robots = [...order].map((id) => {
    const path = paths[id];
    if (!Array.isArray(path) || path.length < 2 || path.length > 4097)
      throw Error("A robot has no usable path.");
    const arrival = path.length - 1;
    end = Math.max(end, arrival);
    sum += arrival;
    for (let j = 0; j < path.length; j++) {
      const a = path[j],
        b = path[j - 1];
      if (!Number.isInteger(a) || board[a] !== ".") throw Error("Route leaves free space.");
      if (
        j &&
        Math.abs((a % w) - (b % w)) + Math.abs(Math.floor(a / w) - Math.floor(b / w)) > 1
      )
        throw Error("A robot skips a cell.");
      if (a === b) waits++;
    }
    return { id, path, arrival, ink: color(id.charCodeAt(0) - 97) };
  });
  const position = (r, t) => r.path[Math.min(t, r.arrival)];
  for (let t = 0; t <= end; t++) {
    const moves = new Map();
    for (const r of robots) {
      const a = position(r, t),
        b = position(r, t + 1);
      if (moves.has(a) || moves.get(b) === a) throw Error("Collision at tick " + t);
      moves.set(a, b);
    }
  }
  return { rows, robots, w, end, waits, sum, position };
}

let panels = [],
  end = 0,
  time = 0,
  animation,
  epoch,
  startTime,
  highlight = null;
const observer = new ResizeObserver(() => draw());

function paint(plan) {
  const { canvas, blocked } = plan;
  if (!canvas.clientWidth) return;
  const ctx = canvas.getContext("2d");
  const { rows, robots, w, end, position } = plan;
  const h = rows.length;
  const width = canvas.clientWidth,
    height = canvas.clientHeight;
  const ratio = window.devicePixelRatio || 1;
  if (
    canvas.width !== Math.round(width * ratio) ||
    canvas.height !== Math.round(height * ratio)
  ) {
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const unit = Math.min(width / w, height / h);
  ctx.translate((width - w * unit) / 2, (height - h * unit) / 2);
  ctx.scale(unit, unit);
  const x = (v) => (v % w) + 0.5,
    y = (v) => Math.floor(v / w) + 0.5;
  ctx.lineWidth = 0.018;
  ctx.strokeStyle = "#d6d7d0";
  rows.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      ctx.fillStyle = ch === "#" ? "#39433f" : "#fcfcf8";
      ctx.fillRect(i, j, 1, 1);
      ctx.strokeRect(i, j, 1, 1);
    }),
  );
  const tick = Math.floor(time),
    fraction = time - tick;
  for (const robot of robots) {
    const { ink, path } = robot;
    ctx.strokeStyle = ink;
    if (!blocked && byId("overlay").checked) {
      ctx.setLineDash([0.2, 0.15]);
      ctx.lineWidth = 0.075;
      ctx.beginPath();
      path.forEach((v) => ctx.lineTo(x(v), y(v)));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 0.12;
      ctx.beginPath();
      path.slice(0, tick + 1).forEach((v) => ctx.lineTo(x(v), y(v)));
      ctx.stroke();
    }
    const goal = path.at(-1);
    ctx.lineWidth = 0.09;
    ctx.beginPath();
    for (const sign of [-1, 1]) {
      ctx.moveTo(x(goal) - 0.28, y(goal) + 0.28 * sign);
      ctx.lineTo(x(goal) + 0.28, y(goal) - 0.28 * sign);
    }
    ctx.stroke();
  }
  if (!plan.imported && plan.data.solver === "cbs" && highlight && highlight.tick === tick) {
    ctx.strokeStyle = "#f0a000";
    ctx.lineWidth = 0.11;
    const { from, to } = highlight;
    ctx.strokeRect(x(from) - 0.45, y(from) - 0.45, 0.9, 0.9);
    if (from !== to) {
      ctx.beginPath();
      ctx.moveTo(x(from), y(from));
      ctx.lineTo(x(to), y(to));
      ctx.stroke();
      ctx.strokeRect(x(to) - 0.45, y(to) - 0.45, 0.9, 0.9);
    }
  }
  for (const robot of robots) {
    const a = position(robot, blocked ? 0 : tick),
      b = position(robot, blocked ? 0 : tick + 1);
    const cx = x(a) + (x(b) - x(a)) * fraction,
      cy = y(a) + (y(b) - y(a)) * fraction;
    ctx.beginPath();
    ctx.arc(cx, cy, 0.41, 0, 2 * Math.PI);
    ctx.fillStyle = robot.ink;
    ctx.fill();
    ctx.lineWidth = 0.045;
    ctx.strokeStyle = "white";
    ctx.stroke();
    ctx.font = "bold 0.47px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "white";
    ctx.fillText(robot.id.toUpperCase(), cx, cy + 0.025);
    if (blocked) continue;
    robot.label.textContent =
      tick >= robot.arrival ? "parked" : a === b ? "waiting" : "moving";
    robot.cursor.style.left = (100 * time) / plan.timeline + "%";
  }
}
function draw() {
  const tick = Math.floor(time);
  panels.forEach(paint);
  byId("tick").value = tick + " / " + end;
  byId("seek").value = tick;
  byId("back").disabled = tick === 0;
  byId("next").disabled = tick === end;
}

function stop() {
  cancelAnimationFrame(animation);
  animation = undefined;
  byId("toggle").textContent = time === end ? "Replay" : "Play";
}
function seek(t) {
  time = Math.max(0, Math.min(t, end));
  stop();
  draw();
}
function metric(dl, key, value) {
  const row = document.createElement("div");
  const dt = document.createElement("dt");
  const dd = document.createElement("dd");
  dt.textContent = key;
  dd.textContent = value;
  row.append(dt, dd);
  dl.append(row);
}

function addPanel(plan) {
  const { data, title, robots, blocked, imported } = plan;
  const panel = byId("panel").content.firstElementChild.cloneNode(true);
  plan.panel = panel;
  plan.canvas = panel.querySelector("canvas");
  plan.timeline = end;
  plan.canvas.setAttribute(
    "aria-label",
    title + ". Circles mark robots and crosses mark goals.",
  );
  panel.querySelector("h2").textContent = title;
  panel.querySelector("strong").textContent = blocked
    ? "No schedule"
    : "Finish · " + plan.end + " ticks";
  const roster = panel.querySelector(".roster");
  const dl = panel.querySelector("dl");
  if (blocked) {
    const message = document.createElement("p");
    message.textContent =
      "Showing start cells only. Neither ordering found a route for the second robot within " +
      data.horizon +
      " ticks.";
    roster.append(message);
  } else {
    for (const robot of robots) {
      const row = document.createElement("div");
      row.className = "robot";
      row.innerHTML =
        "<div><strong></strong><span></span></div><div class='strip'><i></i><b></b></div>";
      row.querySelector("strong").textContent =
        robot.id.toUpperCase() + " · tick " + robot.arrival;
      row.querySelector("strong").style.color = robot.ink;
      robot.label = row.querySelector("span");
      robot.cursor = row.querySelector("b");
      const fill = row.querySelector("i");
      fill.style.width = (100 * robot.arrival) / end + "%";
      const bands = robot.path
        .slice(1)
        .map(
          (cell, i) =>
            (robot.path[i] === cell ? "transparent" : robot.ink) +
            " " +
            (100 * i) / robot.arrival +
            "% " +
            (100 * (i + 1)) / robot.arrival +
            "%",
        );
      fill.style.background =
        bands.length === 1 ? robot.ink : "linear-gradient(to right, " + bands.join(",") + ")";
      roster.append(row);
    }
    metric(dl, "Sum of arrivals", plan.sum);
    metric(dl, "Waits before parking", plan.waits);
  }
  if (!imported) {
    if (data.solver === "priority") {
      const order = blocked ? "" : " · " + [...data.order.toUpperCase()].join(" → ");
      metric(dl, "Orders tried", data.work.orders + order);
    } else {
      metric(dl, "Search tree nodes", data.work.expanded);
    }
    metric(dl, "A* queue pops", data.work.queue_pops);
  }
  byId("workspace").append(panel);
  observer.observe(plan.canvas);
}

function showPanels() {
  const focus = byId("focus").value;
  byId("inspect").hidden =
    focus === "priority" || panels.length === 1 || !panels[1].data.first_conflict;
  for (const p of panels) p.panel.hidden = focus !== "both" && focus !== p.data.solver;
  byId("workspace").classList.toggle("single", panels.length === 1 || focus !== "both");
  draw();
}

function showRules(data) {
  byId("inspect").hidden = !data || !data.first_conflict;
  if (byId("inspect").hidden) return;
  const [a, b] = data.first_conflict;
  const point = (cell) =>
    "(" + (cell % data.rows[0].length) + ", " + Math.floor(cell / data.rows[0].length) + ")";
  const location =
    a.from === a.to
      ? " both occupy " + point(a.from)
      : " try to swap cells " + point(a.from) + " and " + point(a.to);
  byId("root").textContent =
    "Planned independently, " +
    a.robot.toUpperCase() +
    " and " +
    b.robot.toUpperCase() +
    location +
    " at tick " +
    a.tick +
    ". The winning CBS branch adds these restrictions, one at a time.";
  const list = byId("rules");
  list.replaceChildren();
  for (const rule of data.constraints) {
    const button = document.createElement("button");
    button.setAttribute("aria-pressed", "false");
    button.textContent =
      "t" +
      rule.tick +
      "  " +
      rule.robot.toUpperCase() +
      (rule.from === rule.to
        ? " avoid " + point(rule.to)
        : " skip " + point(rule.from) + " → " + point(rule.to));
    button.onclick = () => {
      const selected = highlight !== rule;
      clearSelection();
      if (selected) {
        highlight = rule;
        button.setAttribute("aria-pressed", "true");
        seek(rule.tick);
      } else draw();
    };
    list.append(button);
  }
}
function clearSelection() {
  highlight = null;
  for (const button of byId("rules").children) button.setAttribute("aria-pressed", "false");
}
function display(items, heading, caption, info) {
  stop();
  observer.disconnect();
  clearSelection();
  panels = items;
  end = Math.max(...panels.filter((p) => !p.blocked).map((p) => p.end));
  if (!info) byId("scene").selectedIndex = -1;
  byId("focus").value = "both";
  byId("focus").hidden = !info;
  byId("workspace").replaceChildren();
  byId("title").textContent = heading;
  byId("caption").textContent = caption;
  byId("error").textContent = "";
  byId("seek").max = end;
  items.forEach(addPanel);
  showRules(info);
  seek(0);
  showPanels();
}
function choose(key) {
  if (!Object.hasOwn(notes, key)) key = "passing";
  byId("scene").value = key;
  byId("upload").value = "";
  const reference = plans[key],
    answer = exact[key];
  const blocked = !reference.paths;
  // A failed priority run has no positions after tick zero. The initial
  // positions and destinations come from the matching map solved by CBS.
  const a = {
    ...decode(blocked ? answer : reference),
    data: reference,
    blocked,
    title: "Priority planning",
  };
  const b = { ...decode(answer), data: answer, title: "Conflict-based search" };
  display([a, b], ...notes[key], answer);
}

function advance(now) {
  time = Math.min(end, startTime + Math.max(0, now - epoch) / 550);
  draw();
  if (time < end) animation = requestAnimationFrame(advance);
  else stop();
}
byId("toggle").onclick = () => {
  if (animation !== undefined) return stop();
  clearSelection();
  if (time >= end) seek(0);
  startTime = time;
  epoch = performance.now();
  byId("toggle").textContent = "Pause";
  animation = requestAnimationFrame(advance);
};
function manual(t) {
  clearSelection();
  seek(t);
}
byId("seek").oninput = (e) => manual(Number(e.target.value));
byId("back").onclick = () => manual(Math.floor(time) - 1);
byId("next").onclick = () => manual(Math.floor(time) + 1);
byId("overlay").onchange = draw;
byId("focus").onchange = showPanels;
byId("scene").onchange = (event) => {
  const key = event.target.value;
  if (location.hash === "#" + key) choose(key);
  else location.hash = key;
};
window.addEventListener("hashchange", () => choose(location.hash.slice(1)));
byId("upload").onchange = async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 2000000) throw Error("Use a file smaller than 2 MB.");
    const raw = await file.text();
    if (file !== event.target.files[0]) return;
    const data = JSON.parse(raw);
    if (
      data &&
      !data.paths &&
      ["priority_exhausted", "node_limit", "horizon_exhausted"].includes(data.status)
    )
      throw Error("Solver returned " + data.status + " without a schedule.");
    const parsed = { ...decode(data), data, imported: true, title: "Imported schedule" };
    display([parsed], "Local replay", file.name);
  } catch (e) {
    byId("error").textContent = "Could not load. " + e.message;
  }
};
choose(location.hash.slice(1));

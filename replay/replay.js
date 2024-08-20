"use strict";

const byId = id => document.getElementById(id);
const canvas = byId("board");
const ctx = canvas.getContext("2d");
const color = i => ["#ad3d1f", "#1266af", "#167048", "#8542ae"][i] ||
  "hsl(" + (i * 137) % 360 + " 55% 34%)";

const notes = {
  depot: "Three robots share two narrow passages. Pause at tick 16 to see C follow A along the top aisle.",
  crossroads: "Both robots would occupy the center at tick 3. B waits one tick, then crosses as soon as A leaves.",
  chokepoint: "A’s destination lies in the only corridor to B’s goal. Giving B first choice lets A back out for one tick before parking.",
};

// Treat all imported files as untrusted. Check space-time constraints before
// replacing the displayed schedule. Metrics are derived from the paths.
function decode(data) {
  const { rows, paths, order } = data;
  if (!Array.isArray(rows) || !rows.length || rows.length > 128 ||
      !rows.every(r => typeof r === "string" && /^[.#]{1,128}$/.test(r) && r.length === rows[0].length))
    throw Error("The occupancy grid is invalid.");
  if (typeof order !== "string" || !/^[a-z]{1,26}$/.test(order) ||
      new Set(order).size !== order.length || !paths || Object.keys(paths).length !== order.length)
    throw Error("Check robot identifiers.");
  const w = rows[0].length, board = rows.join("");
  let waits = 0, sum = 0, end = 0;
  const robots = [...order].map((id, i) => {
    const path = paths[id];
    if (!Array.isArray(path) || path.length < 2 || path.length > 4097)
      throw Error("A robot has no usable path.");
    const arrival = path.length - 1;
    end = Math.max(end, arrival);
    sum += arrival;
    for (let j = 0; j < path.length; j++) {
      const a = path[j], b = path[j-1];
      if (!Number.isInteger(a) || board[a] !== ".") throw Error("Route leaves free space.");
      if (j && Math.abs(a % w - b % w) + Math.abs(Math.floor(a/w) - Math.floor(b/w)) > 1)
        throw Error("A robot skips a cell.");
      if (a === b) waits++;
    }
    return { id, path, arrival, ink: color(i) };
  });
  const position = (r, t) => r.path[Math.min(t, r.arrival)];
  for (let t = 0; t <= end; t++) {
    const moves = new Map();
    for (const r of robots) {
      const a = position(r, t), b = position(r, t+1);
      if (moves.has(a) || moves.get(b) === a) throw Error("Collision at tick " + t);
      moves.set(a, b);
    }
  }
  return { rows, robots, w, end, waits, sum, position };
}

let plan, time = 0, animation, epoch, startTime;
function draw() {
  const { rows, robots, w, end, position } = plan;
  const h = rows.length;
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const ratio = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
  }
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,width,height);
  const unit = Math.min(width/w, height/h);
  ctx.translate((width - w * unit)/2, (height - h * unit)/2);
  ctx.scale(unit, unit);
  const x = v => v%w+.5, y = v => Math.floor(v/w)+.5;
  ctx.lineWidth = .018;
  ctx.strokeStyle = "#d6d7d0";
  rows.forEach((row,j) => [...row].forEach((ch,i) => {
    ctx.fillStyle = ch === "#" ? "#39433f" : "#fcfcf8";
    ctx.fillRect(i,j,1,1);
    ctx.strokeRect(i,j,1,1);
  }));
  const tick = Math.floor(time), fraction = time - tick;
  for (const robot of robots) {
    const { ink, path } = robot;
    ctx.strokeStyle = ink;
    if (byId("overlay").checked) {
      ctx.setLineDash([.2,.15]);
      ctx.lineWidth = .075;
      ctx.beginPath();
      path.forEach(v => ctx.lineTo(x(v),y(v)));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = .12;
      ctx.beginPath();
      path.slice(0, tick + 1).forEach(v => ctx.lineTo(x(v),y(v)));
      ctx.stroke();
    }
    const goal = path.at(-1);
    ctx.lineWidth = .09;
    ctx.beginPath();
    for (const sign of [-1,1]) {
      ctx.moveTo(x(goal)-.28,y(goal)+.28*sign);
      ctx.lineTo(x(goal)+.28,y(goal)-.28*sign);
    }
    ctx.stroke();
  }
  for (const robot of robots) {
    const a = position(robot,tick), b = position(robot,tick+1);
    const cx = x(a)+(x(b)-x(a))*fraction, cy = y(a)+(y(b)-y(a))*fraction;
    ctx.beginPath();
    ctx.arc(cx,cy,.41,0,2*Math.PI);
    ctx.fillStyle = robot.ink;
    ctx.fill();
    ctx.lineWidth = .045;
    ctx.strokeStyle = "white";
    ctx.stroke();
    ctx.font = "bold 0.47px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "white";
    ctx.fillText(robot.id.toUpperCase(),cx,cy+.025);
    robot.label.textContent = tick >= robot.arrival ? "parked" : a === b ? "waiting" : "moving";
    robot.cursor.style.left = 100*time/end + "%";
  }
  byId("tick").value = tick+" / "+end;
  byId("seek").value = tick;
  byId("back").disabled = tick === 0;
  byId("next").disabled = tick === end;
}

function stop() {
  cancelAnimationFrame(animation);
  animation = undefined;
  byId("toggle").textContent = time === plan.end ? "Replay" : "Play";
}
function seek(t) {
  time = Math.max(0, Math.min(t,plan.end));
  stop();
  draw();
}
function load(data,caption) {
  plan = decode(data);
  byId("roster").replaceChildren();
  byId("seek").max = plan.end;
  byId("order").textContent = [...data.order.toUpperCase()].join(" → ");
  byId("sum").textContent = plan.sum;
  byId("waits").textContent = plan.waits;
  byId("caption").textContent = caption;
  byId("error").textContent = "";
  for (const robot of plan.robots) {
    const row = document.createElement("section");
    row.className = "robot";
    row.innerHTML = "<div><strong></strong><span></span></div><div class='strip'><i></i><b></b></div>";
    row.querySelector("strong").textContent = robot.id.toUpperCase()+" · "+robot.arrival+" ticks";
    row.querySelector("strong").style.color = robot.ink;
    robot.label = row.querySelector("span");
    robot.cursor = row.querySelector("b");
    const fill = row.querySelector("i");
    fill.style.width = 100*robot.arrival/plan.end + "%";
    const bands = robot.path.slice(1).map((cell,i) =>
      (robot.path[i] === cell ? "transparent" : robot.ink)+" "+100*i/robot.arrival+"% "+100*(i+1)/robot.arrival+"%");
    fill.style.background = "linear-gradient(to right, "+bands.join(",")+")";
    byId("roster").append(row);
  }
  seek(0);
}

function advance(now) {
  time = Math.min(plan.end, startTime + (now-epoch)/440);
  draw();
  if (time < plan.end) animation = requestAnimationFrame(advance);
  else stop();
}
byId("toggle").onclick = () => {
  if (animation !== undefined) return stop();
  if (time >= plan.end) seek(0);
  startTime = time;
  epoch = performance.now();
  byId("toggle").textContent = "Pause";
  animation = requestAnimationFrame(advance);
};
byId("seek").oninput = e => seek(Number(e.target.value));
byId("back").onclick = () => seek(Math.floor(time)-1);
byId("next").onclick = () => seek(Math.floor(time)+1);
byId("overlay").onchange = draw;
byId("scene").onchange = event => {
  const key = event.target.value;
  byId("upload").value = "";
  load(plans[key],notes[key]);
};
byId("upload").onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 2000000) throw Error("Use a file smaller than 2 MB.");
    const raw = await file.text();
    if (file !== event.target.files[0]) return;
    load(JSON.parse(raw),file.name);
    byId("scene").selectedIndex = -1;
  } catch (e) {
    byId("error").textContent = "Could not load. "+e.message;
  }
};
load(plans.depot,notes.depot);
new ResizeObserver(draw).observe(canvas);

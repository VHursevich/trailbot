"""Generate reproducible three-robot comparisons and publish the matched summary."""

import argparse
import csv
import json
import math
import random
import subprocess
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "results.js"
COUNT = 120
HORIZON = 10
BUDGET = 150
SEED = 8731


def world(index):
    rng = random.Random(SEED + index)
    cells = ["#" if rng.random() < 0.19 else "." for _ in range(24)]
    labels = sorted(range(24), key=lambda _: rng.random())[:6]
    for i, c in zip(labels, "abcABC"):
        cells[i] = c
    return "".join("".join(cells[i : i + 6]) + "\n" for i in range(0, 24, 6))


def solve(data, flags):
    run = subprocess.run(
        [ROOT / "dispatch", str(HORIZON), *flags],
        input=data,
        capture_output=True,
        text=True,
        check=False,
    )
    if run.returncode not in (0, 1, 3):
        raise SystemExit(run.stderr)
    return json.loads(run.stdout)


def experiment():
    for index in range(COUNT):
        data = world(index)
        p = solve(data, ["--priorities"])
        c = solve(data, ["--cbs", str(BUDGET)])
        if "paths" in p and "paths" in c:
            if (c["makespan"], c["sum"]) > (p["makespan"], p["sum"]):
                raise AssertionError(f"dominated optimum in case {index}")
            if c["makespan"] < p["makespan"]:
                category = "shorter"
            elif c["sum"] < p["sum"]:
                category = "same_finish"
            else:
                category = "tie"
        elif "paths" in c:
            category = "exact_only"
        elif c["status"] == "node_limit":
            category = "priority_only" if "paths" in p else "unresolved"
        else:
            if "paths" in p or c["status"] != "horizon_exhausted":
                raise AssertionError(f"inconsistent outcomes in case {index}")
            category = "exhausted"
        row = {"case": index, "category": category}
        for prefix, plan in [("priority", p), ("cbs", c)]:
            for field in ("status", "makespan", "sum"):
                row[f"{prefix}_{field}"] = plan.get(field)
            row[f"{prefix}_pops"] = plan["work"]["queue_pops"]
        yield row


def summary(rows):
    counts = Counter(r["category"] for r in rows)
    matched = [r for r in rows if r["category"] in {"shorter", "same_finish", "tie"}]
    if not matched:
        raise ValueError("no matched schedules")
    report = {
        "count": len(rows),
        "matched": len(matched),
        "horizon": HORIZON,
        "limit": BUDGET,
        "seed": SEED,
        "cases": dict(sorted(counts.items())),
    }
    for key in ["priority_pops", "cbs_pops"]:
        values = sorted(r[key] for r in matched)
        report[key] = {
            str(q): values[math.ceil(q * len(values) / 100) - 1] for q in (50, 90, 100)
        }
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    task = parser.add_mutually_exclusive_group()
    task.add_argument("--map", type=int, metavar="INDEX")
    task.add_argument("--csv", action="store_true")
    task.add_argument("--write", action="store_true")
    task.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if args.map is not None:
        if not 0 <= args.map < COUNT:
            parser.error(f"choose a case between 0 and {COUNT - 1}")
        print(world(args.map), end="")
        return
    rows = list(experiment())
    if args.csv:
        writer = csv.DictWriter(sys.stdout, fieldnames=rows[0], lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
        return
    content = json.dumps(summary(rows), indent=2)
    if args.write:
        OUT.write_text("const results = " + content + ";\n")
    elif args.check:
        if OUT.read_text() != "const results = " + content + ";\n":
            raise SystemExit("recompute with python3 bench/sweep.py --write")
    else:
        print(content)


if __name__ == "__main__":
    main()

"""Bundle deterministic C++ outputs for an offline browser, without fetch()."""

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def solve(file, horizon, *mode, allowed=("scheduled", "optimal")):
    run = subprocess.run(
        [ROOT / "dispatch", str(horizon), *mode],
        input=file.read_bytes(),
        capture_output=True,
        check=False,
    )
    if run.returncode not in (0, 1, 3) or not run.stdout:
        raise SystemExit(f"{file.name} failed: {run.stderr.decode()}")
    report = json.loads(run.stdout)
    if report["status"] not in allowed:
        raise SystemExit(f"unexpected {report['status']} in {file.name}")
    return report


def main():
    directory = ROOT / "scenarios"
    plans, exact = {}, {}
    for file in sorted(directory.glob("*.txt")):
        horizon = 10 if file.stem == "junction" else 64
        plans[file.stem] = solve(
            file, horizon, "--priorities", allowed=("scheduled", "priority_exhausted")
        )
        exact[file.stem] = solve(file, horizon, "--cbs", allowed=("optimal",))
    limits = {
        "time": solve(
            directory / "pocket.txt", 4, "--cbs", allowed=("horizon_exhausted",)
        ),
        "nodes": solve(
            directory / "pocket.txt", 12, "--cbs", "1", allowed=("node_limit",)
        ),
    }
    content = "".join(
        f"const {name} = {json.dumps(value, indent=2)};\n"
        for name, value in (("plans", plans), ("exact", exact), ("limits", limits))
    )
    path = ROOT / "docs" / "plans.js"
    if "--check" in sys.argv:
        if path.read_text() != content:
            raise SystemExit("run make replay-data to update the fixtures")
    else:
        path.write_text(content)


if __name__ == "__main__":
    main()

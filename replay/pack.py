"""Bundle deterministic C++ outputs for an offline browser, without fetch()."""

from pathlib import Path
import json
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def main():
    plans = {}
    for file in sorted((ROOT / "scenarios").glob("*.txt")):
        output = subprocess.check_output(
            [ROOT / "dispatch", "64"], input=file.read_bytes()
        )
        plans[file.stem] = json.loads(output)
    content = "const plans = " + json.dumps(plans, indent=2) + ";\n"
    path = ROOT / "replay" / "plans.js"
    if "--check" in sys.argv:
        if path.read_text() != content:
            raise SystemExit("run make replay-data to update the fixtures")
    else:
        path.write_text(content)


if __name__ == "__main__":
    main()

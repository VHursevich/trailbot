"""Enumerate joint states, including the decision to park permanently."""

import json
import random
import subprocess
import sys
import unittest
from itertools import combinations, pairwise, permutations, product
from pathlib import Path

from verify import pos

ROOT = Path(__file__).resolve().parents[1]


def run(rows, horizon, *mode):
    job = subprocess.run(
        [ROOT / "dispatch", str(horizon), *map(str, mode)],
        input="\n".join(rows),
        capture_output=True,
        text=True,
        check=False,
    )
    if job.returncode == 2:
        if job.stdout or not job.stderr:
            raise AssertionError("invalid input should only produce a diagnostic")
        return {"status": "invalid"}
    result = json.loads(job.stdout)
    expected = {
        "optimal": 0,
        "scheduled": 0,
        "horizon_exhausted": 1,
        "priority_exhausted": 1,
        "node_limit": 3,
    }
    if expected[result["status"]] != job.returncode:
        raise AssertionError((job.returncode, job.stdout, job.stderr))
    return result


def joint(rows, horizon):
    """Minimum (last arrival, sum of final arrival ticks), independent of CBS.

    A robot visiting its destination may remain active. Only parked robots are
    forced to wait and stop contributing one unit per transition. At each tick
    keep the lowest cost for each (positions, parked flags) state.
    """
    board = "".join(rows)
    width = len(rows[0])
    robots = sorted(c for c in board if c.islower())
    start = tuple(board.index(c) for c in robots)
    goals = tuple(board.index(c.upper()) for c in robots)
    n = len(robots)
    finished = (1 << n) - 1
    neighbors = {
        i: [
            j
            for j, s in enumerate(board)
            if s != "#"
            and abs(i % width - j % width) + abs(i // width - j // width) <= 1
        ]
        for i, c in enumerate(board)
        if c != "#"
    }
    frontier = {(start, 0): 0}
    pairs = list(combinations(range(n), 2))
    successors = {}
    for tick in range(1, horizon + 1):
        layer = {}
        for (positions, parked), old in frontier.items():
            value = old + n - parked.bit_count()
            key = positions, parked
            if key not in successors:
                next_states = []
                options = [
                    (p,) if parked & (1 << i) else neighbors[p]
                    for i, p in enumerate(positions)
                ]
                for after in product(*options):
                    if len(set(after)) != n:
                        continue
                    if any(
                        positions[i] == after[j] and positions[j] == after[i]
                        for i, j in pairs
                    ):
                        continue
                    eligible = (
                        sum(1 << i for i in range(n) if after[i] == goals[i]) & ~parked
                    )
                    subset = eligible
                    while True:
                        next_states.append((after, parked | subset))
                        if not subset:
                            break
                        subset = (subset - 1) & eligible
                successors[key] = next_states
            for state in successors[key]:
                if value < layer.get(state, float("inf")):
                    layer[state] = value
        if (goals, finished) in layer:
            return tick, layer[goals, finished]
        frontier = layer
    return None


def inspect(case, rows, result):
    board = "".join(rows)
    width = len(rows[0])
    paths = result["paths"]
    case.assertEqual(set(paths), {c for c in board if c.islower()})
    case.assertEqual(result["sum"], sum(len(p) - 1 for p in paths.values()))
    case.assertEqual(result["makespan"], max(len(p) - 1 for p in paths.values()))
    case.assertLessEqual(result["makespan"], result["horizon"])
    for robot, path in paths.items():
        case.assertEqual(path[0], board.index(robot))
        case.assertEqual(path[-1], board.index(robot.upper()))
        for i, j in pairwise(path):
            case.assertLessEqual(
                abs(i % width - j % width) + abs(i // width - j // width), 1
            )
            case.assertNotEqual(board[j], "#")
    for first, second in combinations(paths.values(), 2):
        for tick in range(result["horizon"] + 1):
            case.assertNotEqual(pos(first, tick), pos(second, tick))
            case.assertNotEqual(
                (pos(first, tick), pos(first, tick + 1)),
                (pos(second, tick + 1), pos(second, tick)),
            )
    for rule in result.get("constraints", []):
        path = paths[rule["robot"]]
        t = rule["tick"]
        if rule["from"] == rule["to"]:
            case.assertNotEqual(pos(path, t), rule["from"])
        else:
            case.assertNotEqual(
                (pos(path, t), pos(path, t + 1)), (rule["from"], rule["to"])
            )


def scenario(name):
    return (ROOT / "scenarios" / (name + ".txt")).read_text().splitlines()


class ConflictTests(unittest.TestCase):
    def compare(self, rows, horizon):
        target = joint(rows, horizon)
        result = run(rows, horizon, "--cbs", 10000)
        if target is None:
            self.assertEqual(result["status"], "horizon_exhausted", (rows, result))
            self.assertNotIn("paths", result)
        else:
            self.assertEqual(result["status"], "optimal", (rows, result))
            self.assertEqual(
                (result["makespan"], result["sum"]), target, (rows, result)
            )
            inspect(self, rows, result)

    def test_all_two_by_three(self):
        for cells in permutations(range(6), 4):
            board = list("......")
            for k, c in zip(cells, "abAB"):
                board[k] = c
            self.compare(["".join(board[:3]), "".join(board[3:])], 5)

    def test_three_robots_with_obstacles(self):
        rng = random.Random(471)
        for _ in range(35):
            values = list("abcABC.#")
            rng.shuffle(values)
            self.compare(["".join(values[:4]), "".join(values[4:])], rng.randint(3, 5))

    def test_budget_examples(self):
        for index, expected in [(20, (9, 24)), (56, (8, 22))]:
            data = subprocess.check_output(
                [sys.executable, ROOT / "bench" / "sweep.py", "--map", str(index)],
                text=True,
            )
            rows = data.splitlines()
            self.assertEqual(joint(rows, 10), expected)
            self.assertEqual(run(rows, 10, "--cbs", 150)["status"], "node_limit")
            if index == 56:
                result = run(rows, 10, "--cbs", 5000)
                inspect(self, rows, result)
                self.assertEqual((result["makespan"], result["sum"]), expected)
                self.assertEqual(
                    (result["work"]["expanded"], result["work"]["queue_pops"]),
                    (1428, 69163),
                )

    def test_pocket(self):
        for name in ["pocket", "passing", "chokepoint", "crossroads"]:
            rows = scenario(name)
            with self.subTest(name=name):
                self.compare(rows, 9)
        priority = run(scenario("pocket"), 12, "--priorities")
        self.assertEqual(priority["status"], "priority_exhausted")
        self.assertEqual(priority["work"]["orders"], 2)
        bypass = run(scenario("passing"), 12, "--priorities")
        self.assertEqual((bypass["makespan"], bypass["sum"]), (9, 12))
        answer = run(scenario("passing"), 12, "--cbs")
        self.assertEqual((answer["makespan"], answer["sum"]), (5, 9))
        self.assertEqual(answer["first_conflict"][0]["tick"], 1)
        self.assertTrue(any(r["from"] != r["to"] for r in answer["constraints"]))

    def test_limits_are_distinct(self):
        rows = scenario("pocket")
        self.compare(rows, 4)
        one = run(rows, 12, "--cbs", 1)
        self.assertEqual(one["status"], "node_limit")
        self.assertEqual(one["work"]["expanded"], 1)
        self.assertNotIn("paths", one)
        self.assertLessEqual(tuple(one["lower_bound"]), joint(rows, 12))
        for horizon, limit in [(129, 1), (12, 0), (12, 10001), (12, "x")]:
            self.assertEqual(run(rows, horizon, "--cbs", limit)["status"], "invalid")

    def test_parking_after_earlier_goal_visit(self):
        result = run(scenario("chokepoint"), 10, "--cbs")
        inspect(self, scenario("chokepoint"), result)
        self.assertEqual(result["makespan"], 5)
        a = result["paths"]["a"]
        self.assertIn(a[-1], a[:-1])
        self.assertNotEqual(a[-2], a[-1])


if __name__ == "__main__":
    unittest.main()

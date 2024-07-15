"""Independent time-layer BFS and command-line checks for dispatch."""

import json
from pathlib import Path
import random
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[1]


def dispatch(rows, horizon=20, order=None, accepted=(0, 1)):
    args = [str(ROOT / "dispatch"), str(horizon)]
    if order is not None:
        args.append(order)
    p = subprocess.run(args, input="\n".join(rows), capture_output=True, text=True)
    if p.returncode not in accepted:
        raise AssertionError((p.returncode, rows, p.stderr))
    if p.returncode:
        assert not p.stdout
        return None
    return json.loads(p.stdout)


def pos(route, t):
    return route[min(t, len(route) - 1)]


def earliest(rows, id, horizon, paths):
    width = len(rows[0])
    board = "".join(rows)
    goal = board.index(id.upper())
    frontier = {board.index(id)}
    for t in range(horizon + 1):
        if goal in frontier and all(
            pos(p, k) != goal for p in paths for k in range(t, horizon + 1)
        ):
            return t
        next_layer = set()
        for cell in frontier:
            for i, c in enumerate(board):
                if (
                    c == "#"
                    or abs(i % width - cell % width) + abs(i // width - cell // width)
                    > 1
                ):
                    continue
                if any(
                    pos(p, t + 1) == i or (pos(p, t) == i and pos(p, t + 1) == cell)
                    for p in paths
                ):
                    continue
                next_layer.add(i)
        frontier = next_layer
    return None


def validate(case, rows, plan, horizon):
    board = "".join(rows)
    width = len(rows[0])
    older = []
    for id in plan["order"]:
        route = plan["paths"][id]
        case.assertEqual(route[0], board.index(id))
        case.assertEqual(route[-1], board.index(id.upper()))
        case.assertEqual(len(route) - 1, earliest(rows, id, horizon, older))
        for t, (a, b) in enumerate(zip(route, route[1:])):
            case.assertLessEqual(
                abs(a % width - b % width) + abs(a // width - b // width), 1
            )
            case.assertNotEqual(board[b], "#")
        for p in older:
            for t in range(horizon):
                case.assertNotEqual(pos(p, t + 1), pos(route, t + 1))
                case.assertNotEqual(
                    (pos(p, t), pos(p, t + 1)), (pos(route, t + 1), pos(route, t))
                )
        older.append(route)
    case.assertEqual(plan["sum"], sum(len(p) - 1 for p in older))
    case.assertEqual(plan["makespan"], max(len(p) - 1 for p in older))
    case.assertEqual(
        plan["waits"], sum(a == b for p in older for a, b in zip(p, p[1:]))
    )


class FleetTest(unittest.TestCase):
    def scenario(self, name):
        return (ROOT / "scenarios" / (name + ".txt")).read_text().splitlines()

    def test_crossing(self):
        rows = self.scenario("crossroads")
        result = dispatch(rows)
        validate(self, rows, result, 20)
        self.assertEqual((result["makespan"], result["waits"]), (7, 1))
        self.assertIsNone(dispatch(rows, 6))

    def test_priorities(self):
        rows = self.scenario("chokepoint")
        self.assertIsNone(dispatch(rows, order="ab"))
        result = dispatch(rows)
        self.assertEqual(result["order"], "ba")
        validate(self, rows, result, 20)

    def test_no_head_on_swaps(self):
        self.assertIsNone(dispatch(["abBA"]))
        self.assertIsNone(dispatch(["aBbA"]))
        self.assertEqual(dispatch(["abAB"])["makespan"], 2)

    def test_invalid_requests(self):
        for rows, horizon, order in [
            ([], 1, None),
            (["aa.A"], 2, None),
            (["a#B"], 3, None),
            (["aA"], 99999, None),
            (["aAbB"], 5, "aa"),
            (["aA"], "9x", "a"),
        ]:
            dispatch(rows, horizon, order, accepted=(2,))

    def test_random(self):
        rng = random.Random(938)
        checked = 0
        for _ in range(120):
            board = rng.choices(".#", weights=[5, 1], k=20)
            for i, id in zip(rng.sample(range(20), 4), "abAB"):
                board[i] = id
            rows = ["".join(board[j : j + 5]) for j in range(0, 20, 5)]
            result = dispatch(rows, 12, "ab")
            if result:
                validate(self, rows, result, 12)
                checked += 1
        self.assertGreater(checked, 65)


if __name__ == "__main__":
    unittest.main()

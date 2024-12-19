# Trailbot

Two robots want the middle cell on tick 1. Give A priority and B needs a nine-tick detour. Let A wait one tick and both robots can finish in five.

[Compare the plans on one clock](https://vhursevich.github.io/trailbot/#passing) · [Read the search walk-through](https://vhursevich.github.io/trailbot/notes.html)

![Tick 2 in the passing loop. B goes around the outside in the priority plan and uses the pocket in the conflict-based plan.](replay/passing.png)

The replay uses actual C++ planner output. Select a restriction under **Inside the search** to jump to the relevant tick. Try [closing the bypass](https://vhursevich.github.io/trailbot/#pocket). Neither priority order finds a schedule, but conflict-based search still finishes in five ticks. All six scenes work offline by opening [docs/index.html](docs/index.html) in a modern browser.

## Reproduce the comparison

```sh
make dispatch
./dispatch 64 --priorities < scenarios/passing.txt > priority.json
./dispatch 64 --cbs < scenarios/passing.txt > exact.json
./dispatch 10 ba < scenarios/chokepoint.txt > corridor.json
```

Open any successful JSON result in the replay’s local file picker. It checks free cells, move lengths, vertex collisions and head-on swaps. It derives arrival times and waits from the paths. The file stays in the browser.

On a rectangular map use one lowercase start and one matching uppercase parking spot per robot. A period is free space and a hash is a wall. The fleet model uses one cell per robot. Each tick buys one cardinal move or a wait. Following into a vacated cell is allowed. Simultaneous occupancy and swapping cells are forbidden. A robot can visit its goal and leave again before parking permanently.

### Priority planning

[Space-time A*](fleet/plan.hpp) finds the earliest legal final arrival against the routes already booked. Its [reservation table](fleet/reservations.hpp) tracks occupied cells, directed moves and future visits to each destination. Once booked, a route stays fixed within that ordering.

For up to four robots the default tries every priority order. It minimizes the latest arrival among the schedules found, breaking ties by total arrival time, waits and alphabetical order. To choose an order or dispatch more robots, pass each lowercase identifier once. This heuristic can miss feasible or faster solutions.

### Conflict-based search

[The CBS solver](fleet/cbs.hpp) first plans independent routes. For a conflict it branches on which robot must avoid that cell or directed move at that tick, then replans only that robot. Its first conflict-free result minimizes **latest arrival, then sum of final arrival ticks** within the horizon. Wait counts are diagnostic.

```sh
./dispatch 4 --cbs < scenarios/pocket.txt
./dispatch 12 --cbs 1 < scenarios/pocket.txt
./dispatch 12 --cbs 5000 < scenarios/pocket.txt
```

The first command proves the four-tick deadline impossible. The second runs out of search nodes, leaving a lower bound. The third returns an optimal schedule.

| Status | Exit | Interpretation |
| --- | ---: | --- |
| `scheduled` | 0 | Priority planning found a schedule |
| `optimal` | 0 | CBS proved the two arrival criteria |
| `priority_exhausted` | 1 | No tried ordering succeeded |
| `horizon_exhausted` | 1 | No valid schedule exists by the deadline |
| `node_limit` | 3 | CBS stopped with work still in the queue |

Use `--priorities` for JSON on a priority failure. Omitting the flag or specifying an explicit order preserves the original stderr-only failure behavior. Invalid input exits 2.

A path lists zero-based, row-major cell numbers from tick 0 through final arrival. Later ticks repeat the last cell. The `order` field is the priority sequence for the heuristic and alphabetical robot identifiers for CBS. A CBS restriction with equal `from` and `to` cells forbids occupancy at its tick. Distinct cells forbid that directed move from the listed tick to the next.

Both solvers accept up to 128 × 128 cells and four million cell-time pairs including tick 0. Priority planning supports 26 robots and 1–4,096 ticks. CBS supports eight robots, 1–128 ticks and a budget of 1–10,000 high-level nodes, defaulting to 5,000. Search can grow exponentially with conflicts.

## How much work does a proof take?

[The benchmark](bench/sweep.py) generates 120 six-by-four rooms with three robots. Priority planning tries all six orders. Both planners get ten ticks, with CBS capped at 150 nodes. The two solvers return schedules together on 115 maps. In 111 they agree on both arrival costs. In the other four CBS improves the sum while matching the finish.

| A* queue pops on matched maps | Median | 90th percentile | Maximum |
| --- | ---: | ---: | ---: |
| Priority | 96 | 207 | 347 |
| CBS | 21 | 117 | 2,659 |

These are search counts. They omit the high-level queue and collision checks. The matched subset also excludes two CBS budget stops and three proven deadline failures. In [case 56](https://vhursevich.github.io/trailbot/#junction), priority planning succeeds while CBS hits the budget. A separate 5,000-node run takes 1,428 high-level nodes to certify the same objective.

```sh
python3 bench/sweep.py --csv > results.csv
python3 bench/sweep.py --map 56 | ./dispatch 10 --cbs 5000
make test
```

Tests need Make, C++17, Python 3.10+ and Node.js. The [independent oracle](fleet/check_cbs.py) considers simultaneous joint moves and explicit parking decisions. It checks all 360 placements of two robots on a 2 × 3 board, 35 generated three-robot boards and selected examples. A separate time-layer BFS checks priority planning on 120 generated worlds.

After changing a scenario or planner, run `make replay-data benchmark` to update the static outputs. The optional [browser checks](replay/browser_test.py) use Playwright for Python with Chromium. Run `python3 replay/browser_test.py` after building `dispatch`, or supply `--browser` with a Chromium executable path.

## A single robot with a physical footprint

In [hangar.txt](hangar.txt) the first wall has a one-cell opening. A point robot slips through in 54 moves. A 3 × 3 robot needs to go around the bottom and takes 68.

[Open the route replay](route.svg) or build both paths below. The orange outline shows the full area occupied by the robot at each step.

### Compare two footprints

With Make and a C++17 compiler

```sh
make
./trailbot 0 < hangar.txt > point.svg
./trailbot 1 < hangar.txt > wide.svg
make test
```

Open the SVGs in a browser to replay the routes. The mint line traces the robot center, the orange square shows its footprint, and the lighter blue tiles mark obstacles. The surrounding buffer excludes centers that would put part of the robot inside a wall or outside the map.

| Radius | Footprint | Moves on the example |
| ---: | :---: | ---: |
| 0 | 1 × 1 | 54 |
| 1 | 3 × 3 | 68 |

### Sketch your own world

Use a rectangle of up to 500 × 500 cells. Place exactly one start `S` and goal `G`, then fill in obstacles `#` and free space `.`. Run with radius 0 for this tiny map.

```text
S..#...
.#.#.#.
.#...#G
```

A summed-area table counts obstacles in each square footprint. A* then searches the remaining centers with four equal-cost moves and a Manhattan heuristic. The executable sends the move count to stderr and exits with 1 for an impossible route or 2 for invalid input.

The tests compare 750 planning cases with a separate breadth-first search that checks each part of the footprint directly. This is a grid simulation. Turns are instantaneous and the model assumes perfect localization and static obstacles.

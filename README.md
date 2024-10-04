# Trailbot

Two robots reach the same intersection on tick 3. Which one should wait?
In [the crossing](scenarios/crossroads.txt), either robot can yield. In [the narrow corridor](scenarios/chokepoint.txt), choosing A first strands B behind a parked robot.

[Open the dispatch replay](https://vhursevich.github.io/trailbot/) or download this repository and open [docs/index.html](docs/index.html) locally in a modern browser. Pick **Blocked goal** and step through ticks 2–4. A reaches its parking spot, backs up to let B pass, then parks for good. All three examples work offline.

![Depot replay at tick 16. C follows A while B heads toward the lower exit.](replay/depot.png)

## Dispatch a fleet

```sh
make dispatch
./dispatch 64 < scenarios/depot.txt > depot.json
./dispatch 10 ba < scenarios/chokepoint.txt > corridor.json
```

Open the JSON file from the replay's file picker. The replay validates moves, collisions and map boundaries before switching to the new schedule. Each path is a list of zero-based cell numbers in row-major order, starting at tick 0. Its final cell stays occupied.

Use one lowercase start and one matching uppercase parking spot per robot. A period is free space and a hash is a wall. Each robot occupies one cell. A tick buys one cardinal move or a wait. Robots may follow into vacated cells, but swapping cells in a single tick is forbidden.

The first argument limits the number of ticks. For up to four robots, the planner tries every priority order and minimizes the final arrival time, breaking ties by total arrival time, waits and alphabetical order. To force a priority order or dispatch more robots, pass every lowercase identifier once as the second argument.

[Space-time A*](fleet/plan.hpp) plans an earliest arrival against the routes already booked. Its [reservation table](fleet/reservations.hpp) tracks occupied cells, directed moves and future visits to each destination. A lower-priority robot may touch its destination before it's safe to park. Once booked, a route never changes within that ordering. This heuristic can miss feasible schedules and makes no global optimality guarantee.

- Maximum input is 128 × 128 cells, 26 robots, 1–4096 ticks and 4 million cell-time pairs including tick 0.
- Exit 1 means no schedule was found for this horizon and priority search. Exit 2 means invalid input.
- Run `make replay-data` after changing the example maps. `make test` checks the saved schedules, 120 generated two-robot worlds and the single-robot planner. It needs Python 3 and Node.js in addition to Make and C++17.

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

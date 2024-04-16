# Trailbot

A point robot can take the shortcut through the first wall. What happens when its chassis is three cells wide?

![Route around obstacles with a moving square footprint and shaded clearance cells](route.svg)

## Run both robots

With Make and a C++17 compiler:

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

## Sketch your own world

Use a rectangle of up to 500 × 500 cells. Place exactly one start `S` and goal `G`, then fill in obstacles `#` and free space `.`. Run with radius 0 for this tiny map.

```text
S..#...
.#.#.#.
.#...#G
```

A summed-area table counts obstacles in each square footprint. A* then searches the remaining centers with four equal-cost moves and a Manhattan heuristic. The executable sends the move count to stderr and exits with 1 for an impossible route or 2 for invalid input.

The tests compare 750 planning cases with a separate breadth-first search that checks each part of the footprint directly. This is a grid simulation. Turns are instantaneous and the model assumes perfect localization and static obstacles.

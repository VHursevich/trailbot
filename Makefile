CXXFLAGS = -std=c++17 -O2 -Wall -Wextra -pedantic
trailbot: main.cpp planner.hpp
	$(CXX) $(CXXFLAGS) main.cpp -o $@
tests: tests.cpp planner.hpp
	$(CXX) $(CXXFLAGS) tests.cpp -o $@
.PHONY: test
test: tests
	./tests

dispatch: fleet/export.cpp fleet/cbs.hpp fleet/world.hpp fleet/plan.hpp fleet/reservations.hpp
	$(CXX) $(CXXFLAGS) fleet/export.cpp -o $@

.PHONY: fleet-check
fleet-check: dispatch
	python3 fleet/verify.py
	python3 fleet/check_cbs.py

test: fleet-check

.PHONY: replay-data check-replay
replay-data: dispatch
	python3 replay/pack.py
check-replay: dispatch
	python3 replay/pack.py --check
	node --check docs/replay.js

test: check-replay

.PHONY: benchmark check-benchmark
benchmark: dispatch
	python3 bench/sweep.py --write
check-benchmark: dispatch
	python3 bench/sweep.py --check
	python3 bench/sweep.py --map 56 | cmp scenarios/junction.txt -
	node --check docs/notes.js

test: check-benchmark

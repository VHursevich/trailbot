CXXFLAGS = -std=c++17 -O2 -Wall -Wextra -pedantic
trailbot: main.cpp planner.hpp
	$(CXX) $(CXXFLAGS) main.cpp -o $@
tests: tests.cpp planner.hpp
	$(CXX) $(CXXFLAGS) tests.cpp -o $@
.PHONY: test
test: tests
	./tests

#include "plan.hpp"
#include <charconv>
#include <iostream>
#include <string_view>

void write_json(const fleet::World &map, const fleet::Schedule &plan) {
  // The alphabet is restricted by World: no user text needs JSON escaping.
  std::cout << "{\n  \"rows\": [";
  for (size_t y = 0; y < map.rows.size(); ++y) {
    if (y)
      std::cout << ',';
    std::cout << '\n' << "    \"" << map.rows[y] << '"';
  }
  std::cout << "\n  ],\n  \"order\": \"" << plan.order
            << "\",\n  \"makespan\": " << plan.makespan
            << ",\n  \"sum\": " << plan.sum << ",\n  \"waits\": " << plan.waits
            << ",\n  \"paths\": {";
  bool first = true;
  for (const auto &[id, path] : plan.paths) {
    if (!first)
      std::cout << ',';
    first = false;
    std::cout << "\n    \"" << id << "\": [";
    for (size_t i = 0; i < path.size(); ++i) {
      if (i)
        std::cout << ',';
      std::cout << path[i];
    }
    std::cout << ']';
  }
  std::cout << "\n  }\n}\n";
}
int main(int argc, char **argv) {
  try {
    if (argc < 2 || argc > 3)
      throw std::invalid_argument(
          "usage: dispatch HORIZON [ORDER] < world.txt");
    std::string_view s = argv[1];
    int horizon;
    auto parsed = std::from_chars(s.data(), s.data() + s.size(), horizon);
    if (parsed.ec != std::errc{} || parsed.ptr != s.data() + s.size())
      throw std::invalid_argument("invalid horizon");
    fleet::World world(std::cin);
    auto plan = argc == 3 ? fleet::dispatch(world, argv[2], horizon)
                          : fleet::best_order(world, horizon);
    if (plan.paths.empty()) {
      std::cerr << "No schedule with this priority search and time limit\n";
      return 1;
    }
    write_json(world, plan);
    return std::cout ? 0 : 1;
  } catch (const std::exception &e) {
    std::cerr << e.what() << "\n";
    return 2;
  }
}

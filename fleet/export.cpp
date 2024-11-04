#include "cbs.hpp"
#include <charconv>
#include <iostream>
#include <string_view>

void write_rule(const fleet::Ban &ban) {
  std::cout << "{\"robot\":\"" << ban.robot << "\",\"tick\":" << ban.tick
            << ",\"from\":" << ban.from << ",\"to\":" << ban.to << "}";
}

void write_json(const fleet::World &map, const fleet::Result &result,
                const fleet::Work &work, int horizon, bool cbs, int limit) {
  // The alphabet is restricted by World: no user text needs JSON escaping.
  const auto &plan = result.plan;
  std::cout << "{\n  \"rows\": [";
  for (size_t y = 0; y < map.rows.size(); ++y) {
    if (y)
      std::cout << ',';
    std::cout << '\n' << "    \"" << map.rows[y] << '"';
  }
  std::cout << "\n  ],\n  \"solver\": \"" << (cbs ? "cbs" : "priority")
            << "\",\n  \"horizon\": " << horizon << ",\n  \"status\": \""
            << result.status
            << "\",\n  \"work\": {\"searches\":" << work.searches
            << ",\"queue_pops\":" << work.queue_pops
            << ",\"orders\":" << work.orders
            << ",\"expanded\":" << work.expanded << "}";
  if (cbs) {
    std::cout << ",\n  \"node_limit\": " << limit;
    if (result.first) {
      std::cout << ",\n  \"first_conflict\": [";
      write_rule(result.first->first);
      std::cout << ',';
      write_rule(result.first->second);
      std::cout << ']';
    }
    if (result.bound)
      std::cout << ",\n  \"lower_bound\": [" << result.bound->first << ','
                << result.bound->second << ']';
    if (!plan.paths.empty()) {
      std::cout << ",\n  \"constraints\": [";
      for (size_t i = 0; i < result.rules.size(); ++i) {
        if (i)
          std::cout << ',';
        write_rule(result.rules[i]);
      }
      std::cout << ']';
    }
  }
  if (plan.paths.empty()) {
    std::cout << "\n}\n";
    return;
  }
  std::cout << ",\n  \"order\": \"" << plan.order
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

int positive(std::string_view s) {
  int value;
  auto parsed = std::from_chars(s.data(), s.data() + s.size(), value);
  if (parsed.ec != std::errc{} || parsed.ptr != s.data() + s.size() ||
      value < 1)
    throw std::invalid_argument("expected positive integer");
  return value;
}

int main(int argc, char **argv) {
  try {
    std::string flag = argc >= 3 ? argv[2] : "";
    bool exact = flag == "--cbs";
    if (argc < 2 || argc > (exact ? 4 : 3))
      throw std::invalid_argument("usage: dispatch HORIZON [ORDER | "
                                  "--priorities | --cbs [NODES]] < world.txt");
    int horizon = positive(argv[1]);
    int limit = argc == 4 ? positive(argv[3]) : 5000;
    fleet::World world(std::cin);
    fleet::Work work;
    fleet::Result result;
    if (exact) {
      result = fleet::cbs(world, horizon, limit, work);
    } else {
      bool automatic = argc == 2 || flag == "--priorities";
      result.plan = automatic ? fleet::best_order(world, horizon, work)
                              : fleet::dispatch(world, flag, horizon, work);
      result.status =
          result.plan.paths.empty() ? "priority_exhausted" : "scheduled";
      if (result.plan.paths.empty() && flag != "--priorities") {
        std::cerr << "No schedule with this priority search and time limit\n";
        return 1;
      }
    }
    write_json(world, result, work, horizon, exact, limit);
    if (!std::cout)
      return 1;
    if (result.status == "node_limit")
      return 3;
    return result.plan.paths.empty() ? 1 : 0;
  } catch (const std::exception &e) {
    std::cerr << e.what() << "\n";
    return 2;
  }
}

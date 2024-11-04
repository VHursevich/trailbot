#pragma once
#include "reservations.hpp"
#include "world.hpp"
#include <cstdint>
#include <functional>
#include <queue>
#include <tuple>

namespace fleet {
struct Work {
  std::uint64_t searches = 0, queue_pops = 0;
  int orders = 0, expanded = 0;
};

struct Schedule {
  std::string order;
  std::map<char, Route> paths;
  int makespan = 0, sum = 0, waits = 0;
  void measure() {
    makespan = sum = waits = 0;
    for (const auto &item : paths) {
      const auto &path = item.second;
      int finish = int(path.size()) - 1;
      makespan = std::max(makespan, finish);
      sum += finish;
      for (int t = 1; t <= finish; ++t)
        waits += path[t - 1] == path[t];
    }
  }
  auto objective() const {
    return std::make_tuple(makespan, sum, waits, order);
  }
};

inline void check_size(const World &world, int horizon) {
  if (horizon < 1 || horizon > 4096 || world.size() * (horizon + 1) > 4000000)
    throw std::invalid_argument(
        "use 1..4096 ticks and at most four million cell-time pairs");
}

template <class Restrictions>
inline Route find_route(const World &world, int start, int goal, int horizon,
                        const Restrictions &reserved, Work &work) {
  ++work.searches;
  check_size(world, horizon);
  if (!reserved.free(start, 0))
    return {};
  const int count = world.size();
  // Every path to (cell,tick) has the same cost, so the first predecessor wins.
  std::vector<int> parent(count * (horizon + 1), -1);
  using Entry = std::array<int, 3>;
  std::priority_queue<Entry, std::vector<Entry>, std::greater<Entry>> queue;
  parent[start] = start;
  int h = world.distance(start, goal);
  queue.push({h, h, start});
  while (!queue.empty()) {
    ++work.queue_pops;
    int state = queue.top()[2];
    queue.pop();
    int cell = state % count, tick = state / count;
    if (cell == goal && reserved.can_finish(goal, tick)) {
      Route path;
      for (;; state = parent[state]) {
        path.push_back(state % count);
        if (state == start)
          break;
      }
      std::reverse(path.begin(), path.end());
      return path;
    }
    if (tick == horizon)
      continue;
    for (int next : world.next(cell)) {
      if (!world.free(next))
        continue;
      int key = (tick + 1) * count + next;
      if (parent[key] != -1 || !reserved.available(cell, next, tick))
        continue;
      int remaining = world.distance(next, goal);
      int bound = tick + 1 + remaining;
      if (bound > horizon)
        continue;
      parent[key] = state;
      queue.push({bound, remaining, key});
    }
  }
  return {};
}

inline Schedule dispatch(const World &world, const std::string &order,
                         int horizon, Work &work) {
  check_size(world, horizon);
  ++work.orders;
  std::string ids = order;
  std::sort(ids.begin(), ids.end());
  if (ids != world.names)
    throw std::invalid_argument("order must contain each robot exactly once");
  Schedule out;
  out.order = order;
  Reservations booked(horizon);
  for (char name : order) {
    auto path = find_route(world, world.starts.at(name), world.goals.at(name),
                           horizon, booked, work);
    if (path.empty())
      return {};
    booked.add(path);
    out.paths.emplace(name, std::move(path));
  }
  out.measure();
  return out;
}

inline Schedule best_order(const World &world, int horizon, Work &work) {
  if (world.names.size() > 4)
    throw std::invalid_argument("specify an order for more than four robots");
  std::string order = world.names;
  Schedule best;
  do {
    auto plan = dispatch(world, order, horizon, work);
    if (!plan.paths.empty() &&
        (best.paths.empty() || plan.objective() < best.objective()))
      best = std::move(plan);
  } while (std::next_permutation(order.begin(), order.end()));
  return best;
}
} // namespace fleet

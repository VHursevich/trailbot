#pragma once
#include <algorithm>
#include <stdexcept>
#include <unordered_map>
#include <vector>
namespace fleet {
using Route = std::vector<int>;
inline int at(const Route &path, int tick) {
  return path.at(std::min<int>(tick, int(path.size()) - 1));
}
// Each prior robot waits at its final cell forever. The last-use table
// prevents committing to a destination that a prior route still needs.
class Reservations {
  int limit;
  std::vector<std::unordered_map<int, int>> move_to;
  std::unordered_map<int, int> last_visit;

public:
  explicit Reservations(int horizon) : limit(horizon), move_to(horizon + 1) {}
  bool can_finish(int goal, int tick) const {
    auto it = last_visit.find(goal);
    return it == last_visit.end() || tick > it->second;
  }
  bool free(int cell, int tick) const { return !move_to.at(tick).count(cell); }
  bool available(int a, int b, int tick) const {
    if (!free(b, tick + 1))
      return false;
    auto it = move_to[tick].find(b);
    return it == move_to[tick].end() || it->second != a;
  }
  void add(const Route &path) {
    if (path.empty() || int(path.size()) > limit + 1)
      throw std::invalid_argument("bad reservation");
    for (int tick = 0; tick <= limit; ++tick) {
      int a = at(path, tick), b = at(path, tick + 1);
      move_to[tick].emplace(a, b);
      last_visit[a] = std::max(last_visit[a], tick);
    }
  }
};
} // namespace fleet

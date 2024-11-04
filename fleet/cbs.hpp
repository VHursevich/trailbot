#pragma once
#include "plan.hpp"
#include <optional>
#include <set>

namespace fleet {
struct Ban {
  char robot;
  int tick, from, to;
  // Equal endpoints denote a forbidden cell at tick. Other entries
  // forbid the directed traversal from tick to tick+1.
  bool vertex() const { return from == to; }
};
struct Split {
  Ban first, second;
};
struct Branch {
  int parent;
  Ban rule;
};

// A node only stores a pointer (integer index) into a persistent rule tree.
// Reconstruct the active constraints for the one robot being replanned.
class Restrictions {
  std::set<std::pair<int, int>> vertices;
  std::set<std::tuple<int, int, int>> edges;
  int last_goal = -1;

public:
  Restrictions(const std::vector<Branch> &tree, int head, char id, int goal) {
    for (int i = head; i >= 0; i = tree.at(i).parent) {
      auto ban = tree[i].rule;
      if (ban.robot != id)
        continue;
      if (ban.vertex()) {
        vertices.emplace(ban.tick, ban.from);
        if (ban.from == goal)
          last_goal = std::max(last_goal, ban.tick);
      } else {
        edges.emplace(ban.tick, ban.from, ban.to);
      }
    }
  }
  bool free(int cell, int tick) const {
    return vertices.count({tick, cell}) == 0;
  }
  bool available(int a, int b, int tick) const {
    return free(b, tick + 1) && edges.count({tick, a, b}) == 0;
  }
  bool can_finish(int, int tick) const { return tick > last_goal; }
};

inline std::optional<Split> conflict(const Schedule &plan) {
  for (int t = 0; t <= plan.makespan; ++t) {
    for (auto i = plan.paths.begin(); i != plan.paths.end(); ++i) {
      int a = at(i->second, t), next_a = at(i->second, t + 1);
      for (auto j = std::next(i); j != plan.paths.end(); ++j) {
        int b = at(j->second, t), next_b = at(j->second, t + 1);
        if (a == b)
          return Split{{i->first, t, a, a}, {j->first, t, b, b}};
        if (a == next_b && b == next_a)
          return Split{{i->first, t, a, next_a}, {j->first, t, b, next_b}};
      }
    }
  }
  return std::nullopt;
}

struct Result {
  Schedule plan;
  std::string status;
  std::vector<Ban> rules;
  std::optional<std::pair<int, int>> bound;
  std::optional<Split> first;
};

inline Result cbs(const World &world, int horizon, int limit, Work &work) {
  check_size(world, horizon);
  if (world.names.size() > 8 || horizon > 128 || limit < 1 || limit > 10000)
    throw std::invalid_argument(
        "CBS supports up to 8 robots, 128 ticks and 1..10000 nodes");
  Result out;
  out.status = "horizon_exhausted";
  std::vector<Branch> branches;
  auto route = [&](char id, int head) {
    int goal = world.goals.at(id);
    return find_route(world, world.starts.at(id), goal, horizon,
                      Restrictions(branches, head, id, goal), work);
  };
  Schedule initial;
  initial.order = world.names;
  for (char id : world.names) {
    auto path = route(id, -1);
    if (path.empty())
      return out;
    initial.paths.emplace(id, std::move(path));
  }
  initial.measure();
  // Each robot has its earliest legal final arrival under this branch.
  // Both the maximum and sum can only increase as constraints are added.
  using Key = std::tuple<int, int, int>;
  std::map<Key, Schedule> open;
  open.emplace(Key{initial.makespan, initial.sum, -1}, std::move(initial));
  while (!open.empty()) {
    auto [finish, total, head] = open.begin()->first;
    if (work.expanded >= limit) {
      out.status = "node_limit";
      out.bound = std::make_pair(finish, total);
      return out;
    }
    ++work.expanded;
    auto node = open.extract(open.begin());
    const Schedule &current = node.mapped();
    auto split = conflict(current);
    if (head < 0)
      out.first = split;
    if (!split) {
      out.status = "optimal";
      out.plan = std::move(node.mapped());
      for (int i = head; i >= 0; i = branches[i].parent)
        out.rules.push_back(branches[i].rule);
      std::reverse(out.rules.begin(), out.rules.end());
      return out;
    }
    for (const Ban &ban : {split->first, split->second}) {
      int child = int(branches.size());
      branches.push_back({head, ban});
      auto path = route(ban.robot, child);
      if (path.empty())
        continue;
      Schedule revised = current;
      revised.paths.at(ban.robot) = std::move(path);
      revised.measure();
      open.emplace(Key{revised.makespan, revised.sum, child},
                   std::move(revised));
    }
  }
  return out;
}
} // namespace fleet

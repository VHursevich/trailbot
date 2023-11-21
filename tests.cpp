#include "planner.hpp"
#include <cassert>
#include <random>
#include <sstream>
Grid parse(std::string text) {
  std::istringstream file(text);
  return Grid(file);
}

// A separate breadth-first search with explicit footprint checks is the oracle.
int bfs(const Grid &g, int r) {
  auto free_at = [&](int x, int y) {
    for (int j = y - r; j <= y + r; ++j)
      for (int i = x - r; i <= x + r; ++i)
        if (i < 0 || j < 0 || i >= g.w || j >= g.h || g.rows[j][i] == '#')
          return false;
    return true;
  };
  if (!free_at(g.start % g.w, g.start / g.w))
    return 0;
  std::vector<int> distance(g.w * g.h);
  std::queue<int> q;
  q.push(g.start);
  distance[g.start] = 1;
  while (!q.empty()) {
    int v = q.front();
    q.pop();
    for (int dx = -1; dx <= 1; ++dx)
      for (int dy = -1; dy <= 1; ++dy) {
        int x = v % g.w + dx, y = v / g.w + dy;
        if (std::abs(dx) + std::abs(dy) != 1 || !free_at(x, y))
          continue;
        int n = y * g.w + x;
        if (distance[n])
          continue;
        distance[n] = distance[v] + 1;
        q.push(n);
      }
  }
  return distance[g.goal];
}
int main() {
  assert(plan(parse("S#G"), 0).empty());
  assert(plan(parse("S.G"), 0).size() == 3);
  assert(plan(parse("S.G"), 1).empty());
  for (auto invalid : {"S", "S..\n.G", "SSG", "S?G"}) {
    try {
      parse(invalid);
      assert(false);
    } catch (const std::invalid_argument &) {
    }
  }
  std::mt19937 rng(31);
  for (int t = 0; t < 250; ++t) {
    std::string data;
    for (int y = 0; y < 14; ++y) {
      for (int x = 0; x < 17; ++x)
        data += rng() % 100 < 8 ? '#' : '.';
      data += '\n';
    }
    data[38] = 'S';
    data[212] = 'G';
    Grid g = parse(data);
    for (int r : {0, 1, 2}) {
      auto path = plan(g, r);
      assert(int(path.size()) == bfs(g, r));
      auto mask = g.blocked(r);
      for (size_t i = 0; i < path.size(); ++i) {
        assert(!mask[path[i]]);
        if (i)
          assert(std::abs(path[i] % g.w - path[i - 1] % g.w) +
                     std::abs(path[i] / g.w - path[i - 1] / g.w) ==
                 1);
      }
    }
  }
}

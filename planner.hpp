#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <istream>
#include <queue>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

struct Grid {
  int w = 0, h = 0, start = -1, goal = -1;
  std::vector<std::string> rows;
  explicit Grid(std::istream &input) {
    std::string row;
    while (std::getline(input, row)) {
      if (!row.empty() && row.back() == '\r')
        row.pop_back();
      if (h == 0)
        w = static_cast<int>(row.size());
      if (!w || w > 500 || h >= 500 || row.size() != static_cast<size_t>(w))
        throw std::invalid_argument("expected a rectangle up to 500 by 500");
      for (int x = 0; x < w; ++x) {
        char c = row[x];
        if (c == 'S' || c == 'G') {
          int &id = c == 'S' ? start : goal;
          if (id != -1)
            throw std::invalid_argument("duplicate endpoint");
          id = h * w + x;
        } else if (c != '#' && c != '.')
          throw std::invalid_argument("unknown cell");
      }
      rows.push_back(row);
      ++h;
    }
    if (start < 0 || goal < 0)
      throw std::invalid_argument("need S and G");
  }
  // A summed-area table makes each square footprint query constant time.
  std::vector<bool> blocked(int radius) const {
    if (radius < 0 || radius > 500)
      throw std::invalid_argument("invalid radius");
    std::vector<std::vector<int>> sum(h + 1, std::vector<int>(w + 1));
    for (int y = 0; y < h; ++y)
      for (int x = 0; x < w; ++x)
        sum[y + 1][x + 1] =
            sum[y + 1][x] + sum[y][x + 1] - sum[y][x] + (rows[y][x] == '#');
    std::vector<bool> mask(w * h, true);
    for (int y = radius; y < h - radius; ++y)
      for (int x = radius; x < w - radius; ++x) {
        int a = x - radius, b = y - radius, c = x + radius + 1,
            d = y + radius + 1;
        mask[y * w + x] = sum[d][c] - sum[d][a] - sum[b][c] + sum[b][a] > 0;
      }
    return mask;
  }
};

inline std::vector<int> plan(const Grid &g, int radius) {
  auto mask = g.blocked(radius);
  if (mask[g.start] || mask[g.goal])
    return {};
  auto estimate = [&](int i) {
    return std::abs(i % g.w - g.goal % g.w) + std::abs(i / g.w - g.goal / g.w);
  };
  using Entry =
      std::array<int, 3>; // lower bound, remaining distance estimate, cell
  std::priority_queue<Entry, std::vector<Entry>, std::greater<Entry>> open;
  std::vector<int> cost(g.w * g.h, g.w * g.h), prev(g.w * g.h, -1);
  cost[g.start] = 0;
  open.push({estimate(g.start), estimate(g.start), g.start});
  while (!open.empty()) {
    auto [bound, rem, v] = open.top();
    open.pop();
    if (bound - rem != cost[v])
      continue;
    if (v == g.goal) {
      std::vector<int> path;
      for (; v != -1; v = prev[v])
        path.push_back(v);
      std::reverse(path.begin(), path.end());
      return path;
    }
    for (auto [dx, dy] : {std::pair{0, -1}, {0, 1}, {1, 0}, {-1, 0}}) {
      int x = v % g.w + dx, y = v / g.w + dy;
      if (x < 0 || y < 0 || x >= g.w || y >= g.h)
        continue;
      int next = y * g.w + x;
      if (mask[next] || cost[next] <= cost[v] + 1)
        continue;
      prev[next] = v;
      cost[next] = cost[v] + 1;
      open.push({cost[next] + estimate(next), estimate(next), next});
    }
  }
  return {};
}

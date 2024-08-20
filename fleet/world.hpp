#pragma once
#include <algorithm>
#include <array>
#include <cstdlib>
#include <istream>
#include <map>
#include <stdexcept>
#include <string>
#include <vector>

namespace fleet {
struct World {
  std::vector<std::string> rows;
  std::map<char, int> starts, goals;
  std::string names;
  int width = 0;
  explicit World(std::istream &input) {
    std::string row;
    while (std::getline(input, row)) {
      if (!row.empty() && row.back() == '\r')
        row.pop_back();
      if (rows.empty())
        width = int(row.size());
      if (width < 1 || width > 128 || int(row.size()) != width ||
          rows.size() >= 128)
        throw std::invalid_argument(
            "map must be rectangular, up to 128 by 128");
      for (int x = 0; x < width; ++x) {
        int cell = int(rows.size()) * width + x;
        char c = row[x];
        if (c == '.' || c == '#')
          continue;
        if (c >= 'a' && c <= 'z') {
          if (!starts.emplace(c, cell).second)
            throw std::invalid_argument("duplicate start");
        } else if (c >= 'A' && c <= 'Z') {
          if (!goals.emplace(char(c - 'A' + 'a'), cell).second)
            throw std::invalid_argument("duplicate goal");
        } else
          throw std::invalid_argument("unknown symbol in map");
        row[x] = '.';
      }
      rows.push_back(row);
    }
    if (starts.empty() || starts.size() != goals.size())
      throw std::invalid_argument(
          "supply one lowercase start and uppercase goal per robot");
    for (auto [id, cell] : starts) {
      if (!goals.count(id))
        throw std::invalid_argument("missing goal");
      names += id;
    }
  }
  int size() const { return width * int(rows.size()); }
  bool free(int cell) const {
    return cell >= 0 && cell < size() &&
           rows[cell / width][cell % width] != '#';
  }
  int distance(int a, int b) const {
    return std::abs(a / width - b / width) + std::abs(a % width - b % width);
  }
  std::array<int, 5> next(int cell) const {
    return {cell - width, cell + width, cell % width ? cell - 1 : -1,
            cell % width == width - 1 ? -1 : cell + 1, cell};
  }
};
} // namespace fleet

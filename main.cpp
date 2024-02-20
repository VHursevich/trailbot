#include "planner.hpp"
#include <charconv>
#include <iostream>
#include <sstream>
#include <string_view>

void render(const Grid &g, int r, const std::vector<int> &path) {
  auto mask = g.blocked(r);
  std::cout << "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 "
            << g.w * 22 << " " << g.h * 22 << "'>\n"
            << "<rect width='100%' height='100%' fill='#0b1725'/>\n";
  for (int y = 0; y < g.h; ++y)
    for (int x = 0; x < g.w; ++x) {
      bool wall = g.rows[y][x] == '#';
      const char *color = wall                ? "#658bb2"
                          : mask[y * g.w + x] ? "#27394f"
                                              : "#122539";
      std::cout << "<rect x='" << x * 22 + 1 << "' y='" << y * 22 + 1
                << "' width='20' height='20' rx='4' fill='" << color << "'/>\n";
    }
  std::ostringstream d;
  for (int v : path)
    d << (v == g.start ? "M" : "L") << v % g.w * 22 + 11 << " "
      << v / g.w * 22 + 11;
  std::cout << "<path d='" << d.str()
            << "' fill='none' stroke='#69eed2' stroke-width='5' "
               "stroke-linejoin='round'/>\n";
  for (int v : {g.start, g.goal})
    std::cout << "<circle cx='" << v % g.w * 22 + 11 << "' cy='"
              << v / g.w * 22 + 11 << "' r='8' fill='"
              << (v == g.start ? "#69eed2" : "#ffae6e") << "'/>\n";
  int half = 11 + 22 * r;
  std::cout << "<g><rect x='" << -half << "' y='" << -half << "' width='"
            << 2 * half << "' height='" << 2 * half
            << "' rx='6' fill='#ffae6e' fill-opacity='.16' stroke='#ffae6e' "
               "stroke-width='2'/>"
            << "<circle r='6' fill='white'/><animateMotion dur='12s' "
               "repeatCount='indefinite' path='"
            << d.str() << "'/></g></svg>\n";
}
int main(int argc, char **argv) {
  try {
    int r = 0;
    if (argc != 2)
      throw std::invalid_argument("usage: trailbot RADIUS < map.txt");
    std::string_view arg(argv[1]);
    auto end = arg.data() + arg.size();
    auto result = std::from_chars(arg.data(), end, r);
    if (result.ec != std::errc{} || result.ptr != end)
      throw std::invalid_argument("expected an integer radius");
    Grid g(std::cin);
    auto path = plan(g, r);
    if (path.empty()) {
      std::cerr << "No feasible route\n";
      return 1;
    }
    std::cerr << path.size() - 1 << " moves\n";
    render(g, r, path);
  } catch (const std::exception &e) {
    std::cerr << e.what() << "\n";
    return 2;
  }
}

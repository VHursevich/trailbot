const plans = {
  "chokepoint": {
    "rows": [
      "##.##",
      "##.##",
      "##.##",
      "....."
    ],
    "solver": "priority",
    "horizon": 64,
    "status": "scheduled",
    "work": {
      "searches": 4,
      "queue_pops": 196,
      "orders": 2,
      "expanded": 0
    },
    "order": "ba",
    "makespan": 5,
    "sum": 9,
    "waits": 0,
    "paths": {
      "a": [
        15,
        16,
        17,
        16,
        17
      ],
      "b": [
        2,
        7,
        12,
        17,
        18,
        19
      ]
    }
  },
  "crossroads": {
    "rows": [
      "###.###",
      "###.###",
      "###.###",
      ".......",
      "###.###",
      "###.###",
      "###.###"
    ],
    "solver": "priority",
    "horizon": 64,
    "status": "scheduled",
    "work": {
      "searches": 4,
      "queue_pops": 30,
      "orders": 2,
      "expanded": 0
    },
    "order": "ab",
    "makespan": 7,
    "sum": 13,
    "waits": 1,
    "paths": {
      "a": [
        21,
        22,
        23,
        24,
        25,
        26,
        27
      ],
      "b": [
        3,
        10,
        17,
        17,
        24,
        31,
        38,
        45
      ]
    }
  },
  "depot": {
    "rows": [
      "#########################",
      "#.....#.........#.......#",
      "#.....#.........#.......#",
      "#..####..#####..####....#",
      "#..####..#####..####....#",
      "#.......................#",
      "######.###########.######",
      "######.............######",
      "######.###########.######",
      "#.......................#",
      "#..####..#####..####....#",
      "#..####..#####..####....#",
      "#.....#.........#.......#",
      "#.....#.........#.......#",
      "#########################"
    ],
    "solver": "priority",
    "horizon": 64,
    "status": "scheduled",
    "work": {
      "searches": 18,
      "queue_pops": 2464,
      "orders": 6,
      "expanded": 0
    },
    "order": "acb",
    "makespan": 34,
    "sum": 94,
    "waits": 0,
    "paths": {
      "a": [
        26,
        27,
        52,
        77,
        102,
        127,
        128,
        129,
        130,
        131,
        132,
        133,
        134,
        135,
        136,
        137,
        138,
        139,
        140,
        141,
        142,
        143,
        168,
        193,
        218,
        243,
        244,
        245,
        246,
        247,
        248,
        273,
        298,
        323,
        348
      ],
      "b": [
        36,
        61,
        62,
        63,
        64,
        89,
        114,
        139,
        140,
        141,
        142,
        143,
        168,
        193,
        218,
        243,
        242,
        241,
        240,
        239,
        264,
        289,
        314,
        313,
        312,
        311,
        336
      ],
      "c": [
        326,
        301,
        276,
        251,
        226,
        227,
        228,
        229,
        230,
        231,
        206,
        181,
        156,
        131,
        132,
        133,
        134,
        135,
        136,
        137,
        138,
        139,
        140,
        141,
        142,
        143,
        144,
        145,
        120,
        95,
        70,
        45,
        46,
        47,
        48
      ]
    }
  },
  "junction": {
    "rows": [
      ".#....",
      "..#...",
      "......",
      "#.#..."
    ],
    "solver": "priority",
    "horizon": 10,
    "status": "scheduled",
    "work": {
      "searches": 15,
      "queue_pops": 349,
      "orders": 6,
      "expanded": 0
    },
    "order": "cab",
    "makespan": 8,
    "sum": 22,
    "waits": 3,
    "paths": {
      "a": [
        11,
        10,
        9,
        15,
        15,
        16,
        15,
        14,
        13
      ],
      "b": [
        2,
        2,
        3,
        9,
        9,
        10,
        16,
        15,
        14
      ],
      "c": [
        0,
        6,
        7,
        13,
        14,
        15,
        9
      ]
    }
  },
  "passing": {
    "rows": [
      "##.##",
      ".....",
      ".###.",
      "....."
    ],
    "solver": "priority",
    "horizon": 64,
    "status": "scheduled",
    "work": {
      "searches": 4,
      "queue_pops": 36,
      "orders": 2,
      "expanded": 0
    },
    "order": "ab",
    "makespan": 9,
    "sum": 12,
    "waits": 0,
    "paths": {
      "a": [
        6,
        7,
        8,
        9
      ],
      "b": [
        8,
        9,
        14,
        19,
        18,
        17,
        16,
        15,
        10,
        5
      ]
    }
  },
  "pocket": {
    "rows": [
      "##.##",
      "....."
    ],
    "solver": "priority",
    "horizon": 64,
    "status": "priority_exhausted",
    "work": {
      "searches": 4,
      "queue_pops": 16,
      "orders": 2,
      "expanded": 0
    }
  }
};
const exact = {
  "chokepoint": {
    "rows": [
      "##.##",
      "##.##",
      "##.##",
      "....."
    ],
    "solver": "cbs",
    "horizon": 64,
    "status": "optimal",
    "work": {
      "searches": 6,
      "queue_pops": 37,
      "orders": 0,
      "expanded": 3
    },
    "node_limit": 5000,
    "first_conflict": [
      {
        "robot": "a",
        "tick": 3,
        "from": 17,
        "to": 17
      },
      {
        "robot": "b",
        "tick": 3,
        "from": 17,
        "to": 17
      }
    ],
    "constraints": [
      {
        "robot": "a",
        "tick": 3,
        "from": 17,
        "to": 17
      },
      {
        "robot": "a",
        "tick": 2,
        "from": 17,
        "to": 12
      }
    ],
    "order": "ab",
    "makespan": 5,
    "sum": 9,
    "waits": 0,
    "paths": {
      "a": [
        15,
        16,
        17,
        16,
        17
      ],
      "b": [
        2,
        7,
        12,
        17,
        18,
        19
      ]
    }
  },
  "crossroads": {
    "rows": [
      "###.###",
      "###.###",
      "###.###",
      ".......",
      "###.###",
      "###.###",
      "###.###"
    ],
    "solver": "cbs",
    "horizon": 64,
    "status": "optimal",
    "work": {
      "searches": 4,
      "queue_pops": 30,
      "orders": 0,
      "expanded": 2
    },
    "node_limit": 5000,
    "first_conflict": [
      {
        "robot": "a",
        "tick": 3,
        "from": 24,
        "to": 24
      },
      {
        "robot": "b",
        "tick": 3,
        "from": 24,
        "to": 24
      }
    ],
    "constraints": [
      {
        "robot": "a",
        "tick": 3,
        "from": 24,
        "to": 24
      }
    ],
    "order": "ab",
    "makespan": 7,
    "sum": 13,
    "waits": 1,
    "paths": {
      "a": [
        21,
        22,
        23,
        23,
        24,
        25,
        26,
        27
      ],
      "b": [
        3,
        10,
        17,
        24,
        31,
        38,
        45
      ]
    }
  },
  "depot": {
    "rows": [
      "#########################",
      "#.....#.........#.......#",
      "#.....#.........#.......#",
      "#..####..#####..####....#",
      "#..####..#####..####....#",
      "#.......................#",
      "######.###########.######",
      "######.............######",
      "######.###########.######",
      "#.......................#",
      "#..####..#####..####....#",
      "#..####..#####..####....#",
      "#.....#.........#.......#",
      "#.....#.........#.......#",
      "#########################"
    ],
    "solver": "cbs",
    "horizon": 64,
    "status": "optimal",
    "work": {
      "searches": 11,
      "queue_pops": 1100,
      "orders": 0,
      "expanded": 5
    },
    "node_limit": 5000,
    "first_conflict": [
      {
        "robot": "a",
        "tick": 9,
        "from": 131,
        "to": 131
      },
      {
        "robot": "b",
        "tick": 9,
        "from": 131,
        "to": 131
      }
    ],
    "constraints": [
      {
        "robot": "b",
        "tick": 9,
        "from": 131,
        "to": 131
      },
      {
        "robot": "a",
        "tick": 9,
        "from": 131,
        "to": 132
      },
      {
        "robot": "c",
        "tick": 11,
        "from": 181,
        "to": 181
      },
      {
        "robot": "a",
        "tick": 23,
        "from": 193,
        "to": 193
      }
    ],
    "order": "abc",
    "makespan": 34,
    "sum": 91,
    "waits": 1,
    "paths": {
      "a": [
        26,
        27,
        52,
        77,
        102,
        127,
        128,
        129,
        130,
        131,
        156,
        181,
        206,
        231,
        232,
        233,
        234,
        235,
        236,
        237,
        238,
        239,
        240,
        241,
        242,
        243,
        244,
        245,
        246,
        247,
        248,
        273,
        298,
        323,
        348
      ],
      "b": [
        36,
        61,
        60,
        59,
        58,
        83,
        108,
        133,
        133,
        132,
        131,
        156,
        181,
        206,
        231,
        232,
        233,
        258,
        283,
        308,
        309,
        310,
        311,
        336
      ],
      "c": [
        326,
        301,
        276,
        251,
        226,
        227,
        228,
        229,
        230,
        231,
        232,
        233,
        234,
        235,
        236,
        237,
        238,
        239,
        240,
        241,
        242,
        243,
        218,
        193,
        168,
        143,
        144,
        145,
        120,
        95,
        70,
        45,
        46,
        47,
        48
      ]
    }
  },
  "junction": {
    "rows": [
      ".#....",
      "..#...",
      "......",
      "#.#..."
    ],
    "solver": "cbs",
    "horizon": 10,
    "status": "optimal",
    "work": {
      "searches": 2857,
      "queue_pops": 69163,
      "orders": 0,
      "expanded": 1428
    },
    "node_limit": 5000,
    "first_conflict": [
      {
        "robot": "a",
        "tick": 2,
        "from": 9,
        "to": 9
      },
      {
        "robot": "b",
        "tick": 2,
        "from": 9,
        "to": 9
      }
    ],
    "constraints": [
      {
        "robot": "a",
        "tick": 2,
        "from": 9,
        "to": 9
      },
      {
        "robot": "b",
        "tick": 3,
        "from": 15,
        "to": 15
      },
      {
        "robot": "a",
        "tick": 4,
        "from": 14,
        "to": 14
      },
      {
        "robot": "a",
        "tick": 4,
        "from": 15,
        "to": 15
      },
      {
        "robot": "a",
        "tick": 3,
        "from": 15,
        "to": 9
      },
      {
        "robot": "b",
        "tick": 3,
        "from": 9,
        "to": 9
      },
      {
        "robot": "b",
        "tick": 4,
        "from": 9,
        "to": 9
      },
      {
        "robot": "a",
        "tick": 2,
        "from": 10,
        "to": 9
      },
      {
        "robot": "a",
        "tick": 4,
        "from": 16,
        "to": 16
      },
      {
        "robot": "a",
        "tick": 5,
        "from": 15,
        "to": 15
      },
      {
        "robot": "b",
        "tick": 3,
        "from": 10,
        "to": 10
      },
      {
        "robot": "b",
        "tick": 5,
        "from": 9,
        "to": 9
      },
      {
        "robot": "a",
        "tick": 5,
        "from": 9,
        "to": 15
      },
      {
        "robot": "b",
        "tick": 6,
        "from": 15,
        "to": 15
      }
    ],
    "order": "abc",
    "makespan": 8,
    "sum": 22,
    "waits": 3,
    "paths": {
      "a": [
        11,
        10,
        16,
        15,
        21,
        21,
        15,
        14,
        13
      ],
      "b": [
        2,
        2,
        3,
        4,
        10,
        16,
        16,
        15,
        14
      ],
      "c": [
        0,
        6,
        7,
        13,
        14,
        15,
        9
      ]
    }
  },
  "passing": {
    "rows": [
      "##.##",
      ".....",
      ".###.",
      "....."
    ],
    "solver": "cbs",
    "horizon": 64,
    "status": "optimal",
    "work": {
      "searches": 18,
      "queue_pops": 107,
      "orders": 0,
      "expanded": 9
    },
    "node_limit": 5000,
    "first_conflict": [
      {
        "robot": "a",
        "tick": 1,
        "from": 7,
        "to": 7
      },
      {
        "robot": "b",
        "tick": 1,
        "from": 7,
        "to": 7
      }
    ],
    "constraints": [
      {
        "robot": "a",
        "tick": 1,
        "from": 7,
        "to": 7
      },
      {
        "robot": "b",
        "tick": 1,
        "from": 7,
        "to": 6
      },
      {
        "robot": "b",
        "tick": 2,
        "from": 7,
        "to": 7
      }
    ],
    "order": "ab",
    "makespan": 5,
    "sum": 9,
    "waits": 1,
    "paths": {
      "a": [
        6,
        6,
        7,
        8,
        9
      ],
      "b": [
        8,
        7,
        2,
        7,
        6,
        5
      ]
    }
  },
  "pocket": {
    "rows": [
      "##.##",
      "....."
    ],
    "solver": "cbs",
    "horizon": 64,
    "status": "optimal",
    "work": {
      "searches": 18,
      "queue_pops": 107,
      "orders": 0,
      "expanded": 9
    },
    "node_limit": 5000,
    "first_conflict": [
      {
        "robot": "a",
        "tick": 1,
        "from": 7,
        "to": 7
      },
      {
        "robot": "b",
        "tick": 1,
        "from": 7,
        "to": 7
      }
    ],
    "constraints": [
      {
        "robot": "a",
        "tick": 1,
        "from": 7,
        "to": 7
      },
      {
        "robot": "b",
        "tick": 1,
        "from": 7,
        "to": 6
      },
      {
        "robot": "b",
        "tick": 2,
        "from": 7,
        "to": 7
      }
    ],
    "order": "ab",
    "makespan": 5,
    "sum": 9,
    "waits": 1,
    "paths": {
      "a": [
        6,
        6,
        7,
        8,
        9
      ],
      "b": [
        8,
        7,
        2,
        7,
        6,
        5
      ]
    }
  }
};
const limits = {
  "time": {
    "rows": [
      "##.##",
      "....."
    ],
    "solver": "cbs",
    "horizon": 4,
    "status": "horizon_exhausted",
    "work": {
      "searches": 12,
      "queue_pops": 42,
      "orders": 0,
      "expanded": 5
    },
    "node_limit": 5000,
    "first_conflict": [
      {
        "robot": "a",
        "tick": 1,
        "from": 7,
        "to": 7
      },
      {
        "robot": "b",
        "tick": 1,
        "from": 7,
        "to": 7
      }
    ]
  },
  "nodes": {
    "rows": [
      "##.##",
      "....."
    ],
    "solver": "cbs",
    "horizon": 12,
    "status": "node_limit",
    "work": {
      "searches": 4,
      "queue_pops": 18,
      "orders": 0,
      "expanded": 1
    },
    "node_limit": 1,
    "first_conflict": [
      {
        "robot": "a",
        "tick": 1,
        "from": 7,
        "to": 7
      },
      {
        "robot": "b",
        "tick": 1,
        "from": 7,
        "to": 7
      }
    ],
    "lower_bound": [
      4,
      7
    ]
  }
};

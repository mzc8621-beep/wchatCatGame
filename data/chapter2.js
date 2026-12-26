const CHAPTER2 = [
  {
    "id": 51,
    "chapter": 2,
    "name": "大厂第1关：电梯口",
    "rows": 5,
    "cols": 5,
    "walls": [
      [
        2,
        2
      ]
    ],
    "exits": [
      [
        0,
        4
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          4,
          0
        ]
      }
    ],
    "obstacles": 6,
    "elevators": [
      [
        [
          4,
          2
        ],
        [
          0,
          2
        ]
      ]
    ],
    "items": {
      "fish": 0,
      "coffee": 0
    },
    "star3": 2,
    "star2": 1
  },
  {
    "id": 52,
    "chapter": 2,
    "name": "大厂第2关：两边都通",
    "rows": 6,
    "cols": 6,
    "walls": [
      [
        2,
        2
      ],
      [
        3,
        3
      ]
    ],
    "exits": [
      [
        0,
        5
      ],
      [
        5,
        5
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          2,
          0
        ]
      },
      {
        "type": "black",
        "pos": [
          4,
          1
        ]
      }
    ],
    "obstacles": 8,
    "elevators": [
      [
        [
          5,
          0
        ],
        [
          0,
          0
        ]
      ]
    ],
    "items": {
      "fish": 1,
      "coffee": 0
    },
    "star3": 3,
    "star2": 2
  },
  {
    "id": 53,
    "chapter": 2,
    "name": "大厂第3关：工位在挪",
    "rows": 6,
    "cols": 6,
    "walls": [
      [
        1,
        3
      ],
      [
        4,
        3
      ]
    ],
    "exits": [
      [
        0,
        0
      ],
      [
        5,
        5
      ]
    ],
    "cats": [
      {
        "type": "milk",
        "pos": [
          2,
          1
        ]
      },
      {
        "type": "orange",
        "pos": [
          3,
          4
        ]
      }
    ],
    "obstacles": 8,
    "movers": [
      {
        "row": 2,
        "col": 2,
        "dir": "right",
        "min": 2,
        "max": 4
      }
    ],
    "items": {
      "fish": 1,
      "coffee": 0
    },
    "star3": 2,
    "star2": 1
  },
  {
    "id": 54,
    "chapter": 2,
    "name": "大厂第4关：跟着电梯跑",
    "rows": 6,
    "cols": 6,
    "walls": [
      [
        1,
        1
      ],
      [
        1,
        4
      ],
      [
        4,
        2
      ]
    ],
    "exits": [
      [
        0,
        5
      ],
      [
        5,
        0
      ]
    ],
    "cats": [
      {
        "type": "snow",
        "pos": [
          3,
          1
        ]
      },
      {
        "type": "black",
        "pos": [
          3,
          4
        ]
      }
    ],
    "obstacles": 9,
    "elevators": [
      [
        [
          2,
          5
        ],
        [
          5,
          3
        ]
      ]
    ],
    "items": {
      "fish": 1,
      "coffee": 1
    },
    "star3": 2,
    "star2": 1
  },
  {
    "id": 55,
    "chapter": 2,
    "name": "大厂第5关：会议室绕路",
    "rows": 7,
    "cols": 7,
    "walls": [
      [
        2,
        2
      ],
      [
        2,
        3
      ],
      [
        2,
        4
      ],
      [
        4,
        2
      ],
      [
        4,
        4
      ]
    ],
    "exits": [
      [
        0,
        6
      ],
      [
        6,
        0
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          3,
          1
        ]
      },
      {
        "type": "milk",
        "pos": [
          3,
          5
        ]
      },
      {
        "type": "black",
        "pos": [
          5,
          3
        ]
      }
    ],
    "obstacles": 10,
    "movers": [
      {
        "row": 3,
        "col": 3,
        "dir": "down",
        "min": 3,
        "max": 5
      }
    ],
    "items": {
      "fish": 1,
      "coffee": 1
    },
    "star3": 4,
    "star2": 3
  },
  {
    "id": 56,
    "chapter": 2,
    "name": "大厂第6关：双电梯",
    "rows": 7,
    "cols": 7,
    "walls": [
      [
        1,
        3
      ],
      [
        5,
        3
      ],
      [
        3,
        1
      ],
      [
        3,
        5
      ]
    ],
    "exits": [
      [
        0,
        0
      ],
      [
        0,
        6
      ],
      [
        6,
        3
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          2,
          2
        ]
      },
      {
        "type": "black",
        "pos": [
          4,
          4
        ]
      },
      {
        "type": "snow",
        "pos": [
          5,
          1
        ]
      }
    ],
    "obstacles": 11,
    "elevators": [
      [
        [
          6,
          0
        ],
        [
          0,
          3
        ]
      ],
      [
        [
          6,
          6
        ],
        [
          3,
          6
        ]
      ]
    ],
    "items": {
      "fish": 1,
      "coffee": 1
    },
    "star3": 4,
    "star2": 3
  },
  {
    "id": 57,
    "chapter": 2,
    "name": "大厂第7关：工位夹击",
    "rows": 7,
    "cols": 7,
    "walls": [
      [
        0,
        3
      ],
      [
        6,
        3
      ],
      [
        3,
        0
      ]
    ],
    "exits": [
      [
        0,
        6
      ],
      [
        6,
        6
      ],
      [
        3,
        6
      ]
    ],
    "cats": [
      {
        "type": "tiger",
        "pos": [
          3,
          2
        ]
      },
      {
        "type": "snow",
        "pos": [
          4,
          2
        ]
      },
      {
        "type": "orange",
        "pos": [
          2,
          4
        ]
      }
    ],
    "obstacles": 13,
    "movers": [
      {
        "row": 2,
        "col": 3,
        "dir": "right",
        "min": 2,
        "max": 4
      },
      {
        "row": 4,
        "col": 3,
        "dir": "left",
        "min": 2,
        "max": 4
      }
    ],
    "items": {
      "fish": 1,
      "coffee": 1
    },
    "star3": 2,
    "star2": 1
  },
  {
    "id": 58,
    "chapter": 2,
    "name": "大厂第8关：开放工区",
    "rows": 7,
    "cols": 7,
    "walls": [
      [
        1,
        2
      ],
      [
        1,
        4
      ],
      [
        5,
        2
      ],
      [
        5,
        4
      ],
      [
        3,
        3
      ]
    ],
    "exits": [
      [
        0,
        0
      ],
      [
        0,
        6
      ],
      [
        6,
        0
      ],
      [
        6,
        6
      ]
    ],
    "cats": [
      {
        "type": "milk",
        "pos": [
          2,
          3
        ]
      },
      {
        "type": "black",
        "pos": [
          4,
          3
        ]
      },
      {
        "type": "orange",
        "pos": [
          3,
          1
        ]
      },
      {
        "type": "snow",
        "pos": [
          3,
          5
        ]
      }
    ],
    "obstacles": 12,
    "elevators": [
      [
        [
          3,
          0
        ],
        [
          3,
          6
        ]
      ]
    ],
    "items": {
      "fish": 1,
      "coffee": 1
    },
    "star3": 4,
    "star2": 3
  },
  {
    "id": 59,
    "chapter": 2,
    "name": "大厂第9关：下班高峰",
    "rows": 8,
    "cols": 8,
    "walls": [
      [
        2,
        2
      ],
      [
        2,
        5
      ],
      [
        5,
        2
      ],
      [
        5,
        5
      ],
      [
        3,
        3
      ],
      [
        4,
        4
      ]
    ],
    "exits": [
      [
        0,
        3
      ],
      [
        0,
        4
      ],
      [
        7,
        3
      ],
      [
        7,
        4
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          3,
          1
        ]
      },
      {
        "type": "black",
        "pos": [
          4,
          6
        ]
      },
      {
        "type": "milk",
        "pos": [
          1,
          6
        ]
      },
      {
        "type": "tiger",
        "pos": [
          6,
          1
        ]
      }
    ],
    "obstacles": 15,
    "elevators": [
      [
        [
          7,
          0
        ],
        [
          0,
          7
        ]
      ]
    ],
    "movers": [
      {
        "row": 6,
        "col": 4,
        "dir": "left",
        "min": 3,
        "max": 5
      }
    ],
    "items": {
      "fish": 1,
      "coffee": 1
    },
    "star3": 2,
    "star2": 1
  },
  {
    "id": 60,
    "chapter": 2,
    "name": "大厂第10关：主管加班局",
    "rows": 8,
    "cols": 8,
    "walls": [
      [
        1,
        1
      ],
      [
        1,
        6
      ],
      [
        6,
        1
      ],
      [
        6,
        6
      ],
      [
        3,
        2
      ],
      [
        4,
        5
      ]
    ],
    "exits": [
      [
        0,
        0
      ],
      [
        0,
        7
      ],
      [
        7,
        0
      ],
      [
        7,
        7
      ]
    ],
    "cats": [
      {
        "type": "tiger",
        "pos": [
          3,
          4
        ]
      },
      {
        "type": "snow",
        "pos": [
          4,
          3
        ]
      },
      {
        "type": "orange",
        "pos": [
          2,
          4
        ]
      },
      {
        "type": "black",
        "pos": [
          5,
          3
        ]
      },
      {
        "type": "milk",
        "pos": [
          4,
          4
        ]
      }
    ],
    "obstacles": 14,
    "elevators": [
      [
        [
          2,
          0
        ],
        [
          5,
          7
        ]
      ],
      [
        [
          2,
          7
        ],
        [
          5,
          0
        ]
      ]
    ],
    "movers": [
      {
        "row": 3,
        "col": 6,
        "dir": "down",
        "min": 2,
        "max": 5
      }
    ],
    "items": {
      "fish": 1,
      "coffee": 1
    },
    "boss": true,
    "star3": 3,
    "star2": 2
  },
  {
    "id": 61,
    "chapter": 2,
    "name": "大厂第11关：夜班电梯",
    "rows": 7,
    "cols": 7,
    "walls": [
      [
        1,
        2
      ],
      [
        1,
        4
      ],
      [
        5,
        2
      ],
      [
        5,
        4
      ],
      [
        3,
        3
      ]
    ],
    "exits": [
      [
        0,
        0
      ],
      [
        0,
        6
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          3,
          1
        ]
      },
      {
        "type": "black",
        "pos": [
          4,
          3
        ]
      },
      {
        "type": "milk",
        "pos": [
          3,
          5
        ]
      }
    ],
    "obstacles": 12,
    "items": {
      "fish": 1,
      "coffee": 1
    },
    "boss": false,
    "elevators": [
      [
        [
          6,
          3
        ],
        [
          2,
          6
        ]
      ]
    ],
    "star3": 6,
    "star2": 5
  },
  {
    "id": 62,
    "chapter": 2,
    "name": "大厂第12关：工位回流",
    "rows": 7,
    "cols": 7,
    "walls": [
      [
        2,
        2
      ],
      [
        2,
        3
      ],
      [
        2,
        4
      ],
      [
        4,
        2
      ],
      [
        4,
        4
      ]
    ],
    "exits": [
      [
        0,
        6
      ],
      [
        6,
        0
      ]
    ],
    "cats": [
      {
        "type": "snow",
        "pos": [
          3,
          1
        ]
      },
      {
        "type": "black",
        "pos": [
          5,
          3
        ]
      },
      {
        "type": "orange",
        "pos": [
          3,
          5
        ]
      }
    ],
    "obstacles": 12,
    "items": {
      "fish": 1,
      "coffee": 1
    },
    "boss": false,
    "movers": [
      {
        "row": 3,
        "col": 3,
        "dir": "down",
        "min": 3,
        "max": 5
      }
    ],
    "star3": 7,
    "star2": 6
  },
  {
    "id": 63,
    "chapter": 2,
    "name": "大厂第13关：主管巡楼",
    "rows": 7,
    "cols": 7,
    "walls": [
      [
        0,
        3
      ],
      [
        6,
        3
      ],
      [
        3,
        0
      ]
    ],
    "exits": [
      [
        0,
        6
      ],
      [
        6,
        6
      ],
      [
        3,
        6
      ]
    ],
    "cats": [
      {
        "type": "tiger",
        "pos": [
          3,
          2
        ]
      },
      {
        "type": "snow",
        "pos": [
          4,
          2
        ]
      },
      {
        "type": "orange",
        "pos": [
          2,
          4
        ]
      }
    ],
    "obstacles": 13,
    "items": {
      "fish": 1,
      "coffee": 1
    },
    "boss": false,
    "elevators": [
      [
        [
          6,
          0
        ],
        [
          0,
          3
        ]
      ]
    ],
    "star3": 3,
    "star2": 2
  },
  {
    "id": 64,
    "chapter": 2,
    "name": "大厂第14关：双线加班",
    "rows": 7,
    "cols": 7,
    "walls": [
      [
        1,
        2
      ],
      [
        1,
        4
      ],
      [
        5,
        2
      ],
      [
        5,
        4
      ]
    ],
    "exits": [
      [
        0,
        0
      ],
      [
        0,
        6
      ],
      [
        6,
        3
      ]
    ],
    "cats": [
      {
        "type": "milk",
        "pos": [
          2,
          3
        ]
      },
      {
        "type": "black",
        "pos": [
          4,
          3
        ]
      },
      {
        "type": "snow",
        "pos": [
          3,
          1
        ]
      },
      {
        "type": "orange",
        "pos": [
          3,
          5
        ]
      }
    ],
    "obstacles": 12,
    "items": {
      "fish": 1,
      "coffee": 1
    },
    "boss": false,
    "movers": [
      {
        "row": 5,
        "col": 3,
        "dir": "left",
        "min": 2,
        "max": 4
      }
    ],
    "star3": 6,
    "star2": 5
  },
  {
    "id": 65,
    "chapter": 2,
    "name": "大厂第15关：高峰传送",
    "rows": 7,
    "cols": 7,
    "walls": [
      [
        1,
        2
      ],
      [
        1,
        4
      ],
      [
        5,
        2
      ],
      [
        5,
        4
      ],
      [
        3,
        3
      ]
    ],
    "exits": [
      [
        0,
        0
      ],
      [
        0,
        6
      ]
    ],
    "cats": [
      {
        "type": "tiger",
        "pos": [
          3,
          2
        ]
      },
      {
        "type": "milk",
        "pos": [
          2,
          4
        ]
      },
      {
        "type": "black",
        "pos": [
          4,
          3
        ]
      },
      {
        "type": "orange",
        "pos": [
          3,
          5
        ]
      }
    ],
    "obstacles": 10,
    "items": {
      "fish": 1,
      "coffee": 1
    },
    "boss": false,
    "elevators": [
      [
        [
          6,
          3
        ],
        [
          2,
          6
        ]
      ]
    ],
    "star3": 4,
    "star2": 3
  },
  {
    "id": 66,
    "chapter": 2,
    "name": "大厂第16关：文件回流",
    "rows": 7,
    "cols": 7,
    "walls": [
      [
        2,
        2
      ],
      [
        2,
        3
      ],
      [
        2,
        4
      ],
      [
        4,
        2
      ],
      [
        4,
        4
      ]
    ],
    "exits": [
      [
        0,
        6
      ],
      [
        6,
        0
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          3,
          1
        ]
      },
      {
        "type": "black",
        "pos": [
          5,
          3
        ]
      },
      {
        "type": "snow",
        "pos": [
          3,
          5
        ]
      }
    ],
    "obstacles": 12,
    "items": {
      "fish": 1,
      "coffee": 1
    },
    "boss": false,
    "movers": [
      {
        "row": 3,
        "col": 3,
        "dir": "right",
        "min": 2,
        "max": 4
      }
    ],
    "star3": 6,
    "star2": 5
  },
  {
    "id": 67,
    "chapter": 2,
    "name": "大厂第17关：拆箱夜班",
    "rows": 8,
    "cols": 8,
    "walls": [
      [
        2,
        2
      ],
      [
        2,
        5
      ],
      [
        5,
        2
      ],
      [
        5,
        5
      ],
      [
        3,
        3
      ]
    ],
    "exits": [
      [
        0,
        0
      ],
      [
        7,
        7
      ]
    ],
    "cats": [
      {
        "type": "tiger",
        "pos": [
          3,
          4
        ]
      },
      {
        "type": "snow",
        "pos": [
          4,
          3
        ]
      },
      {
        "type": "milk",
        "pos": [
          2,
          4
        ]
      }
    ],
    "obstacles": 13,
    "items": {
      "fish": 1,
      "coffee": 1
    },
    "boss": false,
    "elevators": [
      [
        [
          7,
          1
        ],
        [
          1,
          7
        ]
      ]
    ],
    "star3": 3,
    "star2": 2
  },
  {
    "id": 68,
    "chapter": 2,
    "name": "大厂第18关：开放工位",
    "rows": 8,
    "cols": 8,
    "walls": [
      [
        1,
        2
      ],
      [
        1,
        5
      ],
      [
        2,
        2
      ],
      [
        2,
        5
      ],
      [
        5,
        2
      ],
      [
        5,
        5
      ],
      [
        6,
        2
      ]
    ],
    "exits": [
      [
        4,
        0
      ],
      [
        4,
        7
      ],
      [
        0,
        4
      ]
    ],
    "cats": [
      {
        "type": "milk",
        "pos": [
          3,
          4
        ]
      },
      {
        "type": "black",
        "pos": [
          4,
          3
        ]
      },
      {
        "type": "orange",
        "pos": [
          2,
          4
        ]
      },
      {
        "type": "snow",
        "pos": [
          5,
          4
        ]
      }
    ],
    "obstacles": 14,
    "items": {
      "fish": 1,
      "coffee": 1
    },
    "boss": false,
    "movers": [
      {
        "row": 6,
        "col": 4,
        "dir": "left",
        "min": 3,
        "max": 5
      }
    ],
    "star3": 3,
    "star2": 2
  },
  {
    "id": 69,
    "chapter": 2,
    "name": "大厂第19关：下班闸机",
    "rows": 8,
    "cols": 8,
    "walls": [
      [
        1,
        2
      ],
      [
        1,
        5
      ],
      [
        2,
        2
      ],
      [
        2,
        5
      ],
      [
        3,
        2
      ],
      [
        5,
        2
      ],
      [
        5,
        5
      ],
      [
        6,
        2
      ],
      [
        6,
        5
      ]
    ],
    "exits": [
      [
        4,
        0
      ],
      [
        4,
        7
      ]
    ],
    "cats": [
      {
        "type": "tiger",
        "pos": [
          1,
          4
        ]
      },
      {
        "type": "orange",
        "pos": [
          1,
          6
        ]
      },
      {
        "type": "black",
        "pos": [
          2,
          1
        ]
      },
      {
        "type": "milk",
        "pos": [
          2,
          3
        ]
      }
    ],
    "obstacles": 12,
    "items": {
      "fish": 1,
      "coffee": 1
    },
    "boss": false,
    "elevators": [
      [
        [
          7,
          0
        ],
        [
          0,
          7
        ]
      ]
    ],
    "star3": 3,
    "star2": 2
  },
  {
    "id": 70,
    "chapter": 2,
    "name": "大厂第20关：主管加班夜",
    "rows": 8,
    "cols": 8,
    "walls": [
      [
        1,
        1
      ],
      [
        1,
        6
      ],
      [
        6,
        1
      ],
      [
        6,
        6
      ],
      [
        3,
        2
      ],
      [
        4,
        5
      ]
    ],
    "exits": [
      [
        0,
        0
      ],
      [
        0,
        7
      ],
      [
        7,
        0
      ],
      [
        7,
        7
      ]
    ],
    "cats": [
      {
        "type": "tiger",
        "pos": [
          3,
          4
        ]
      },
      {
        "type": "snow",
        "pos": [
          4,
          3
        ]
      },
      {
        "type": "orange",
        "pos": [
          2,
          4
        ]
      },
      {
        "type": "black",
        "pos": [
          5,
          3
        ]
      },
      {
        "type": "milk",
        "pos": [
          4,
          4
        ]
      }
    ],
    "obstacles": 15,
    "items": {
      "fish": 1,
      "coffee": 1
    },
    "boss": true,
    "movers": [
      {
        "row": 3,
        "col": 6,
        "dir": "down",
        "min": 2,
        "max": 5
      }
    ],
    "star3": 4,
    "star2": 3,
    "elevators": [
      [
        [
          2,
          0
        ],
        [
          5,
          7
        ]
      ],
      [
        [
          2,
          7
        ],
        [
          5,
          0
        ]
      ]
    ]
  }
];

module.exports = CHAPTER2;

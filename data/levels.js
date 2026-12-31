const LEVELS = [
  {
    "id": 1,
    "name": "第一关：先堵住它",
    "rows": 5,
    "cols": 5,
    "walls": [],
    "exits": [
      [
        2,
        4
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          2,
          1
        ]
      }
    ],
    "obstacles": 7,
    "star3": 2,
    "star2": 1
  },
  {
    "id": 2,
    "name": "第二关：两个出口",
    "rows": 5,
    "cols": 5,
    "walls": [
      [
        1,
        1
      ],
      [
        3,
        3
      ]
    ],
    "exits": [
      [
        0,
        4
      ],
      [
        4,
        4
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          2,
          2
        ]
      }
    ],
    "obstacles": 8,
    "star3": 3,
    "star2": 2
  },
  {
    "id": 3,
    "name": "第三关：双倍麻烦",
    "rows": 5,
    "cols": 5,
    "walls": [
      [
        1,
        2
      ],
      [
        3,
        2
      ]
    ],
    "exits": [
      [
        2,
        0
      ],
      [
        2,
        4
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          0,
          1
        ]
      },
      {
        "type": "orange",
        "pos": [
          4,
          3
        ]
      }
    ],
    "obstacles": 7,
    "fish": [
      2,
      2
    ],
    "star3": 2,
    "star2": 1
  },
  {
    "id": 4,
    "name": "第四关：小鱼干登场",
    "rows": 5,
    "cols": 6,
    "walls": [
      [
        2,
        2
      ],
      [
        2,
        3
      ]
    ],
    "exits": [
      [
        0,
        5
      ],
      [
        4,
        5
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          1,
          1
        ]
      },
      {
        "type": "black",
        "pos": [
          3,
          1
        ]
      }
    ],
    "obstacles": 10,
    "star3": 3,
    "star2": 2
  },
  {
    "id": 5,
    "name": "第五关：绕后包抄",
    "rows": 6,
    "cols": 6,
    "walls": [
      [
        2,
        1
      ],
      [
        2,
        2
      ],
      [
        3,
        3
      ],
      [
        3,
        4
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
          1,
          2
        ]
      },
      {
        "type": "black",
        "pos": [
          4,
          2
        ]
      }
    ],
    "obstacles": 10,
    "star3": 3,
    "star2": 2
  },
  {
    "id": 6,
    "name": "第六关：上下分流",
    "rows": 6,
    "cols": 6,
    "walls": [
      [
        1,
        2
      ],
      [
        2,
        2
      ],
      [
        3,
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
        0,
        5
      ],
      [
        5,
        0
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
    "obstacles": 12,
    "star3": 2,
    "star2": 1
  },
  {
    "id": 7,
    "name": "第七关：三猫乱斗",
    "rows": 6,
    "cols": 6,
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
        3,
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
        0
      ],
      [
        0,
        5
      ],
      [
        5,
        0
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
          1
        ]
      },
      {
        "type": "orange",
        "pos": [
          3,
          4
        ]
      },
      {
        "type": "black",
        "pos": [
          1,
          3
        ]
      }
    ],
    "obstacles": 18,
    "star3": 2,
    "star2": 1
  },
  {
    "id": 8,
    "name": "第八关：中路截杀",
    "rows": 6,
    "cols": 7,
    "walls": [
      [
        1,
        3
      ],
      [
        2,
        3
      ],
      [
        3,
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
        6
      ],
      [
        5,
        6
      ]
    ],
    "cats": [
      {
        "type": "black",
        "pos": [
          1,
          1
        ]
      },
      {
        "type": "orange",
        "pos": [
          4,
          5
        ]
      }
    ],
    "obstacles": 10,
    "star3": 3,
    "star2": 2
  },
  {
    "id": 9,
    "name": "第九关：四角逃生",
    "rows": 7,
    "cols": 7,
    "walls": [
      [
        3,
        2
      ],
      [
        3,
        3
      ],
      [
        3,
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
        0
      ],
      [
        6,
        6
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
        "type": "orange",
        "pos": [
          4,
          4
        ]
      },
      {
        "type": "black",
        "pos": [
          4,
          2
        ]
      }
    ],
    "obstacles": 15,
    "star3": 2,
    "star2": 1
  },
  {
    "id": 10,
    "name": "第十关：主管带队",
    "rows": 7,
    "cols": 7,
    "walls": [
      [
        1,
        2
      ],
      [
        2,
        2
      ],
      [
        4,
        4
      ],
      [
        5,
        4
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
        6
      ],
      [
        6,
        0
      ]
    ],
    "cats": [
      {
        "type": "tiger",
        "pos": [
          3,
          3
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
          2
        ]
      }
    ],
    "obstacles": 13,
    "boss": true,
    "star3": 7,
    "star2": 6
  },
  {
    "id": 11,
    "name": "第十一关：多点开花",
    "rows": 7,
    "cols": 7,
    "walls": [
      [
        2,
        2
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
        0
      ],
      [
        6,
        6
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          2,
          1
        ]
      },
      {
        "type": "black",
        "pos": [
          4,
          1
        ]
      },
      {
        "type": "milk",
        "pos": [
          2,
          5
        ]
      },
      {
        "type": "black",
        "pos": [
          4,
          5
        ]
      }
    ],
    "obstacles": 13,
    "star3": 7,
    "star2": 6
  },
  {
    "id": 12,
    "name": "第十二关：全员加班",
    "rows": 7,
    "cols": 8,
    "walls": [
      [
        1,
        3
      ],
      [
        2,
        3
      ],
      [
        4,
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
        6
      ]
    ],
    "exits": [
      [
        0,
        0
      ],
      [
        6,
        7
      ]
    ],
    "cats": [
      {
        "type": "black",
        "pos": [
          2,
          2
        ]
      },
      {
        "type": "orange",
        "pos": [
          1,
          5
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
        "type": "tiger",
        "pos": [
          5,
          5
        ]
      },
      {
        "type": "milk",
        "pos": [
          3,
          4
        ]
      }
    ],
    "obstacles": 14,
    "fish": [
      5,
      3
    ],
    "star3": 7,
    "star2": 6
  },
  {
    "id": 13,
    "name": "第13关：会议室围堵",
    "rows": 6,
    "cols": 6,
    "walls": [
      [
        4,
        3
      ],
      [
        2,
        1
      ],
      [
        4,
        2
      ],
      [
        2,
        4
      ]
    ],
    "exits": [
      [
        5,
        5
      ],
      [
        1,
        5
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          3,
          2
        ]
      },
      {
        "type": "orange",
        "pos": [
          4,
          1
        ]
      },
      {
        "type": "orange",
        "pos": [
          3,
          3
        ]
      }
    ],
    "obstacles": 9,
    "star3": 3,
    "star2": 2
  },
  {
    "id": 14,
    "name": "第14关：加班走廊",
    "rows": 6,
    "cols": 6,
    "walls": [
      [
        3,
        3
      ],
      [
        2,
        4
      ],
      [
        1,
        1
      ],
      [
        1,
        2
      ]
    ],
    "exits": [
      [
        5,
        1
      ],
      [
        4,
        5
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
          3,
          2
        ]
      },
      {
        "type": "orange",
        "pos": [
          2,
          3
        ]
      }
    ],
    "obstacles": 9,
    "star3": 3,
    "star2": 2
  },
  {
    "id": 15,
    "name": "第15关：茶水间伏击",
    "rows": 6,
    "cols": 6,
    "walls": [
      [
        3,
        1
      ],
      [
        4,
        4
      ]
    ],
    "exits": [
      [
        2,
        0
      ],
      [
        5,
        3
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          1,
          2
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
    "obstacles": 10,
    "star3": 2,
    "star2": 1
  },
  {
    "id": 16,
    "name": "第16关：打印区拦截",
    "rows": 6,
    "cols": 6,
    "walls": [
      [
        1,
        4
      ],
      [
        4,
        2
      ],
      [
        1,
        1
      ],
      [
        3,
        4
      ],
      [
        2,
        4
      ]
    ],
    "exits": [
      [
        5,
        2
      ],
      [
        2,
        0
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          1,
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
        "type": "milk",
        "pos": [
          2,
          3
        ]
      }
    ],
    "obstacles": 9,
    "star3": 5,
    "star2": 4
  },
  {
    "id": 17,
    "name": "第17关：工位迷宫",
    "rows": 6,
    "cols": 6,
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
        2,
        2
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
        3,
        0
      ],
      [
        3,
        5
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          1,
          3
        ]
      },
      {
        "type": "black",
        "pos": [
          2,
          3
        ]
      },
      {
        "type": "milk",
        "pos": [
          4,
          3
        ]
      }
    ],
    "obstacles": 8,
    "star3": 3,
    "star2": 2
  },
  {
    "id": 18,
    "name": "第18关：双猫换线",
    "rows": 6,
    "cols": 6,
    "walls": [
      [
        1,
        2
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
        0
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          1,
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
        "type": "milk",
        "pos": [
          2,
          1
        ]
      }
    ],
    "obstacles": 9,
    "star3": 5,
    "star2": 4
  },
  {
    "id": 19,
    "name": "第19关：黑闪夜巡",
    "rows": 6,
    "cols": 6,
    "walls": [
      [
        3,
        1
      ],
      [
        2,
        3
      ],
      [
        4,
        4
      ],
      [
        2,
        2
      ],
      [
        3,
        4
      ]
    ],
    "exits": [
      [
        3,
        5
      ],
      [
        4,
        5
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          3,
          2
        ]
      },
      {
        "type": "black",
        "pos": [
          1,
          1
        ]
      },
      {
        "type": "milk",
        "pos": [
          4,
          2
        ]
      }
    ],
    "obstacles": 9,
    "star3": 5,
    "star2": 4
  },
  {
    "id": 20,
    "name": "第20关：第二次带队",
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
        2,
        2
      ],
      [
        4,
        2
      ],
      [
        4,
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
        3,
        0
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
          2,
          3
        ]
      },
      {
        "type": "snow",
        "pos": [
          3,
          3
        ]
      },
      {
        "type": "orange",
        "pos": [
          4,
          3
        ]
      },
      {
        "type": "black",
        "pos": [
          1,
          3
        ]
      }
    ],
    "obstacles": 14,
    "boss": true,
    "star3": 3,
    "star2": 2
  },
  {
    "id": 21,
    "name": "第21关：文件柜夹击",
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
        2,
        2
      ],
      [
        4,
        2
      ],
      [
        4,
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
        3,
        0
      ],
      [
        3,
        6
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          1,
          3
        ]
      },
      {
        "type": "black",
        "pos": [
          3,
          3
        ]
      },
      {
        "type": "milk",
        "pos": [
          5,
          3
        ]
      },
      {
        "type": "snow",
        "pos": [
          2,
          5
        ]
      }
    ],
    "obstacles": 12,
    "star3": 4,
    "star2": 3
  },
  {
    "id": 22,
    "name": "第22关：绿植障眼",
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
        2,
        2
      ],
      [
        4,
        2
      ],
      [
        4,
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
        3,
        0
      ],
      [
        3,
        6
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          2,
          3
        ]
      },
      {
        "type": "black",
        "pos": [
          3,
          3
        ]
      },
      {
        "type": "milk",
        "pos": [
          4,
          3
        ]
      },
      {
        "type": "snow",
        "pos": [
          1,
          3
        ]
      }
    ],
    "obstacles": 11,
    "star3": 4,
    "star2": 3
  },
  {
    "id": 23,
    "name": "第23关：奶盖试探",
    "rows": 7,
    "cols": 7,
    "walls": [
      [
        1,
        1
      ],
      [
        3,
        4
      ],
      [
        4,
        3
      ],
      [
        5,
        3
      ],
      [
        1,
        3
      ]
    ],
    "exits": [
      [
        1,
        0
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
          2,
          2
        ]
      },
      {
        "type": "black",
        "pos": [
          3,
          5
        ]
      },
      {
        "type": "milk",
        "pos": [
          2,
          5
        ]
      },
      {
        "type": "snow",
        "pos": [
          1,
          5
        ]
      }
    ],
    "obstacles": 10,
    "fish": [
      5,
      4
    ],
    "star3": 4,
    "star2": 3
  },
  {
    "id": 24,
    "name": "第24关：糯米跟上",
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
        2,
        2
      ],
      [
        4,
        2
      ],
      [
        4,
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
        3,
        0
      ],
      [
        3,
        6
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          2,
          3
        ]
      },
      {
        "type": "black",
        "pos": [
          3,
          3
        ]
      },
      {
        "type": "milk",
        "pos": [
          4,
          3
        ]
      },
      {
        "type": "snow",
        "pos": [
          1,
          3
        ]
      }
    ],
    "obstacles": 12,
    "star3": 5,
    "star2": 4
  },
  {
    "id": 25,
    "name": "第25关：四口分逃",
    "rows": 7,
    "cols": 7,
    "walls": [
      [
        2,
        3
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
        3,
        4
      ]
    ],
    "exits": [
      [
        6,
        3
      ],
      [
        0,
        0
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          1,
          5
        ]
      },
      {
        "type": "black",
        "pos": [
          4,
          3
        ]
      }
    ],
    "obstacles": 14,
    "star3": 2,
    "star2": 1
  },
  {
    "id": 26,
    "name": "第26关：中庭合围",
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
        2,
        2
      ],
      [
        4,
        2
      ],
      [
        4,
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
        3,
        0
      ],
      [
        3,
        6
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          2,
          3
        ]
      },
      {
        "type": "black",
        "pos": [
          3,
          4
        ]
      },
      {
        "type": "milk",
        "pos": [
          4,
          3
        ]
      },
      {
        "type": "snow",
        "pos": [
          1,
          4
        ]
      }
    ],
    "obstacles": 11,
    "star3": 6,
    "star2": 5
  },
  {
    "id": 27,
    "name": "第27关：窗边小路",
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
        2,
        2
      ],
      [
        4,
        2
      ],
      [
        4,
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
        3,
        0
      ],
      [
        3,
        6
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          2,
          3
        ]
      },
      {
        "type": "black",
        "pos": [
          3,
          3
        ]
      },
      {
        "type": "milk",
        "pos": [
          4,
          3
        ]
      },
      {
        "type": "snow",
        "pos": [
          1,
          3
        ]
      }
    ],
    "obstacles": 10,
    "star3": 3,
    "star2": 2
  },
  {
    "id": 28,
    "name": "第28关：四路包抄",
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
        2,
        2
      ],
      [
        4,
        2
      ],
      [
        4,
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
        3,
        0
      ],
      [
        3,
        6
      ],
      [
        0,
        3
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          2,
          3
        ]
      },
      {
        "type": "black",
        "pos": [
          3,
          2
        ]
      },
      {
        "type": "milk",
        "pos": [
          4,
          3
        ]
      },
      {
        "type": "snow",
        "pos": [
          5,
          3
        ]
      }
    ],
    "obstacles": 11,
    "star3": 3,
    "star2": 2
  },
  {
    "id": 29,
    "name": "第29关：全员冲刺",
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
        2,
        2
      ],
      [
        4,
        2
      ],
      [
        4,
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
        3,
        0
      ],
      [
        3,
        6
      ]
    ],
    "cats": [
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
          3,
          2
        ]
      },
      {
        "type": "milk",
        "pos": [
          4,
          3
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
    "obstacles": 11,
    "star3": 4,
    "star2": 3
  },
  {
    "id": 30,
    "name": "第30关：第三次带队",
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
        2,
        2
      ],
      [
        4,
        2
      ],
      [
        4,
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
        3,
        0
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
          2,
          3
        ]
      },
      {
        "type": "snow",
        "pos": [
          3,
          3
        ]
      },
      {
        "type": "orange",
        "pos": [
          4,
          3
        ]
      },
      {
        "type": "black",
        "pos": [
          1,
          3
        ]
      }
    ],
    "obstacles": 13,
    "boss": true,
    "star3": 2,
    "star2": 1
  },
  {
    "id": 31,
    "name": "第31关：狭窄过道",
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
        2,
        2
      ],
      [
        4,
        2
      ],
      [
        4,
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
        3,
        0
      ],
      [
        3,
        6
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          2,
          3
        ]
      },
      {
        "type": "black",
        "pos": [
          3,
          3
        ]
      },
      {
        "type": "milk",
        "pos": [
          4,
          3
        ]
      },
      {
        "type": "snow",
        "pos": [
          1,
          3
        ]
      }
    ],
    "obstacles": 10,
    "star3": 3,
    "star2": 2
  },
  {
    "id": 32,
    "name": "第32关：双出口预判",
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
        2,
        2
      ],
      [
        4,
        2
      ],
      [
        4,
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
        3,
        0
      ],
      [
        3,
        6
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
          3,
          4
        ]
      },
      {
        "type": "milk",
        "pos": [
          4,
          2
        ]
      },
      {
        "type": "snow",
        "pos": [
          5,
          3
        ]
      }
    ],
    "obstacles": 11,
    "star3": 5,
    "star2": 4
  },
  {
    "id": 33,
    "name": "第33关：睡猫诱饵",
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
        2,
        2
      ],
      [
        4,
        2
      ],
      [
        4,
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
        3,
        0
      ],
      [
        3,
        6
      ]
    ],
    "cats": [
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
          4,
          3
        ]
      },
      {
        "type": "milk",
        "pos": [
          3,
          2
        ]
      },
      {
        "type": "snow",
        "pos": [
          1,
          5
        ]
      }
    ],
    "obstacles": 11,
    "fish": [
      5,
      1
    ],
    "star3": 5,
    "star2": 4
  },
  {
    "id": 34,
    "name": "第34关：夹心围堵",
    "rows": 7,
    "cols": 7,
    "walls": [
      [
        2,
        2
      ],
      [
        5,
        1
      ],
      [
        1,
        3
      ],
      [
        2,
        4
      ],
      [
        4,
        1
      ],
      [
        1,
        2
      ],
      [
        2,
        5
      ]
    ],
    "exits": [
      [
        5,
        6
      ],
      [
        0,
        6
      ],
      [
        2,
        6
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          3,
          5
        ]
      },
      {
        "type": "black",
        "pos": [
          3,
          4
        ]
      },
      {
        "type": "milk",
        "pos": [
          3,
          3
        ]
      },
      {
        "type": "snow",
        "pos": [
          4,
          4
        ]
      }
    ],
    "obstacles": 11,
    "star3": 4,
    "star2": 3
  },
  {
    "id": 35,
    "name": "第35关：双猫窄道",
    "rows": 7,
    "cols": 7,
    "walls": [
      [
        3,
        1
      ],
      [
        5,
        1
      ],
      [
        5,
        3
      ],
      [
        2,
        4
      ],
      [
        3,
        2
      ]
    ],
    "exits": [
      [
        2,
        6
      ],
      [
        2,
        0
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          1,
          2
        ]
      },
      {
        "type": "black",
        "pos": [
          4,
          2
        ]
      }
    ],
    "obstacles": 11,
    "star3": 2,
    "star2": 1
  },
  {
    "id": 36,
    "name": "第36关：三角逃生",
    "rows": 7,
    "cols": 8,
    "walls": [
      [
        3,
        1
      ],
      [
        2,
        2
      ],
      [
        4,
        1
      ],
      [
        1,
        2
      ],
      [
        5,
        1
      ],
      [
        3,
        4
      ],
      [
        3,
        5
      ]
    ],
    "exits": [
      [
        3,
        0
      ],
      [
        5,
        0
      ],
      [
        0,
        7
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          3,
          6
        ]
      },
      {
        "type": "black",
        "pos": [
          2,
          4
        ]
      },
      {
        "type": "milk",
        "pos": [
          5,
          6
        ]
      },
      {
        "type": "snow",
        "pos": [
          1,
          1
        ]
      },
      {
        "type": "tiger",
        "pos": [
          4,
          4
        ]
      }
    ],
    "obstacles": 12,
    "star3": 5,
    "star2": 4
  },
  {
    "id": 37,
    "name": "第37关：交叉火力",
    "rows": 7,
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
        4,
        2
      ],
      [
        4,
        5
      ],
      [
        5,
        2
      ],
      [
        5,
        5
      ]
    ],
    "exits": [
      [
        3,
        0
      ],
      [
        3,
        7
      ]
    ],
    "cats": [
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
          3,
          3
        ]
      },
      {
        "type": "milk",
        "pos": [
          4,
          4
        ]
      },
      {
        "type": "snow",
        "pos": [
          1,
          4
        ]
      },
      {
        "type": "tiger",
        "pos": [
          5,
          3
        ]
      }
    ],
    "obstacles": 14,
    "star3": 5,
    "star2": 4
  },
  {
    "id": 38,
    "name": "第38关：上下夹击",
    "rows": 7,
    "cols": 8,
    "walls": [
      [
        1,
        4
      ],
      [
        3,
        2
      ],
      [
        2,
        4
      ],
      [
        2,
        1
      ],
      [
        5,
        3
      ],
      [
        3,
        5
      ],
      [
        3,
        6
      ]
    ],
    "exits": [
      [
        3,
        7
      ],
      [
        6,
        6
      ],
      [
        0,
        7
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          3,
          4
        ]
      },
      {
        "type": "black",
        "pos": [
          2,
          2
        ]
      },
      {
        "type": "milk",
        "pos": [
          4,
          4
        ]
      },
      {
        "type": "snow",
        "pos": [
          4,
          1
        ]
      },
      {
        "type": "tiger",
        "pos": [
          4,
          3
        ]
      }
    ],
    "obstacles": 12,
    "star3": 7,
    "star2": 6
  },
  {
    "id": 39,
    "name": "第39关：最后纸箱",
    "rows": 7,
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
        4,
        2
      ],
      [
        4,
        5
      ],
      [
        5,
        2
      ],
      [
        5,
        5
      ]
    ],
    "exits": [
      [
        3,
        0
      ],
      [
        3,
        7
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          1,
          4
        ]
      },
      {
        "type": "black",
        "pos": [
          3,
          3
        ]
      },
      {
        "type": "milk",
        "pos": [
          4,
          4
        ]
      },
      {
        "type": "snow",
        "pos": [
          2,
          3
        ]
      },
      {
        "type": "tiger",
        "pos": [
          5,
          4
        ]
      }
    ],
    "obstacles": 14,
    "star3": 3,
    "star2": 2
  },
  {
    "id": 40,
    "name": "第40关：第四次带队",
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
          3,
          4
        ]
      },
      {
        "type": "snow",
        "pos": [
          4,
          4
        ]
      },
      {
        "type": "orange",
        "pos": [
          5,
          4
        ]
      },
      {
        "type": "black",
        "pos": [
          3,
          3
        ]
      },
      {
        "type": "milk",
        "pos": [
          4,
          3
        ]
      }
    ],
    "obstacles": 15,
    "boss": true,
    "star3": 4,
    "star2": 3
  },
  {
    "id": 41,
    "name": "第41关：八口办公室",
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
        "type": "orange",
        "pos": [
          2,
          4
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
        "type": "milk",
        "pos": [
          5,
          4
        ]
      },
      {
        "type": "snow",
        "pos": [
          3,
          2
        ]
      },
      {
        "type": "tiger",
        "pos": [
          6,
          3
        ]
      }
    ],
    "obstacles": 14,
    "star3": 4,
    "star2": 3
  },
  {
    "id": 42,
    "name": "第42关：夜班巡查",
    "rows": 8,
    "cols": 8,
    "walls": [
      [
        1,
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
      ]
    ],
    "cats": [
      {
        "type": "orange",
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
        "type": "milk",
        "pos": [
          5,
          4
        ]
      },
      {
        "type": "snow",
        "pos": [
          2,
          3
        ]
      },
      {
        "type": "tiger",
        "pos": [
          4,
          5
        ]
      }
    ],
    "obstacles": 14,
    "star3": 3,
    "star2": 2
  },
  {
    "id": 43,
    "name": "第43关：戏精换线",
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
        "type": "orange",
        "pos": [
          4,
          4
        ]
      },
      {
        "type": "black",
        "pos": [
          3,
          3
        ]
      },
      {
        "type": "milk",
        "pos": [
          5,
          4
        ]
      },
      {
        "type": "snow",
        "pos": [
          2,
          4
        ]
      },
      {
        "type": "tiger",
        "pos": [
          4,
          2
        ]
      }
    ],
    "obstacles": 14,
    "fish": [
      1,
      1
    ],
    "star3": 5,
    "star2": 4
  },
  {
    "id": 44,
    "name": "第44关：社恐突围",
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
      ],
      [
        0,
        4
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          3,
          4
        ]
      },
      {
        "type": "black",
        "pos": [
          4,
          5
        ]
      },
      {
        "type": "milk",
        "pos": [
          5,
          4
        ]
      },
      {
        "type": "snow",
        "pos": [
          2,
          3
        ]
      },
      {
        "type": "tiger",
        "pos": [
          6,
          4
        ]
      }
    ],
    "obstacles": 14,
    "star3": 4,
    "star2": 3
  },
  {
    "id": 45,
    "name": "第45关：双猫突围",
    "rows": 8,
    "cols": 8,
    "walls": [
      [
        5,
        6
      ],
      [
        4,
        3
      ],
      [
        1,
        2
      ],
      [
        3,
        5
      ],
      [
        4,
        6
      ],
      [
        2,
        4
      ]
    ],
    "exits": [
      [
        0,
        6
      ],
      [
        0,
        5
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          5,
          5
        ]
      },
      {
        "type": "black",
        "pos": [
          6,
          4
        ]
      }
    ],
    "obstacles": 7,
    "star3": 2,
    "star2": 1
  },
  {
    "id": 46,
    "name": "第46关：全员加班夜",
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
        "type": "orange",
        "pos": [
          3,
          3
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
        "type": "milk",
        "pos": [
          5,
          3
        ]
      },
      {
        "type": "snow",
        "pos": [
          2,
          4
        ]
      },
      {
        "type": "tiger",
        "pos": [
          6,
          4
        ]
      }
    ],
    "obstacles": 13,
    "star3": 5,
    "star2": 4
  },
  {
    "id": 47,
    "name": "第47关：出口封锁",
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
        5,
        2
      ],
      [
        5,
        5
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
        "type": "orange",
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
        "type": "milk",
        "pos": [
          5,
          4
        ]
      },
      {
        "type": "snow",
        "pos": [
          3,
          5
        ]
      },
      {
        "type": "tiger",
        "pos": [
          4,
          2
        ]
      }
    ],
    "obstacles": 14,
    "star3": 2,
    "star2": 1
  },
  {
    "id": 48,
    "name": "第48关：极限预判",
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
        "type": "orange",
        "pos": [
          2,
          4
        ]
      },
      {
        "type": "black",
        "pos": [
          3,
          5
        ]
      },
      {
        "type": "milk",
        "pos": [
          5,
          4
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
        "type": "tiger",
        "pos": [
          6,
          3
        ]
      }
    ],
    "obstacles": 12,
    "star3": 4,
    "star2": 3
  },
  {
    "id": 49,
    "name": "第49关：下班前夜",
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
        0,
        7
      ],
      [
        7,
        7
      ]
    ],
    "cats": [
      {
        "type": "orange",
        "pos": [
          3,
          4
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
        "type": "milk",
        "pos": [
          5,
          3
        ]
      },
      {
        "type": "snow",
        "pos": [
          2,
          2
        ]
      },
      {
        "type": "tiger",
        "pos": [
          6,
          4
        ]
      }
    ],
    "obstacles": 12,
    "star3": 2,
    "star2": 1
  },
  {
    "id": 50,
    "name": "第50关：主管大逃亡",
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
          3,
          3
        ]
      },
      {
        "type": "snow",
        "pos": [
          4,
          4
        ]
      },
      {
        "type": "orange",
        "pos": [
          5,
          4
        ]
      },
      {
        "type": "black",
        "pos": [
          2,
          3
        ]
      },
      {
        "type": "milk",
        "pos": [
          6,
          4
        ]
      }
    ],
    "obstacles": 13,
    "boss": true,
    "star3": 4,
    "star2": 3
  }
];

const CHAPTER2 = require('./chapter2');

const puzzles = require('./office-puzzles');
const updated = LEVELS.map(level => puzzles.find(p => p.id === level.id) || level);
const original=updated.concat(CHAPTER2,require('./chapter3'));
// Keep old board geometry available for runs saved before the v5 layout repairs.
module.exports=original.map(level=>{
  const fix={revision:'layout5'};
  if([26,29,32].includes(level.id)){
    fix.walls=level.walls.filter(([r,c])=>!level.cats.some(({pos})=>pos[0]===r&&pos[1]===c));
  }else if(level.id===41){
    fix.cats=level.cats.map(cat=>cat.type==='snow'?{...cat,pos:[5,3]}:cat);
  }else if(level.id===64){
    // Clear the sliding cabinet's rail. Leave a single approach from the east.
    fix.walls=[[1,2],[1,4],[5,1],[5,5],[6,2],[4,2]];
  }else return level;
  return {...level,...fix};
});

// Keep an existing pre-upgrade campaign on its own map until the player restarts.
module.exports.forSave = (level, saved) => {
  if (level && level.revision && saved && saved.id === 'campaign:' + level.id
      && saved.snapshot && saved.snapshot.status === 'playing') return level.revision==='layout5'?original[level.id-1]:LEVELS[level.id-1];
  return level;
};

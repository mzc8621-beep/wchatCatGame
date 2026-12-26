module.exports = [
  {
    "id": 71,
    "medalMoves": 2,
    "chapter": 3,
    "name": "夜班第1关：晚风入口",
    "rows": 6,
    "cols": 6,
    "exits": [
      [
        4,
        5
      ]
    ],
    "walls": [
      [
        3,
        4
      ],
      [
        4,
        3
      ],
      [
        4,
        4
      ],
      [
        1,
        4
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
          3,
          2
        ]
      }
    ],
    "obstacles": 7,
    "items": {
      "fish": 1,
      "coffee": 0,
      "steel": 0
    },
    "boosts": [
      [
        2,
        2
      ]
    ],
    "star3": 2,
    "star2": 1
  },
  {
    "id": 72,
    "medalMoves": 2,
    "chapter": 3,
    "name": "夜班第2关：折返灯带",
    "rows": 6,
    "cols": 6,
    "exits": [
      [
        0,
        1
      ]
    ],
    "walls": [
      [
        0,
        3
      ],
      [
        0,
        0
      ],
      [
        5,
        1
      ],
      [
        4,
        2
      ],
      [
        1,
        5
      ]
    ],
    "cats": [
      {
        "type": "milk",
        "pos": [
          3,
          2
        ]
      }
    ],
    "obstacles": 7,
    "items": {
      "fish": 0,
      "coffee": 0,
      "steel": 0
    },
    "boosts": [
      [
        2,
        2
      ]
    ],
    "star3": 3,
    "star2": 2
  },
  {
    "id": 73,
    "medalMoves": 2,
    "chapter": 3,
    "name": "夜班第3关：黑闪起跑",
    "rows": 6,
    "cols": 6,
    "exits": [
      [
        3,
        5
      ]
    ],
    "walls": [
      [
        0,
        1
      ],
      [
        5,
        1
      ],
      [
        2,
        4
      ],
      [
        2,
        5
      ],
      [
        4,
        0
      ]
    ],
    "cats": [
      {
        "type": "black",
        "pos": [
          5,
          2
        ]
      }
    ],
    "obstacles": 7,
    "items": {
      "fish": 0,
      "coffee": 1,
      "steel": 0
    },
    "boosts": [
      [
        4,
        2
      ]
    ],
    "star3": 3,
    "star2": 2
  },
  {
    "id": 74,
    "medalMoves": 3,
    "chapter": 3,
    "name": "夜班第4关：夜宵时间",
    "rows": 6,
    "cols": 6,
    "exits": [
      [
        5,
        1
      ],
      [
        5,
        4
      ]
    ],
    "walls": [
      [
        3,
        5
      ],
      [
        4,
        0
      ],
      [
        4,
        2
      ],
      [
        1,
        4
      ],
      [
        1,
        2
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
        "type": "milk",
        "pos": [
          0,
          0
        ]
      }
    ],
    "obstacles": 10,
    "items": {
      "fish": 1,
      "coffee": 1,
      "steel": 0
    },
    "events": true,
    "eventPlan": [
      {
        "turn": 4,
        "kind": "supply"
      },
      {
        "turn": 8,
        "kind": "printer"
      },
      {
        "turn": 12,
        "kind": "boss"
      },
      {
        "turn": 16,
        "kind": "delivery"
      }
    ],
    "boosts": [
      [
        1,
        1
      ],
      [
        1,
        0
      ]
    ],
    "shift": {
      "kind": "pause",
      "mark": "停",
      "tip": "停格放普通箱，猫咪暂停一步",
      "cells": [
        {
          "row": 2,
          "col": 1
        },
        {
          "row": 2,
          "col": 0
        }
      ]
    },
    "star3": 6,
    "star2": 5
  },
  {
    "id": 75,
    "medalMoves": 7,
    "chapter": 3,
    "name": "夜班第5关：虎哥与焊台",
    "rows": 6,
    "cols": 6,
    "exits": [
      [
        0,
        2
      ],
      [
        4,
        0
      ]
    ],
    "walls": [
      [
        3,
        1
      ],
      [
        0,
        1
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
        0
      ]
    ],
    "cats": [
      {
        "type": "tiger",
        "pos": [
          4,
          4
        ]
      }
    ],
    "obstacles": 10,
    "items": {
      "fish": 0,
      "coffee": 1,
      "steel": 1
    },
    "events": true,
    "eventPlan": [
      {
        "turn": 4,
        "kind": "supply"
      },
      {
        "turn": 8,
        "kind": "printer"
      },
      {
        "turn": 12,
        "kind": "boss"
      },
      {
        "turn": 16,
        "kind": "delivery"
      }
    ],
    "boosts": [
      [
        4,
        3
      ]
    ],
    "shift": {
      "kind": "weld",
      "mark": "焊",
      "tip": "焊格放普通箱，自动加固防撞",
      "cells": [
        {
          "row": 4,
          "col": 2
        },
        {
          "row": 1,
          "col": 1
        }
      ]
    },
    "star3": 4,
    "star2": 3
  },
  {
    "id": 76,
    "medalMoves": 2,
    "chapter": 3,
    "name": "夜班第6关：快递签收",
    "rows": 6,
    "cols": 6,
    "exits": [
      [
        5,
        3
      ],
      [
        4,
        5
      ]
    ],
    "walls": [
      [
        4,
        3
      ],
      [
        0,
        1
      ],
      [
        5,
        2
      ],
      [
        1,
        0
      ],
      [
        3,
        3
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
        "type": "milk",
        "pos": [
          0,
          2
        ]
      }
    ],
    "obstacles": 10,
    "items": {
      "fish": 0,
      "coffee": 1,
      "steel": 0
    },
    "events": true,
    "eventPlan": [
      {
        "turn": 4,
        "kind": "printer"
      },
      {
        "turn": 8,
        "kind": "boss"
      },
      {
        "turn": 12,
        "kind": "delivery"
      },
      {
        "turn": 16,
        "kind": "supply"
      }
    ],
    "boosts": [
      [
        2,
        3
      ],
      [
        1,
        2
      ]
    ],
    "shift": {
      "kind": "free",
      "mark": "赠",
      "tip": "赠格放普通箱，不消耗纸箱",
      "cells": [
        {
          "row": 2,
          "col": 4
        },
        {
          "row": 1,
          "col": 3
        }
      ]
    },
    "star3": 6,
    "star2": 5
  },
  {
    "id": 77,
    "medalMoves": 4,
    "chapter": 3,
    "name": "夜班第7关：移动档案柜",
    "rows": 7,
    "cols": 7,
    "exits": [
      [
        0,
        4
      ],
      [
        0,
        6
      ]
    ],
    "walls": [
      [
        6,
        5
      ],
      [
        1,
        1
      ],
      [
        4,
        0
      ],
      [
        2,
        6
      ],
      [
        1,
        2
      ],
      [
        0,
        5
      ],
      [
        4,
        3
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
        "type": "snow",
        "pos": [
          6,
          3
        ]
      }
    ],
    "obstacles": 10,
    "items": {
      "fish": 1,
      "coffee": 1,
      "steel": 0
    },
    "movers": [
      {
        "row": 3,
        "col": 3,
        "min": 2,
        "max": 4,
        "dir": "right"
      }
    ],
    "events": true,
    "eventPlan": [
      {
        "turn": 4,
        "kind": "boss"
      },
      {
        "turn": 8,
        "kind": "delivery"
      },
      {
        "turn": 12,
        "kind": "supply"
      },
      {
        "turn": 16,
        "kind": "printer"
      }
    ],
    "boosts": [
      [
        5,
        3
      ]
    ],
    "shift": {
      "kind": "pause",
      "mark": "停",
      "tip": "停格放普通箱，猫咪暂停一步",
      "cells": [
        {
          "row": 2,
          "col": 4
        },
        {
          "row": 5,
          "col": 2
        }
      ]
    },
    "star3": 5,
    "star2": 4
  },
  {
    "id": 78,
    "medalMoves": 3,
    "chapter": 3,
    "name": "夜班第8关：电梯末班车",
    "rows": 7,
    "cols": 7,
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
    "walls": [
      [
        0,
        1
      ],
      [
        3,
        6
      ],
      [
        4,
        6
      ],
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
        1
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
          4
        ]
      },
      {
        "type": "orange",
        "pos": [
          1,
          2
        ]
      }
    ],
    "obstacles": 10,
    "items": {
      "fish": 1,
      "coffee": 1,
      "steel": 0
    },
    "elevators": [
      [
        [
          1,
          1
        ],
        [
          1,
          5
        ]
      ]
    ],
    "events": true,
    "eventPlan": [
      {
        "turn": 4,
        "kind": "delivery"
      },
      {
        "turn": 8,
        "kind": "supply"
      },
      {
        "turn": 12,
        "kind": "printer"
      },
      {
        "turn": 16,
        "kind": "boss"
      }
    ],
    "boosts": [
      [
        1,
        4
      ]
    ],
    "shift": {
      "kind": "free",
      "mark": "赠",
      "tip": "赠格放普通箱，不消耗纸箱",
      "cells": [
        {
          "row": 0,
          "col": 4
        },
        {
          "row": 5,
          "col": 2
        }
      ]
    },
    "star3": 6,
    "star2": 5
  },
  {
    "id": 79,
    "medalMoves": 4,
    "chapter": 3,
    "name": "夜班第9关：双线封锁",
    "rows": 7,
    "cols": 7,
    "exits": [
      [
        6,
        0
      ],
      [
        1,
        0
      ]
    ],
    "walls": [
      [
        1,
        5
      ],
      [
        1,
        1
      ],
      [
        0,
        6
      ],
      [
        0,
        4
      ],
      [
        1,
        3
      ],
      [
        6,
        6
      ],
      [
        4,
        5
      ]
    ],
    "cats": [
      {
        "type": "black",
        "pos": [
          2,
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
    "obstacles": 10,
    "items": {
      "fish": 0,
      "coffee": 1,
      "steel": 0
    },
    "events": true,
    "eventPlan": [
      {
        "turn": 4,
        "kind": "supply"
      },
      {
        "turn": 8,
        "kind": "printer"
      },
      {
        "turn": 12,
        "kind": "boss"
      },
      {
        "turn": 16,
        "kind": "delivery"
      }
    ],
    "boosts": [
      [
        2,
        2
      ],
      [
        5,
        4
      ]
    ],
    "shift": {
      "kind": "pair",
      "mark": "双",
      "tip": "双格放普通箱，另一格空着就送一箱",
      "cells": [
        {
          "row": 2,
          "col": 1
        },
        {
          "row": 6,
          "col": 4
        }
      ]
    },
    "star3": 6,
    "star2": 5
  },
  {
    "id": 80,
    "medalMoves": 3,
    "chapter": 3,
    "name": "夜班第10关：夜巡主管",
    "rows": 7,
    "cols": 7,
    "exits": [
      [
        0,
        0
      ],
      [
        0,
        3
      ]
    ],
    "walls": [
      [
        3,
        2
      ],
      [
        2,
        3
      ],
      [
        4,
        5
      ],
      [
        3,
        1
      ],
      [
        1,
        3
      ],
      [
        4,
        0
      ],
      [
        5,
        0
      ]
    ],
    "cats": [
      {
        "type": "tiger",
        "pos": [
          6,
          4
        ]
      },
      {
        "type": "milk",
        "pos": [
          6,
          3
        ]
      }
    ],
    "obstacles": 10,
    "items": {
      "fish": 0,
      "coffee": 1,
      "steel": 1
    },
    "boss": true,
    "movers": [
      {
        "row": 3,
        "col": 3,
        "min": 2,
        "max": 4,
        "dir": "right"
      }
    ],
    "events": true,
    "eventPlan": [
      {
        "turn": 4,
        "kind": "printer"
      },
      {
        "turn": 8,
        "kind": "boss"
      },
      {
        "turn": 12,
        "kind": "delivery"
      },
      {
        "turn": 16,
        "kind": "supply"
      }
    ],
    "boosts": [
      [
        5,
        4
      ],
      [
        5,
        3
      ]
    ],
    "shift": {
      "kind": "weld",
      "mark": "焊",
      "tip": "焊格放普通箱，自动加固防撞",
      "cells": [
        {
          "row": 4,
          "col": 4
        },
        {
          "row": 4,
          "col": 3
        }
      ]
    },
    "star3": 5,
    "star2": 4
  },
  {
    "id": 81,
    "medalMoves": 5,
    "chapter": 3,
    "name": "夜班第11关：跨楼追逐",
    "rows": 7,
    "cols": 7,
    "exits": [
      [
        4,
        6
      ],
      [
        2,
        0
      ]
    ],
    "walls": [
      [
        6,
        0
      ],
      [
        1,
        1
      ],
      [
        5,
        6
      ],
      [
        0,
        5
      ],
      [
        6,
        1
      ],
      [
        2,
        2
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
          0,
          4
        ]
      },
      {
        "type": "black",
        "pos": [
          0,
          3
        ]
      }
    ],
    "obstacles": 12,
    "items": {
      "fish": 1,
      "coffee": 1,
      "steel": 0
    },
    "elevators": [
      [
        [
          0,
          2
        ],
        [
          4,
          1
        ]
      ]
    ],
    "events": true,
    "eventPlan": [
      {
        "turn": 4,
        "kind": "boss"
      },
      {
        "turn": 8,
        "kind": "delivery"
      },
      {
        "turn": 12,
        "kind": "supply"
      },
      {
        "turn": 16,
        "kind": "printer"
      }
    ],
    "boosts": [
      [
        1,
        4
      ]
    ],
    "shift": {
      "kind": "pair",
      "mark": "双",
      "tip": "双格放普通箱，另一格空着就送一箱",
      "cells": [
        {
          "row": 2,
          "col": 4
        },
        {
          "row": 0,
          "col": 1
        }
      ]
    },
    "star3": 7,
    "star2": 6
  },
  {
    "id": 82,
    "medalMoves": 4,
    "chapter": 3,
    "name": "夜班第12关：午夜卡纸",
    "rows": 7,
    "cols": 7,
    "exits": [
      [
        2,
        0
      ],
      [
        6,
        2
      ]
    ],
    "walls": [
      [
        5,
        6
      ],
      [
        6,
        4
      ],
      [
        4,
        6
      ],
      [
        3,
        5
      ],
      [
        2,
        3
      ],
      [
        2,
        2
      ],
      [
        0,
        3
      ]
    ],
    "cats": [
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
          6,
          6
        ]
      }
    ],
    "obstacles": 12,
    "items": {
      "fish": 0,
      "coffee": 1,
      "steel": 0
    },
    "movers": [
      {
        "row": 3,
        "col": 3,
        "min": 2,
        "max": 4,
        "dir": "right"
      }
    ],
    "events": true,
    "eventPlan": [
      {
        "turn": 4,
        "kind": "printer"
      },
      {
        "turn": 8,
        "kind": "boss"
      },
      {
        "turn": 12,
        "kind": "delivery"
      },
      {
        "turn": 16,
        "kind": "supply"
      }
    ],
    "boosts": [
      [
        5,
        4
      ],
      [
        6,
        5
      ]
    ],
    "shift": {
      "kind": "free",
      "mark": "赠",
      "tip": "赠格放普通箱，不消耗纸箱",
      "cells": [
        {
          "row": 5,
          "col": 3
        },
        {
          "row": 5,
          "col": 5
        }
      ]
    },
    "star3": 5,
    "star2": 4
  },
  {
    "id": 83,
    "medalMoves": 3,
    "chapter": 3,
    "name": "夜班第13关：黑闪接力",
    "rows": 7,
    "cols": 7,
    "exits": [
      [
        0,
        4
      ],
      [
        4,
        6
      ]
    ],
    "walls": [
      [
        1,
        4
      ],
      [
        2,
        2
      ],
      [
        2,
        6
      ],
      [
        5,
        1
      ],
      [
        2,
        5
      ],
      [
        3,
        6
      ],
      [
        1,
        3
      ]
    ],
    "cats": [
      {
        "type": "black",
        "pos": [
          6,
          1
        ]
      },
      {
        "type": "milk",
        "pos": [
          2,
          0
        ]
      }
    ],
    "obstacles": 12,
    "items": {
      "fish": 0,
      "coffee": 1,
      "steel": 0
    },
    "elevators": [
      [
        [
          4,
          1
        ],
        [
          6,
          5
        ]
      ]
    ],
    "events": true,
    "eventPlan": [
      {
        "turn": 4,
        "kind": "supply"
      },
      {
        "turn": 8,
        "kind": "printer"
      },
      {
        "turn": 12,
        "kind": "boss"
      },
      {
        "turn": 16,
        "kind": "delivery"
      }
    ],
    "boosts": [
      [
        6,
        2
      ],
      [
        1,
        0
      ]
    ],
    "shift": {
      "kind": "pause",
      "mark": "停",
      "tip": "停格放普通箱，猫咪暂停一步",
      "cells": [
        {
          "row": 5,
          "col": 2
        },
        {
          "row": 0,
          "col": 0
        }
      ]
    },
    "star3": 8,
    "star2": 7
  },
  {
    "id": 84,
    "medalMoves": 7,
    "chapter": 3,
    "name": "夜班第14关：糯米跟班",
    "rows": 7,
    "cols": 7,
    "exits": [
      [
        2,
        6
      ],
      [
        6,
        0
      ]
    ],
    "walls": [
      [
        0,
        5
      ],
      [
        0,
        1
      ],
      [
        6,
        4
      ],
      [
        6,
        2
      ],
      [
        5,
        3
      ],
      [
        1,
        0
      ],
      [
        4,
        6
      ]
    ],
    "cats": [
      {
        "type": "black",
        "pos": [
          4,
          4
        ]
      },
      {
        "type": "orange",
        "pos": [
          3,
          2
        ]
      },
      {
        "type": "snow",
        "pos": [
          6,
          6
        ]
      }
    ],
    "obstacles": 12,
    "items": {
      "fish": 1,
      "coffee": 1,
      "steel": 0
    },
    "movers": [
      {
        "row": 3,
        "col": 3,
        "min": 2,
        "max": 4,
        "dir": "right"
      }
    ],
    "events": true,
    "eventPlan": [
      {
        "turn": 4,
        "kind": "printer"
      },
      {
        "turn": 8,
        "kind": "boss"
      },
      {
        "turn": 12,
        "kind": "delivery"
      },
      {
        "turn": 16,
        "kind": "supply"
      }
    ],
    "boosts": [
      [
        2,
        2
      ],
      [
        5,
        6
      ]
    ],
    "shift": {
      "kind": "pair",
      "mark": "双",
      "tip": "双格放普通箱，另一格空着就送一箱",
      "cells": [
        {
          "row": 2,
          "col": 4
        },
        {
          "row": 2,
          "col": 3
        }
      ]
    },
    "star3": 4,
    "star2": 3
  },
  {
    "id": 85,
    "medalMoves": 7,
    "chapter": 3,
    "name": "夜班第15关：焊住岔口",
    "rows": 7,
    "cols": 7,
    "exits": [
      [
        2,
        6
      ],
      [
        1,
        6
      ]
    ],
    "walls": [
      [
        0,
        2
      ],
      [
        1,
        3
      ],
      [
        4,
        1
      ],
      [
        6,
        3
      ],
      [
        2,
        2
      ],
      [
        1,
        1
      ],
      [
        6,
        5
      ]
    ],
    "cats": [
      {
        "type": "tiger",
        "pos": [
          0,
          1
        ]
      },
      {
        "type": "snow",
        "pos": [
          5,
          0
        ]
      }
    ],
    "obstacles": 12,
    "items": {
      "fish": 0,
      "coffee": 1,
      "steel": 1
    },
    "elevators": [
      [
        [
          6,
          1
        ],
        [
          4,
          5
        ]
      ]
    ],
    "events": true,
    "eventPlan": [
      {
        "turn": 4,
        "kind": "boss"
      },
      {
        "turn": 8,
        "kind": "delivery"
      },
      {
        "turn": 12,
        "kind": "supply"
      },
      {
        "turn": 16,
        "kind": "printer"
      }
    ],
    "boosts": [
      [
        0,
        0
      ],
      [
        6,
        0
      ]
    ],
    "shift": {
      "kind": "weld",
      "mark": "焊",
      "tip": "焊格放普通箱，自动加固防撞",
      "cells": [
        {
          "row": 1,
          "col": 0
        },
        {
          "row": 2,
          "col": 5
        }
      ]
    },
    "star3": 3,
    "star2": 2
  },
  {
    "id": 86,
    "medalMoves": 9,
    "chapter": 3,
    "name": "夜班第16关：铃响之前",
    "rows": 7,
    "cols": 7,
    "exits": [
      [
        3,
        0
      ],
      [
        6,
        4
      ]
    ],
    "walls": [
      [
        4,
        6
      ],
      [
        6,
        5
      ],
      [
        0,
        0
      ],
      [
        4,
        0
      ],
      [
        4,
        2
      ],
      [
        3,
        1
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
          3,
          2
        ]
      },
      {
        "type": "milk",
        "pos": [
          0,
          4
        ]
      },
      {
        "type": "tiger",
        "pos": [
          5,
          1
        ]
      }
    ],
    "obstacles": 12,
    "items": {
      "fish": 1,
      "coffee": 1,
      "steel": 1
    },
    "movers": [
      {
        "row": 3,
        "col": 3,
        "min": 2,
        "max": 4,
        "dir": "right"
      }
    ],
    "events": true,
    "eventPlan": [
      {
        "turn": 4,
        "kind": "delivery"
      },
      {
        "turn": 8,
        "kind": "supply"
      },
      {
        "turn": 12,
        "kind": "printer"
      },
      {
        "turn": 16,
        "kind": "boss"
      }
    ],
    "boosts": [
      [
        2,
        2
      ],
      [
        1,
        4
      ],
      [
        6,
        1
      ]
    ],
    "shift": {
      "kind": "pause",
      "mark": "停",
      "tip": "停格放普通箱，猫咪暂停一步",
      "cells": [
        {
          "row": 2,
          "col": 1
        },
        {
          "row": 2,
          "col": 4
        }
      ]
    },
    "star3": 4,
    "star2": 3
  },
  {
    "id": 87,
    "medalMoves": 3,
    "chapter": 3,
    "name": "夜班第17关：双门联动",
    "rows": 7,
    "cols": 7,
    "exits": [
      [
        4,
        0
      ],
      [
        0,
        0
      ]
    ],
    "walls": [
      [
        0,
        6
      ],
      [
        3,
        2
      ],
      [
        1,
        6
      ],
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
        4
      ],
      [
        0,
        3
      ]
    ],
    "cats": [
      {
        "type": "black",
        "pos": [
          6,
          6
        ]
      },
      {
        "type": "milk",
        "pos": [
          4,
          6
        ]
      },
      {
        "type": "snow",
        "pos": [
          6,
          4
        ]
      }
    ],
    "obstacles": 12,
    "items": {
      "fish": 0,
      "coffee": 1,
      "steel": 0
    },
    "movers": [
      {
        "row": 3,
        "col": 3,
        "min": 2,
        "max": 4,
        "dir": "right"
      }
    ],
    "events": true,
    "eventPlan": [
      {
        "turn": 4,
        "kind": "supply"
      },
      {
        "turn": 8,
        "kind": "printer"
      },
      {
        "turn": 12,
        "kind": "boss"
      },
      {
        "turn": 16,
        "kind": "delivery"
      }
    ],
    "boosts": [
      [
        5,
        6
      ],
      [
        4,
        5
      ],
      [
        6,
        3
      ]
    ],
    "shift": {
      "kind": "pair",
      "mark": "双",
      "tip": "双格放普通箱，另一格空着就送一箱",
      "cells": [
        {
          "row": 5,
          "col": 5
        },
        {
          "row": 4,
          "col": 4
        }
      ]
    },
    "star3": 7,
    "star2": 6
  },
  {
    "id": 88,
    "medalMoves": 4,
    "chapter": 3,
    "name": "夜班第18关：最后一班梯",
    "rows": 7,
    "cols": 7,
    "exits": [
      [
        0,
        5
      ],
      [
        2,
        6
      ]
    ],
    "walls": [
      [
        0,
        1
      ],
      [
        5,
        0
      ],
      [
        4,
        5
      ],
      [
        1,
        4
      ],
      [
        0,
        3
      ],
      [
        4,
        0
      ],
      [
        3,
        5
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
        "type": "orange",
        "pos": [
          0,
          0
        ]
      },
      {
        "type": "milk",
        "pos": [
          5,
          2
        ]
      }
    ],
    "obstacles": 12,
    "items": {
      "fish": 1,
      "coffee": 1,
      "steel": 1
    },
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
    "events": true,
    "eventPlan": [
      {
        "turn": 4,
        "kind": "printer"
      },
      {
        "turn": 8,
        "kind": "boss"
      },
      {
        "turn": 12,
        "kind": "delivery"
      },
      {
        "turn": 16,
        "kind": "supply"
      }
    ],
    "boosts": [
      [
        2,
        2
      ],
      [
        1,
        0
      ]
    ],
    "shift": {
      "kind": "weld",
      "mark": "焊",
      "tip": "焊格放普通箱，自动加固防撞",
      "cells": [
        {
          "row": 2,
          "col": 3
        },
        {
          "row": 2,
          "col": 0
        }
      ]
    },
    "star3": 6,
    "star2": 5
  },
  {
    "id": 89,
    "medalMoves": 2,
    "chapter": 3,
    "name": "夜班第19关：三猫竞速",
    "rows": 7,
    "cols": 7,
    "exits": [
      [
        0,
        2
      ],
      [
        0,
        0
      ]
    ],
    "walls": [
      [
        2,
        5
      ],
      [
        5,
        3
      ],
      [
        1,
        1
      ],
      [
        6,
        0
      ],
      [
        2,
        0
      ],
      [
        6,
        2
      ],
      [
        2,
        1
      ]
    ],
    "cats": [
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
    "obstacles": 12,
    "items": {
      "fish": 1,
      "coffee": 1,
      "steel": 0
    },
    "movers": [
      {
        "row": 3,
        "col": 3,
        "min": 2,
        "max": 4,
        "dir": "right"
      }
    ],
    "events": true,
    "eventPlan": [
      {
        "turn": 4,
        "kind": "boss"
      },
      {
        "turn": 8,
        "kind": "delivery"
      },
      {
        "turn": 12,
        "kind": "supply"
      },
      {
        "turn": 16,
        "kind": "printer"
      }
    ],
    "boosts": [
      [
        4,
        4
      ],
      [
        3,
        2
      ],
      [
        1,
        4
      ]
    ],
    "shift": {
      "kind": "free",
      "mark": "赠",
      "tip": "赠格放普通箱，不消耗纸箱",
      "cells": [
        {
          "row": 2,
          "col": 2
        },
        {
          "row": 0,
          "col": 4
        }
      ]
    },
    "star3": 9,
    "star2": 8
  },
  {
    "id": 90,
    "medalMoves": 8,
    "chapter": 3,
    "name": "夜班第20关：天亮前的围堵",
    "rows": 7,
    "cols": 7,
    "exits": [
      [
        6,
        2
      ],
      [
        6,
        1
      ]
    ],
    "walls": [
      [
        1,
        1
      ],
      [
        1,
        5
      ],
      [
        2,
        4
      ],
      [
        0,
        3
      ],
      [
        2,
        1
      ],
      [
        2,
        6
      ],
      [
        4,
        0
      ]
    ],
    "cats": [
      {
        "type": "tiger",
        "pos": [
          0,
          2
        ]
      },
      {
        "type": "black",
        "pos": [
          5,
          6
        ]
      },
      {
        "type": "snow",
        "pos": [
          0,
          0
        ]
      }
    ],
    "obstacles": 12,
    "items": {
      "fish": 0,
      "coffee": 1,
      "steel": 1
    },
    "boss": true,
    "movers": [
      {
        "row": 3,
        "col": 3,
        "min": 2,
        "max": 4,
        "dir": "right"
      }
    ],
    "elevators": [
      [
        [
          4,
          5
        ],
        [
          2,
          2
        ]
      ]
    ],
    "events": true,
    "eventPlan": [
      {
        "turn": 4,
        "kind": "delivery"
      },
      {
        "turn": 8,
        "kind": "supply"
      },
      {
        "turn": 12,
        "kind": "printer"
      },
      {
        "turn": 16,
        "kind": "boss"
      }
    ],
    "boosts": [
      [
        1,
        2
      ],
      [
        6,
        6
      ],
      [
        1,
        0
      ]
    ],
    "shift": {
      "kind": "weld",
      "mark": "焊",
      "tip": "焊格放普通箱，自动加固防撞",
      "cells": [
        {
          "row": 6,
          "col": 5
        },
        {
          "row": 2,
          "col": 0
        }
      ]
    },
    "star3": 5,
    "star2": 4
  }
];

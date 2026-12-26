# 别让猫猫下班 · 对局页
全部为静态 PNG。scene/board7.png 为 7×7 空棋盘，1148×1148，每格 164，中心坐标为 82+164×列、82+164×行，从零计数。其他棋盘可重复使用 tile.png，建议留木色格缝。点空格后放 scene/box.png，工具图标使用 hud/tool.png。
scene 下 desk、chair、computer、plant、printer、cabinet、exit 依次为桌、椅、电脑、盆栽、打印机、文件柜和出口。与猫均为 320 方形，中心对齐格子，等比缩小至一格。
cats 下 orange 橘大福、flash 黑闪、milk 奶盖、rice 糯米。后缀 idle 待机、blocked 被堵、dash 临近出口。默认朝右，向左可水平翻转。三种状态为独立静帧。
hud 下 pause 暂停、restart 重开、clock 固定 17:59。level 和 remaining 用深棕粗体动态叠字，文字中心分别置于图片左上起算 (50%,64%) 和 (68%,56%)，示例“第 8 关”和“剩余 5”。 
result 下 win 胜利、lose 失败。标题与按钮已绘入图片，胜利固定显示三星。弹窗等比居中，建议宽度为屏宽 80%，下方加半透明遮罩拦截棋盘操作。按图片左上角归一化坐标加透明点击区，win 下一关 x=16%～84%，lose 再来一局 x=14%～86%，两者 y=79%～95%。仅含素材，不含事件逻辑。

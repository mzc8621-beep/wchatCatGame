const PEOPLE = [
  ['mint', '薄荷', 'mint', '薄荷鲜奶', 'desk', 'wood', [
    ['试营业', '今天的第一杯，留给帮我挂招牌的人。'],
    ['杯底的小字', '翻过来看，我在杯底画了一只你。'],
    ['最后一盏灯', '打烊了。明天也来坐这个靠窗的位置吧。'],
  ]],
  ['orange', '橘大福', 'portrait_orange', '蜂蜜奶盖', 'bed', 'night', [
    ['午睡搭子', '我只闭眼五分钟。闹钟响了你也别动。'],
    ['半条小鱼', '枕头底下那半条，是给你留的。'],
    ['梦里的海', '梦到我们在海边开店，潮水送来小鱼干。'],
  ]],
  ['black', '黑闪', 'portrait_flash', '冰柠气泡', 'floor', 'night', [
    ['起跑线', '地毯上那两道印子？是我刹车留下的。'],
    ['等你一拍', '我把步子放慢一点，咱们一起过终点。'],
    ['夜跑地图', '楼顶那条近路，只有我和你知道。'],
  ]],
  ['milk', '奶盖', 'portrait_milk', '莓果双拼', 'desk', 'night', [
    ['临时演员', '我演认真工作，你演没看穿我。'],
    ['最佳配角', '灯一亮就开场，今天给你留了前排。'],
    ['谢幕礼', '今天不做假动作，真心给你鞠个躬。'],
  ]],
  ['snow', '糯米', 'portrait_rice', '茉莉奶茶', 'bed', 'plant', [
    ['小声问好', '我在杯垫下面写了句你好。'],
    ['多一把椅子', '我把椅子挪近了，你没发现吧？'],
    ['第一次带路', '这次跟我走，窗台的茉莉花开了。'],
  ]],
  ['tiger', '虎哥', 'portrait_tiger', '焦糖厚乳', 'chair', 'wood', [
    ['拆箱报告', '纸箱很结实，我只拆了一点点。'],
    ['值班记录', '你去歇会儿吧，门口交给我。'],
    ['私人印章', '这张合照我盖了爪印，正式批准收藏。'],
  ]],
].map(([id, name, image, drink, slot, style, cards]) => ({ id, name, image, drink, slot, style, cards }));
for (const p of require('./staff').slice(5)) {
  PEOPLE.push({...p,cards:[[p.title,p.line],[p.answers[0],p.ends[0]],[p.answers[1],p.ends[1]]]});
}
const STEPS = [2, 6, 12];
const EVENTS = [
  { name: '双份甜蜜', tip: '今日首杯额外获得 1 点亲密度', bonus: 1 },
  { name: '倒着点单', tip: '从右往左记，先放最右边的配料', reverse: true },
  { name: '下午茶会', tip: '今天每份订单多一味配料', extra: 1 },
  { name: '小费日', tip: '每位客人的首杯多送 5 金币', coins: 5 },
];
const INGREDIENTS = [
  ['鲜奶', '#D4EBFF', '#295E8C'], ['薄荷', '#BBEAD6', '#11614D'],
  ['蜜糖', '#FFE2A0', '#924813'], ['莓果', '#FFD0D6', '#A63256'],
];
module.exports = { PEOPLE, STEPS, EVENTS, INGREDIENTS };

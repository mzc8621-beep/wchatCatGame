const KIT_ASSET_PATHS = {
  ...require('./staff').slice(5).reduce((all,p)=> {
    all[p.image]='assets/kit/'+p.image+'.png';
    return all;
  },{}),
  moving:'assets/kit/moving.jpg',
  tower: 'assets/kit/tower.jpg',
  checkin: 'assets/kit/checkin.jpg',
  studio: 'assets/kit/studio.jpg',
  goods: 'assets/kit/goods.png',
  shopkeeper: 'assets/kit/shopkeeper.jpg',
  champion: 'assets/kit/champion.png',
  mint: 'assets/kit/mint.png',
  coffee_board: 'assets/kit/coffee_board.png',
  coffee_tool: 'assets/kit/coffee_tool.png',
  fish_tool: 'assets/kit/fish_tool.png',
  steel_tool: 'assets/kit/steel_tool.png',
  hint_tool: 'assets/kit/hint_tool.png',
  finger: 'assets/kit/finger.png',
  settings_panel: 'assets/kit/settings.png',
  album: 'assets/kit/album.png',
  daily_ticket: 'assets/kit/daily.png',
  share: 'assets/kit/share.jpg',
  win_clean: 'assets/kit/win_clean.png',
  star: 'assets/kit/star.png',
  empty: 'assets/kit/empty.png',
  tiger_blocked: 'assets/kit/tiger_blocked.png',
  portrait_orange: 'assets/kit/portrait_orange.png',
  portrait_flash: 'assets/kit/portrait_flash.png',
  portrait_milk: 'assets/kit/portrait_milk.png',
  portrait_rice: 'assets/kit/portrait_rice.png',
  portrait_tiger: 'assets/kit/portrait_tiger.png',
  acc_glasses: 'assets/kit/acc_glasses.png',
  acc_badge: 'assets/kit/acc_badge.png',
  acc_tie: 'assets/kit/acc_tie.png',
};

const WIN_STAR_LAYOUT = {
  centers: [
    { x: 0.35, y: 0.315 },
    { x: 0.50, y: 0.307 },
    { x: 0.65, y: 0.315 },
  ],
  size: 0.12,
  hotzone: { x: 0.15, y: 0.79, w: 0.70, h: 0.17 },
};

module.exports = {
  KIT_ASSET_PATHS,
  WIN_STAR_LAYOUT,
};

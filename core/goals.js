const {readProgress,currentLevelId,firstIncompleteStarLevel}=require('./progress');
const {readTasks,REWARD}=require('./tasks');
const levels=require('../data/levels');
const staff=require('../data/staff');

function goals(profile){
  const progress=readProgress(), tasks=readTasks();
  const missing=firstIncompleteStarLevel(progress);
  const campaign=profile.clears<levels.length
    ? ['推进主线 · 第 '+currentLevelId(progress)+' 关','封住所有出口路线，围住每只猫','levels']
    : missing ? ['补齐三星 · 第 '+missing+' 关','少用纸箱，挑战更高星级','levels',missing]
      : ['主线已满星','回到选关，挑战更少步数','levels'];
  const active=progress.wishes?.active && require('./wishes').view().people
    .flatMap(p=>p.routes).find(r=>r.active);
  const team=active
    ? [active.ready?'有回信待收':active.title,
      active.ready?'回到心愿簿，收下猫咪的回信':active.rule+' '+active.wins+'/'+active.need+' 关 · 亲密度 '+active.points+'/'+active.bond,'wishes']
    : profile.cats<staff.length
    ? ['认识猫咪员工 · '+profile.cats+'/'+staff.length,'翻开图鉴，查看员工的入职条件','book']
    : ['全员到齐','去茶水间，和猫咪培养感情','cafe'];
  const done=Number(!!tasks.clear)+Number(!!tasks.star)+Number(!!tasks.daily);
  const today=tasks.claimed ? ['今日任务已领奖','去成就墙，看看还有哪些徽章','achievements']
    : done===3 ? ['领取任务宝箱',REWARD+' 金币待领取','daily']
      : ['今日任务 · '+done+'/3','完成主线、三星和每日挑战','daily'];
  return done===3&&!tasks.claimed?[today,campaign,team]:[campaign,team,today];
}
module.exports=goals;

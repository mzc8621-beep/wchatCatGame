const Storage=require('./storage');
const ranks=[
  [1,'创业新人'],[5,'猫咪主管'],[10,'部门经理'],[15,'运营总监'],[20,'公司总经理'],
  [30,'集团董事长'],[40,'摸鱼克星'],[50,'猫咪商业大亨'],[60,'传说级老板']
];
const wardrobe={
  hair:['栗色短发','焦糖双丸子','午夜卷发'],
  suit:['薄荷背带','珊瑚卫衣','藏青西装','星月睡衣','金边礼服'],
  extra:['无配饰','圆框眼镜','猫耳帽','金冠'],
  prop:['空手','咖啡','文件夹','小鱼干'],
  role:['经营','亲和','挑战']
};
const needs={hair:[1,1,1],suit:[1,5,10,20,30],extra:[1,5,15,50],prop:[1,5,10,40],role:[15,15,15]};
function profile(){
  const progress=require('./progress'),ach=require('./achievements');
  const p=progress.readProgress(),codex=progress.readCodex();
  const clears=progress.clearedCount(p),stars=progress.bestStarSum(p);
  const wins=Math.max(clears,Number(ach.readStats().wins)||0);
  const cats=require('../data/staff').filter(t=>codex[t.id]).length;
  const badges=ach.listAchievements().filter(t=>t.unlockedAt).length;
  const days=require('./checkin').readCheckin().total;
  const street=require('./street').state();
  const stores=street.built.filter(Boolean).length;
  const visits=(street.sales||[]).reduce((sum,n)=>sum+n,0);
  const cards=require('./cafe').collectionSize(require('./cafe').readCafe());
  const wishes=require("./wishes");
  const letters=wishes.count(p.wishes);
  const xp=letters*wishes.XP+clears*12+stars*8+wins*5+cats*30+badges*40+days*15+stores*60+cards*12+visits*10;
  const level=Math.min(60,1+Math.floor(xp/100));
  const title=ranks.filter(r=>r[0]<=level).pop()[1];
  const next=ranks.find(r=>r[0]>level);
  const raw=Storage.get('owner')||{},look={};
  for(const key of Object.keys(wardrobe)){
    const n=raw[key];
    look[key]=Number.isInteger(n)&&needs[key][n]<=level?n:0;
  }
  return {letters,pin:wishes.pin(letters),headquarters:street.style||0,gifts:(street.points||[]).map(n=>n>=6),xp,level,title,next,look,role:level>=15?look.role:-1,clears,stars,cats,wins,days,badges,stores,cards,visits};
}
function equip(key,n){
  if(!Object.prototype.hasOwnProperty.call(needs,key)||!Number.isInteger(n))return false;
  try{
    const old=Storage.read('owner',{})||{};
    if(!(needs[key][n]<=profile().level))return false;
    return Storage.set('owner',{...old,[key]:n});
  }catch(_){return false;}
}
module.exports={ranks,wardrobe,needs,profile,equip};

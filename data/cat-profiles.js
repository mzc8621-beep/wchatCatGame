const CAT_PROFILES = {
  orange: {
    code: '007',
    job: '高级摸鱼工程师',
    years: '3 年',
    work: '12%',
    eat: '999%',
    dream: '带薪睡觉',
    hidden: '听见零食袋的声音瞬间苏醒',
  },
  black: {
    code: '017',
    job: '下班特种兵',
    years: '2 年',
    work: '41%',
    eat: '60%',
    dream: '准点消失在电梯口',
    hidden: '隔几个回合会突然连冲两步',
  },
  milk: {
    code: '023',
    job: '气氛组组长',
    years: '1 年',
    work: '28%',
    eat: '88%',
    dream: '把老板耍得团团转',
    hidden: '两条路一样近时会先做假动作',
  },
  snow: {
    code: '031',
    job: '社恐实习生',
    years: '半年',
    work: '76%',
    eat: '35%',
    dream: '不被人注意到就下班',
    hidden: '会跟着附近更勇敢的同事走',
  },
  tiger: {
    code: '001',
    job: '暴躁老员工 / 主管',
    years: '8 年',
    work: '55%',
    eat: '70%',
    dream: '今天谁也别想留我',
    hidden: '每局能撞碎一次普通纸箱',
  },
};

for (const p of require('./staff').slice(5)) {
  CAT_PROFILES[p.id]={ code:String(101+p.index),job:'特别员工',dream:p.ends[0],hidden:p.ends[1] };
}
module.exports = CAT_PROFILES;

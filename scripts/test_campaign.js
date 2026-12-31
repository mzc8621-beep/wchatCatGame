const assert=require('assert');
const levels=require('../data/levels');
const paths=require('./campaign_paths.json');
const {GameEngine}=require('../core/game-engine');
const {applyTool}=require('../core/turn-review');
const {calcStars}=require('../core/stars');
const saves=require('../core/match-save');
let total=0;
for(const l of levels){
  const fixed=[...l.walls,...l.cats.map(c=>c.pos),...l.exits,...(l.movers||[]).map(m=>[m.row,m.col])].map(String);
  assert.equal(new Set(fixed).size,fixed.length,'Overlapping pieces in '+l.id);
  const e=new GameEngine(l,{simulate:true});
  if(l.revision==='layout5'){
    const saved={id:'campaign:'+l.id,snapshot:e.capture()};
    const legacy=levels.forSave(l,saved);
    assert(!legacy.revision&&saves.matches(saved,'campaign',legacy));
    assert(!saves.matches(saved,'campaign',l));
  }
  let moved=false;
  for(const [tool,r,c] of paths[l.id]){
    const before=e.capture();
    assert(applyTool(e,tool,r,c).ok,'Illegal action in '+l.id);
    if(l.id===64&&e.movers[0].col!==3)moved=true;
    if(tool==='coffee'){
      assert.equal(e.obstaclesLeft,before.obstaclesLeft-1);
      assert.deepStrictEqual(e.cats.map(c=>[c.row,c.col]),before.cats.map(c=>[c.row,c.col]));
    }
    total++;
  }
  if(l.id===64)assert(moved);
  assert.equal(calcStars(e,l),3,'Three-star replay failed on '+l.id);
}
console.log('Three-star campaign replays:',levels.length,'levels,',total,'moves, no external inventory');

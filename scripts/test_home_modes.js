const assert = require('assert');
const Home = require('../pages/home');
const Arcade = require('../pages/arcade');
const Weekly = require('../pages/weekly');
const Endless = require('../pages/endless');

let menu;
global.wx = {
  getStorageSync: () => undefined,
  getMenuButtonBoundingClientRect: () => menu,
};
const ctx = new Proxy({ createLinearGradient: () => ({ addColorStop() {} }) },
  { get: (obj,key) => obj[key] || (() => {}) });
function touch(b) {
  return { changedTouches: [{ clientX:b.x+b.w/2, clientY:b.y+b.h/2 }] };
}
for (const [w,h,top,bottom] of [[320,568,20,568],[375,667,20,667],[390,844,47,810],[430,932,59,898]]) {
  menu = { left:w-96, top:top+4, bottom:top+36 };
  const app = {
    systemInfo:{windowWidth:w,windowHeight:h,safeArea:{top,bottom,left:0,right:w}},
    render(){},
    navigateTo(route,opts){ this.route=route; this.query=opts.query; },
  };
  for (const [name,route] of Object.entries({ daily:'daily', arcade:'arcade', levels:'levels', start:'game' })) {
    const home = new Home(app);
    home.layoutAll();
    const b=home.touchables.find(item=>item.name===name);
    assert(b && b.w>=44 && b.h>=44 && b.x>=0 && b.x+b.w<=w && b.y>menu.bottom && b.y+b.h<=bottom);
    const event=touch(b);
    home.onTouchStart(event);
    assert.equal(home.pressed.name,name);
    home.onTouchMove({changedTouches:[{clientX:0,clientY:0}]});
    home.onTouchEnd(event);
    assert(!app.route);
    home.onTouchStart(event);
    home.onTouchEnd(event);
    assert.equal(app.route,route);
    app.route=null;
  }
  const hub = new Arcade(app);
  hub.onResize();
  hub.render(ctx);
  for (const [i,route] of ['home','sprint','endless','boss','escape','weekly','season','studio'].entries()) {
    hub.touchables[i].onTap();
    assert.equal(app.route,route);
    if (route==='weekly'||route==='endless') {
      const child = new (route==='weekly'?Weekly:Endless)(app,app.query);
      child.onResize();
      child.state=route==='weekly'?require('../core/weekly').read():require('../core/endless').read();
      child.render(ctx);
      child.touchables[0].onTap();
      assert.equal(app.route,'arcade');
    }
  }
}
console.log('Home mode buttons, drag cancellation, arcade routes and back navigation passed');

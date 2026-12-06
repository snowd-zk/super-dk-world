// 브라우저 없이 게임 코드를 node vm 안에 불러오는 공용 샌드박스 (test_smoke.js, tools/reach_check.js가 쓴다)
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// 무엇을 불러도 조용히 받아 주는 가짜 DOM
function stub() {
  const fn = function () {};
  return new Proxy(fn, {
    get(t, k) {
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === 'width' || k === 'height' || k === 'offsetWidth' || k === 'clientWidth' || k === 'clientHeight') return 160;
      if (!(k in t)) t[k] = stub();
      return t[k];
    },
    set(t, k, v) { t[k] = v; return true; },
    apply() { return stub(); },
    construct() { return stub(); }
  });
}

function makeRunner(root) {
  const store = {};
  const sandbox = {
    console, Math, JSON, Date, Number, String, Object, Array, Set, Map, Symbol, Promise, parseFloat, parseInt, isNaN,
    setTimeout: () => 0, clearTimeout: () => {}, requestAnimationFrame: () => 0,
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    document: stub(), navigator: { maxTouchPoints: 0 }, location: { search: '', hostname: 'localhost', protocol: 'file:' },
    getComputedStyle: () => ({ getPropertyValue: () => '160px' }),
    innerWidth: 1280, innerHeight: 800
  };
  sandbox.window = sandbox;
  sandbox.window.addEventListener = () => {};
  sandbox.window.matchMedia = () => ({ matches: false });
  sandbox.module = undefined;
  vm.createContext(sandbox);
  for (const f of ['sprites', 'audio', 'levels', 'game', 'controls', 'render', 'ui']) {
    vm.runInContext(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'), sandbox, { filename: f + '.js' });
  }
  vm.runInContext(fs.readFileSync(path.join(root, 'tools', 'reach_explorer.js'), 'utf8'), sandbox, { filename: 'reach_explorer.js' });
  return (code) => vm.runInContext(code, sandbox);
}

module.exports = { makeRunner };

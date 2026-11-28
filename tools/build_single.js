// 태블릿용 단일 파일 만들기: index.html + js/*.js 를 HTML 하나로 합친다.
// 안드로이드 파일 관리자로 HTML을 열면 옆의 js/ 폴더를 못 읽기 때문에 필요하다.
// 실행: node tools/build_single.js   ->  super_dk_world_tablet.html 생성
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

let count = 0;
html = html.replace(/<script src="\.\/js\/([a-z_]+\.js)"><\/script>/g, (_, file) => {
  const code = fs.readFileSync(path.join(root, 'js', file), 'utf8');
  if (/<\/script/i.test(code)) throw new Error(file + ' 안에 </script 문자열이 있어 합칠 수 없습니다');
  count++;
  return `<script>/* ${file} */\n${code}\n</script>`;
});
if (count !== 7) throw new Error(`스크립트 7개를 기대했지만 ${count}개를 합쳤습니다`);

// 단일 파일로 열 때는 옆 파일(매니페스트·아이콘)이 없으므로 참조를 뺀다
html = html.replace(/\s*<link rel="(manifest|icon|apple-touch-icon)"[^>]*>/g, '');

const out = path.join(root, 'super_dk_world_tablet.html');
fs.writeFileSync(out, html);
console.log(`✔ ${path.basename(out)} 생성 (${(fs.statSync(out).size / 1024).toFixed(0)} KB, 스크립트 ${count}개 포함)`);

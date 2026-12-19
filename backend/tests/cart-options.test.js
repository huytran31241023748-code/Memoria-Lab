const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');const fs=require('node:fs');const path=require('node:path');
function adapter(){const scope={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../js/core/cart-options.js'),'utf8'),scope);return scope.window.MemoriaCartOptions;}
const product={options:[{group:'material',code:'GLOSSY',optionLabel:'Chất liệu',label:'Bóng'}, {group:'envelope',code:'NONE',optionLabel:'Phong bì',label:'Không'}, {group:'envelope',code:'KRAFT',optionLabel:'Phong bì',label:'Kraft'}]};
test('lựa chọn cố định vẫn có mã để chuyển giỏ/API; giữ nhãn cho giỏ cũ',()=>{
 const api=adapter();const codes=api.optionCodes(product,{'Phong bì':'Kraft'});
 assert.deepEqual(JSON.parse(JSON.stringify(codes)),{material:'GLOSSY',envelope:'KRAFT'});
 assert.deepEqual(JSON.parse(JSON.stringify(api.optionLabels(product,codes))),{'Chất liệu':'Bóng','Phong bì':'Kraft'});
});
// Kiểm tra hàm chuyển mã báo lỗi khi tên tùy chọn hoặc giá trị không còn hợp lệ.
test('lựa chọn lạ hoặc đã mất không bị âm thầm đổi sang giá trị khác',()=>{
 const api=adapter();assert.throws(()=>api.optionCodes(product,{'Phong bì':'Lạ'}));assert.throws(()=>api.optionCodes(product,{'Khác':'A'}));
});

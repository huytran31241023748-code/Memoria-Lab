// Tạo kỳ báo cáo, so sánh chỉ số và xuất CSV; giữ số tiền nguyên và phân biệt thiếu dữ liệu với số 0.
export const escapeText = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;",
})[ch]);
const number = new Intl.NumberFormat("vi-VN");
const dayMs = 86400000;
const shift = (day, delta) => new Date(Date.parse(day+"T00:00:00Z")+delta*dayMs).toISOString().slice(0,10);

export function period(preset, today) {
  const first = today.slice(0,8)+"01";
  if (preset === "month") return [first,today];
  if (preset === "lastMonth") {
    const end = shift(first,-1);
    return [end.slice(0,8)+"01",end];
  }
  if (preset === "yesterday") return [shift(today,-1),shift(today,-1)];
  return [shift(today,1-Number(preset)),today];
}
// Kỳ trước có cùng số ngày tính cả hai đầu và kết thúc ngay trước ngày bắt đầu kỳ hiện tại.
export function preceding(from,to) {
  return [shift(from,-1-(Date.parse(to)-Date.parse(from))/dayMs),shift(from,-1)];
}
export function changeLabel(current, previous) {
  if (current == null || previous == null || BigInt(previous) === 0n) return "Thiếu mốc so sánh";
  const diff = BigInt(current)-BigInt(previous);
  const magnitude = diff < 0n ? -diff : diff;
  const tenths = (magnitude*1000n+BigInt(previous)/2n)/BigInt(previous);
  return (diff>0n?"↑ ":diff<0n?"↓ ":"")+number.format(Number(tenths)/10)+"%";
}
export function csvReport(data, metrics) {
  const rows = [["Từ ngày","Đến ngày"],[data.filter.from,data.filter.to],[],
    ["Chỉ số","Giá trị","Đơn vị"],...Object.values(metrics).map(m=>[m.label,m.total(data),m.unit]),[],
    ["Ngày","Doanh thu VND","Đơn đã tạo","Đơn đã thanh toán","Giá trị đơn trung bình VND","Khách hàng mới","Sản phẩm bán"],
    ...data.daily.map(d=>[d.date,d.revenueVnd,d.orderCount,d.paidOrderCount,d.averageOrderValueVnd,d.newCustomers,d.soldProductsQuantity]),[],
    ["Trạng thái đơn","Số đơn"],...data.orderStatuses.map(d=>[d.label,d.count]),[],
    ["Sản phẩm","Số lượng","Giá trị VND"],...data.productSales.map(d=>[d.productName,d.quantity,d.valueVnd])];
  if (data.voucherUsage) rows.push([],["Lượt voucher trong kỳ","Giá trị giảm VND"],[data.voucherUsage.uses,data.voucherUsage.discountVnd]);
  if (data.reviewRatings) rows.push([],["Số sao","Đánh giá hiển thị"],...data.reviewRatings.map(r=>[r.stars,r.count]));
  if (data.heatmap) rows.push([],["Thứ (Thứ 2 = 0)","Giờ bắt đầu","Số đơn"],...data.heatmap.map(r=>[r.weekday,r.slot*3,r.orders]));
  function field(value) {
    let text = String(value ?? "");
    // Vô hiệu hóa tiền tố công thức trước khi escape CSV để mở bảng tính không thực thi nội dung người dùng.
    if (/^\s*[=@+\-]|^[\t\r\n]/.test(text)) text = "'"+text;
    return '"'+text.replaceAll('"','""')+'"';
  }
  return "\uFEFF"+rows.map(row=>row.map(field).join(",")).join("\r\n");
}

export function sparkline(values) {
  if (values.length < 2 || values.filter(v=>v!=null).length < 2) return "";
  const max = Math.max(1,...values.map(Number));
  let connected = false;
  const path = values.map((value,i) => {
    if (value == null) {connected=false;return "";}
    const cmd = connected ? "L" : "M";
    connected = true;
    return cmd+(i*78/(values.length-1)).toFixed(1)+" "+(19-18*Number(value)/max).toFixed(1);
  }).join(" ");
  return '<svg class="dash-spark" viewBox="0 0 80 20" aria-hidden="true"><path d="'+path+'"/></svg>';
}

export function reportCards(data) {
  const card = (title,desc,body) => '<section class="admin-dashboard-section"><h2>'+title+'</h2><p>'+desc+'</p>'+body+'</section>';
  const days=["Thứ 2","Thứ 3","Thứ 4","Thứ 5","Thứ 6","Thứ 7","CN"];
  let heat="Chưa có dữ liệu khung giờ.";
  if (data.heatmap) {
    const cells = new Map(data.heatmap.map(r=>[r.weekday*8+r.slot,r.orders]));
    const max = Math.max(1,...cells.values());
    heat='<div class="dash-heat"><span></span>'+Array.from({length:8},(_,s)=>'<small>'+s*3+'h</small>').join("")+
      days.map((day,d)=>'<small>'+day+'</small>'+Array.from({length:8},(_,s)=>{
        const count=cells.get(d*8+s)??0;
        const label=day+', '+s*3+'–'+(s*3+2)+'h · '+count+' đơn';
        return '<button type="button" aria-label="'+label+'" data-chart-tooltip="'+label+'" style="--heat:'+Math.ceil(count/max*100)+'%;--cell-ink:'+(count/max>.55?'white':'#642444')+'">'+(count||'')+'</button>';
      }).join("")).join("")+'</div><small>Số đơn '+[...new Set([0,...cells.values()])].sort((a,b)=>a-b).filter((v,i,a)=>i===0||i===a.length-1||i%Math.ceil(a.length/5)===0).map(v=>'<span class="heat-key"><i style="background:color-mix(in srgb,#923552 '+Math.ceil(v/max*100)+'%,#f9eaf0)"></i>'+v+'</span>').join("")+'</small>';
  }
  const voucher=data.voucherUsage;
  const vbody=voucher?'<div class="voucher-stats"><span>Lượt sử dụng trong kỳ<strong>'+number.format(voucher.uses)+'</strong></span><span>Tổng tiền giảm<strong>'+number.format(BigInt(voucher.discountVnd))+' ₫</strong></span></div>'+
    (voucher.uses===0?'<div class="voucher-empty"><strong>Chưa có lượt dùng voucher trong kỳ</strong><br>Bạn có thể chọn khoảng thời gian khác để xem thống kê.</div>':'')+
    voucher.top.map(v=>'<p><strong>'+escapeText(v.code)+'</strong> · '+v.uses+' lượt trong kỳ · '+(v.status==="active"?"Đang bật":"Tạm ngừng")+
      '<br>Tích lũy (đã dùng và đang giữ): '+number.format(v.usedCount)+(v.limit==null?' · Không giới hạn':' / '+v.limit+' <progress aria-label="Tỷ lệ sử dụng tích lũy" value="'+Math.min(v.usedCount,v.limit)+'" max="'+v.limit+'"></progress>')+'</p>').join(""):'Chưa có thống kê voucher.';
  let review="";
  if (data.reviewRatings) {
    const total=data.reviewRatings.reduce((s,r)=>s+r.count,0);
    const sum=data.reviewRatings.reduce((s,r)=>s+r.count*r.stars,0);
    review=card("Đánh giá khách hàng","Đánh giá đang hiển thị, tạo trong kỳ.",
      '<div class="review-body"><div class="review-score"><strong>'+(total?number.format(sum/total):'—')+'</strong><span class="review-stars" aria-hidden="true" style="--score:'+(total?sum/total*20:0)+'%">★★★★★</span><br>'+total+' đánh giá</div><div class="review-bars">'+
      [5,4,3,2,1].map(star=>{const count=data.reviewRatings.find(r=>r.stars===star)?.count??0;
        return '<div class="dash-rating">'+star+' ★ <progress aria-label="'+star+' sao" value="'+count+'" max="'+(total||1)+'"></progress> '+count+' · '+number.format(total?100*count/total:0)+'%</div>';}).join("")+
      '</div></div>'+ (Number.isSafeInteger(data.unansweredReviews) ? '<p data-unanswered-reviews>'+number.format(data.unansweredReviews)+' đánh giá chưa phản hồi</p>' : '') +'<a href="#reviews">Xem đánh giá ›</a>');
  }
  return '<div class="dash-pair">'+card("Khung giờ đặt hàng","Đơn chưa hủy trong kỳ · giờ Việt Nam",heat)+
    card("Đơn hàng gần đây","5 đơn mới nhất · mọi thời điểm",'<div data-dash-recent></div><a href="#orders">Xem tất cả ›</a>')+
    '</div><div class="dash-pair">'+card("Hiệu quả Voucher","Lượt đã dùng trong kỳ, loại đơn hủy và lượt đã hoàn.",vbody+'<a href="#vouchers">Xem voucher ›</a>')+review+'</div>';
}

export function seriesFor(mode,metrics,previous) {
  const keys = mode === "overview" ? ["orders","revenue"] : ["orders","paid"].includes(mode)?["orders","paid"]:[mode];
  return keys.flatMap(key=>{
    const metric=metrics[key];
    const current={key,label:metric.label,field:metric.field,unit:metric.unit,axis:metric.currency?"VND":metric.unit,
      line:Boolean(metric.currency),prior:false};
    return previous?[current,{...current,key:key+"-previous",label:metric.label+" · kỳ trước",line:true,prior:true}]:[current];
  });
}
export function analysisChart(days,previous,series,width,height) {
  const left=52,right=width-54,bottom=height-32,top=24;
  const axes=[...new Set(series.map(s=>s.axis))];
  const values=(s,i)=>(s.prior?previous?.daily:days)?.[i]?.[s.field];
  const limits=new Map(axes.map(axis=>[axis,Math.max(1,...series.filter(s=>s.axis===axis).flatMap(s=>days.map((_,i)=>Number(values(s,i)??0))))]));
  const step=(right-left)/days.length;
  const x=i=>left+(i+.5)*step;
  const y=(s,v)=>bottom-(bottom-top)*Number(v)/limits.get(s.axis);
  let svg=axes.map((a,i)=>[0,1,2].map(k=>'<text x="'+(i?right+3:left-3)+'" y="'+(bottom-(bottom-top)*k/2)+'" text-anchor="'+(i?'start':'end')+'">'+
    escapeText(Intl.NumberFormat("vi-VN",{notation:"compact"}).format(limits.get(a)*k/2))+'</text>').join("")+
    '<text x="'+(i?right:left)+'" y="13" text-anchor="'+(i?'end':'start')+'">'+escapeText(a)+'</text>').join("");
  const bars=series.filter(s=>!s.line);
  for(const [index,s] of series.entries()) {
    let path="",connected=false,marks="";
    days.forEach((d,i)=>{
      const value=values(s,i);
      if(value==null){connected=false;return;}
      const label=escapeText((s.prior?previous.daily[i].date:d.date)+" · "+s.label+" · "+number.format(BigInt(value))+" "+s.unit);
      const attr=' tabindex="0" data-chart-tooltip="'+label+'" aria-label="'+label+'"';
      if(s.line){
        path+=(connected?" L":" M")+x(i)+" "+y(s,value);connected=true;
        marks+='<circle cx="'+x(i)+'" cy="'+y(s,value)+'" r="3"'+attr+'/>';
      }else{
        const bar=Math.min(38,step*.7)/bars.length;
        marks+='<rect x="'+(x(i)+bar*(bars.indexOf(s)-bars.length/2))+'" y="'+y(s,value)+'" width="'+bar+'" height="'+(bottom-y(s,value))+'"'+attr+'/>';
      }
    });
    // Giữ nét vẽ cũ khi thêm selector vì class dùng chung có màu và độ dày riêng.
    svg+='<g fill="'+(s.line?(index%2?'#853453':'#a54968'):'#efaac2')+'">'+(s.line?'<path class="admin-dashboard-line" style="stroke:currentColor;stroke-width:1" d="'+path+'" fill="none" stroke="currentColor" '+(s.prior?'stroke-dasharray="5 4"':'')+'/>':'')+marks+'</g>';
  }
  const gap=Math.max(1,Math.ceil(days.length/Math.max(2,Math.floor((right-left)/52))));
  svg+=days.map((d,i)=>i%gap?'':'<text x="'+x(i)+'" y="'+(height-9)+'" text-anchor="middle">'+d.date.slice(8)+'/'+d.date.slice(5,7)+'</text>').join("");
  return '<svg class="admin-dashboard-chart dash-analysis" role="img" aria-label="Biểu đồ phân tích" viewBox="0 0 '+width+' '+height+'">'+svg+'</svg>';
}
export function analysisTable(data,previous,series) {
  return '<table class="admin-dashboard-table"><thead><tr><th>Ngày</th>'+(previous?'<th>Ngày kỳ trước</th>':'')+
    series.map(s=>'<th>'+escapeText(s.label)+' ('+escapeText(s.unit)+')</th>').join("")+'</tr></thead><tbody>'+
    data.daily.map((d,i)=>'<tr><th>'+d.date+'</th>'+(previous?'<td>'+previous.daily[i].date+'</td>':'')+series.map(s=>{
      const v=(s.prior?previous.daily[i]:d)[s.field];
      return '<td>'+(v==null?'—':number.format(BigInt(v)))+'</td>';}).join("")+'</tr>').join("")+'</tbody></table>';
}

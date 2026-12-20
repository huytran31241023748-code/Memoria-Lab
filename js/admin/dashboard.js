// Điều phối Dashboard từ dữ liệu API: bộ lọc ngày, biểu đồ, so sánh kỳ và các trạng thái tải/lỗi.
import { period, preceding, changeLabel, csvReport,  reportCards, seriesFor, analysisChart, analysisTable } from "./dashboard-report.js";
import { orderPreview } from "./orders.js";
import { chartEntrance, dashboardEntrance, reveal } from "./motion.js";

const formatter = new Intl.NumberFormat("vi-VN");
const moneyFormatter = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });

const ORDER_STATUS_LABELS = Object.freeze({
  awaiting_payment: "Chờ thanh toán",
  pending_review: "Chờ duyệt (trạng thái cũ)",
  needs_revision: "Cần chỉnh sửa (trạng thái cũ)",
  approved: "Chờ sản xuất",
  in_production: "Đang sản xuất",
  handed_over: "Đã bàn giao",
  completed: "Hoàn thành",
});

const ACTION_PRESENTATION = Object.freeze({
  failedPrintFiles: { label: "Dòng đơn có thành phẩm lỗi", href: "#print" },
  paidOrdersMissingReadyFiles: { label: "Đơn đã thanh toán thiếu file sẵn sàng", href: "#print" },
  paymentsNeedingReconciliation: { label: "Thanh toán cần đối soát", href: "#payments" },
  newContactRequests: { label: "Yêu cầu liên hệ mới", href: "#contacts" },
});

const KPI_ICONS = Object.freeze({
  revenue: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10m3-7.5c0-1.1-1.3-2-3-2s-3 .9-3 2 1.3 2 3 2 3 .9 3 2-1.3 2-3 2-3-.9-3-2"/>',
  orders: '<path d="M4 5h16M4 12h16M4 19h16"/><circle cx="2.5" cy="5" r=".5"/><circle cx="2.5" cy="12" r=".5"/><circle cx="2.5" cy="19" r=".5"/>',
  paid: '<circle cx="12" cy="12" r="8"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
  average: '<path d="M5 18V9m7 9V5m7 13v-6"/><path d="M3 19h18"/>',
  customers: '<circle cx="9" cy="8" r="3"/><path d="M3 19v-1a6 6 0 0 1 12 0v1M16 5.5a3 3 0 0 1 0 5.8M18 14a5 5 0 0 1 3 4.5"/>',
  sold: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4.5 7.7 7.5 4.2 7.5-4.2M12 12v9"/>',
  waiting: '<path d="M3 7h11v10H3zM14 10h4l3 3v4h-7z"/><circle cx="7" cy="18" r="1.5"/><circle cx="18" cy="18" r="1.5"/>',
  unpaid: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18m-13 5h4"/>',
});

function h(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function todayInVietnam(date = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(date);
}

function shiftDate(date, days) {
  const timestamp = Date.parse(`${date}T00:00:00.000Z`) + days * 24 * 60 * 60 * 1000;
  return new Date(timestamp).toISOString().slice(0, 10);
}

function money(value) {
  return `${moneyFormatter.format(BigInt(value))} ₫`;
}


const KPIS = Object.freeze({
  revenue: {
    label: "Doanh thu VNPay Sandbox",
    field: "revenueVnd",
    total: data => data.revenue.grossVnd,
    currency: true,
    unit: "VND",
    description: "Doanh thu gộp trước hoàn tiền, theo ngày thanh toán VNPay Sandbox đã xác thực.",
  },
  orders: {
    label: "Đơn đã tạo",
    field: "orderCount",
    total: data => data.totalOrders,
    unit: "đơn",
    description: "Đơn không hủy, tính theo ngày tạo đơn.",
  },
  paid: {
    label: "Đơn đã thanh toán",
    field: "paidOrderCount",
    total: data => data.paidOrderCount,
    unit: "đơn",
    description: "Số đơn đóng góp doanh thu, tính theo ngày thanh toán VNPay Sandbox đã xác thực.",
  },
  average: {
    label: "Giá trị đơn trung bình",
    field: "averageOrderValueVnd",
    total: data => data.averageOrderValueVnd,
    currency: true,
    unit: "VND/đơn",
    description: "Doanh thu từng ngày chia số đơn đóng góp doanh thu cùng ngày. Thẻ KPI dùng tổng cả kỳ.",
  },
  customers: {
    label: "Khách hàng mới",
    field: "newCustomers",
    total: data => data.newCustomers,
    unit: "khách hàng",
    description: "Tài khoản Customer mới, tính theo ngày tạo tài khoản.",
  },
  sold: {
    label: "Sản phẩm đã bán",
    product: true,
    total: data => data.soldProductsQuantity,
    unit: "sản phẩm/đơn vị combo",
    description: "Số lượng theo sản phẩm, từ đơn không hủy có thanh toán hợp lệ trong khoảng chọn. SP8 tính theo combo.",
  },
  waiting: {
    label: "Sản phẩm chờ giao",
    total: data => data.readyToShip.totalQuantity,
    unit: "sản phẩm/đơn vị combo",
    description: "Số lượng hiện sẵn sàng giao, theo sản phẩm trong các đơn không hủy tạo trong khoảng chọn.",
  },
  unpaid: {
    label: "Đơn chưa thanh toán",
    field: "unpaidOrders",
    total: data => data.unpaidOrders,
    unit: "đơn",
    description: "Đơn không hủy hiện chưa thanh toán, nhóm theo ngày tạo. Số liệu phản ánh trạng thái hiện tại của nhóm đơn.",
  },
});

function metricValue(metric, value) {
  if (value === null) return "Không phát sinh đơn";
  return metric.currency ? money(value) : formatter.format(value);
}

// Quy đổi các điểm dữ liệu theo số ngày và thang đo của chỉ số. Bảng dữ liệu đi kèm dùng cùng tập điểm với biểu đồ.
function renderDailyChart(points, metric, width, height) {
  const grouped = metric === KPIS.orders || metric === KPIS.paid;
  const lineMode = metric === KPIS.revenue || metric === KPIS.average;
  const series = grouped ? [
    { key: 'orders', label: 'Đơn đã tạo · theo ngày tạo đơn', values: points.map(p => p.orders), tone: 'created' },
    { key: 'paid', label: 'Đơn đã thanh toán · theo ngày thanh toán', values: points.map(p => p.paid), tone: 'paid' },
  ] : [{ key: Object.keys(KPIS).find(key => KPIS[key] === metric), label: metric.label, values: points.map(p => p.value), tone: 'primary' }];
  const values = series.flatMap(s => s.values).map(v => BigInt(v ?? 0));
  const highest = values.reduce((a, b) => b > a ? b : a, 0n);
  if (!points.length || (metric === KPIS.average ? points.every(p => p.value === null) : highest === 0n)) {
    return '<p class="admin-dashboard-empty">Không có dữ liệu cho chỉ số này trong khoảng ngày đã chọn.</p>';
  }
  const left = width < 450 ? 72 : 76, right = 16, top = 16, bottom = 30;
  const plotWidth = width - left - right, plotHeight = height - top - bottom;
  const rawStep = (highest + 3n) / 4n || 1n;
  const magnitude = 10n ** BigInt(rawStep.toString().length - 1);
  const interval = [10n, 20n, 25n, 50n, 100n].map(s => s * magnitude / 10n).find(s => s >= rawStep);
  const tickCount = Math.max(1, Number((highest + interval - 1n) / interval)), maximum = interval * BigInt(tickCount);
  const step = plotWidth / points.length;
  const y = value => top + plotHeight - Number(BigInt(value ?? 0) * 10000n / maximum) / 10000 * plotHeight;
  const ticks = Array.from({length:tickCount+1},(_,i)=>{
    const value=interval*BigInt(tickCount-i),pos=top+i*plotHeight/tickCount;
    const text=value>=1000000n?formatter.format(Number(value)/1000000)+' triệu':value>=1000n?formatter.format(Number(value)/1000)+' nghìn':formatter.format(value);
    return `<line class="admin-dashboard-chart-grid" x1="${left}" y1="${pos}" x2="${width-right}" y2="${pos}"/><text class="admin-dashboard-chart-axis-label" x="${left-8}" y="${pos+4}" text-anchor="end">${h(text)}</text>`;
  }).join('');
  let artwork='';
  if(lineMode){
    let path='',previous=false;
    for(const [i,p]of points.entries()){
      if(p.value===null){previous=false;continue;}
      path+=`${previous?' L':' M'}${left+(i+.5)*step} ${y(p.value)}`;previous=true;
    }
    artwork=`<path class="admin-dashboard-line" d="${path}"/>`;
    if(metric===KPIS.revenue)artwork=`<path class="admin-dashboard-area" d="${path} L${left+(points.length-.5)*step} ${top+plotHeight} L${left+.5*step} ${top+plotHeight} Z"/>`+artwork;
    artwork+=points.map((p,i)=>p.value===null?'':`<circle tabindex="0" role="img" data-chart-tooltip="${h(p.label+' · '+metricValue(metric,p.value))}" aria-label="${h(p.label+' · '+metricValue(metric,p.value))}" cx="${left+(i+.5)*step}" cy="${y(p.value)}" r="4"><title>${h(p.label+' · '+metricValue(metric,p.value))}</title></circle>`).join('');
  }else{
    const barWidth=Math.min(grouped?28:60,step*(grouped ? 0.32 : 0.65));
    artwork=series.map((s,index)=>`<g data-series="${s.key}" class="admin-dashboard-series-${s.tone}">${points.map((p,i)=>{
      const value=s.values[i],barHeight=value>0?Math.max(2,top+plotHeight-y(value)):0;
      const x=left+(i+.5)*step+(grouped?(index===0?-barWidth-1:1):-barWidth/2);
      const label=p.label+' · '+s.label+' · '+metricValue(metric,value);
      return `<rect tabindex="0" role="img" aria-label="${h(label)}" data-chart-tooltip="${h(label)}" x="${x}" y="${top+plotHeight-barHeight}" width="${barWidth}" height="${barHeight}" rx="2"><title>${h(label)}</title></rect>`;
    }).join('')}</g>`).join('');
  }
  const gap=Math.max(1,Math.ceil(points.length/Math.max(2,Math.floor(plotWidth/55)))),last=points.length-1;
  const labels=points.map((p,i)=>i===last||(i%gap===0&&last-i>=gap)?`<text x="${left+(i+.5)*step}" y="${height-8}" text-anchor="middle">${h(p.label.slice(8)+'/'+p.label.slice(5,7))}</text>`:'').join('');
  return `<svg class="admin-dashboard-chart" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="admin-dashboard-chart-title"><defs><linearGradient id="dash-area" x2="0%" y2="100%"><stop stop-color="#e698b5" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></linearGradient></defs><g>${ticks}</g><g class="admin-dashboard-chart-bars">${artwork}</g><g class="admin-dashboard-chart-labels">${labels}</g></svg>`;
}

function renderProductChart(points, metric) {
  if (!points.length || points.every(p => p.value === 0)) return '<p class="admin-dashboard-empty">Chưa có sản phẩm cho chỉ số này trong khoảng ngày đã chọn.</p>';
  const maximum = Math.max(1, ...points.map(p => p.value));
  return `<ul class="admin-dashboard-product-chart" aria-label="${h(metric.label)} theo sản phẩm">${points.map(p=>{
    const unit=p.productId===8?'combo':'sản phẩm',label=p.label+' · '+formatter.format(p.value)+' '+unit;
    return `<li><span>${h(p.label)} <small>SP${p.productId}</small></span><strong>${formatter.format(p.value)} ${unit}</strong><progress tabindex="0" data-chart-tooltip="${h(label)}" max="${maximum}" value="${p.value}" aria-label="${h(label)}"></progress></li>`;
  }).join('')}</ul>`;
}

function renderKpis(data, mode) {
  return `<div class="admin-dashboard-kpis" role="group" aria-label="Chỉ số biểu đồ">
    ${Object.entries(KPIS).map(([key, metric]) => `<button type="button" class="admin-dashboard-card${key === "revenue" ? " admin-dashboard-card--revenue" : ""}"
      data-dashboard-kpi="${key}" aria-pressed="${key === mode}" aria-controls="admin-dashboard-chart-panel">
      <span class="admin-dashboard-card-icon" aria-hidden="true"><svg viewBox="0 0 24 24">${KPI_ICONS[key]}</svg></span>
      <span class="admin-dashboard-card-label">${key==="revenue"?"Doanh thu":h(metric.label)}</span>
      <strong data-count="${h(String(metric.total(data)))}" data-suffix="${metric.currency ? ' ₫' : ''}">${h(metricValue(metric, metric.total(data)))}</strong>
      <small data-change>${["waiting","unpaid"].includes(key)?"Hiện tại":""}</small>
    </button>`).join("")}
  </div>`;
}

function chartPoints(data, metric) {
  if (metric === KPIS.sold) return data.productSales.map(product => ({
    label: product.productName, value: product.quantity, productId: product.productId,
  }));
  return metric.field
    ? data.daily.map(day => ({ label: day.date, value: day[metric.field], orders: day.orderCount, paid: day.paidOrderCount }))
    : data.readyToShip.products.map(product => ({
      label: product.productName, value: product.quantity, productId: product.productId,
    }));
}

function renderMetricTable(points, metric) {
  if (!points.length) return '<p class="admin-dashboard-empty">Chưa có sản phẩm trong khoảng ngày này.</p>';
  if (metric === KPIS.orders || metric === KPIS.paid) return `<table class="admin-dashboard-table"><thead><tr><th scope="col">Ngày (Hồ Chí Minh)</th><th scope="col">Đơn đã tạo (ngày tạo đơn)</th><th scope="col">Đơn đã thanh toán (ngày thanh toán)</th></tr></thead><tbody>${points.map(p=>`<tr><th scope="row">${h(p.label)}</th><td>${formatter.format(p.orders)}</td><td>${formatter.format(p.paid)}</td></tr>`).join('')}</tbody></table>`;
  return `<table class="admin-dashboard-table"><thead><tr><th scope="col">${metric.field?'Ngày (Hồ Chí Minh)':'Sản phẩm'}</th><th scope="col">Giá trị (${h(metric.unit)})</th></tr></thead><tbody>${points.map(p=>`<tr><th scope="row">${h(p.label)}${metric.field?'':` (SP${p.productId})`}</th><td>${h(metricValue(metric,p.value))}</td></tr>`).join('')}</tbody></table>`;
}

function renderOrderStatuses(statuses) {
  const total=statuses.reduce((sum,item)=>sum+item.count,0);
  if(!total)return '<p class="admin-dashboard-empty">Chưa có đơn trong khoảng ngày này.</p>';
  const colors={awaiting_payment:'#c28a21',pending_review:'#7584b6',needs_revision:'#cc704d',approved:'#ac87c7',in_production:'#a84868',handed_over:'#5d91b2',completed:'#459576'};
  let offset=0;
  const segments=statuses.filter(item=>item.count>0).map(item=>{
    const percentage=item.count/total*100;
    const segment=`<circle tabindex="0" data-chart-tooltip="${h(item.label)} · ${item.count} đơn · ${formatter.format(percentage)}%" data-status="${item.status}" cx="80" cy="80" r="55" pathLength="100" fill="none" stroke="${colors[item.status]}" stroke-width="18" stroke-dasharray="${percentage} ${100-percentage}" stroke-dashoffset="${-offset}" transform="rotate(-90 80 80)"><title>${h(item.label)}: ${formatter.format(item.count)} đơn</title></circle>`;
    offset+=percentage;return segment;
  }).join('');
  return `<div class="admin-dashboard-donut"><svg data-status-ring viewBox="0 0 160 160" role="img" aria-label="Phân bố ${formatter.format(total)} đơn không hủy"><circle cx="80" cy="80" r="55" fill="none" stroke="#f4edf1" stroke-width="18"/>${segments}</svg><div class="admin-dashboard-donut-total" aria-hidden="true"><strong data-status-total>${formatter.format(total)}</strong><span>đơn hàng</span></div></div>
    <ul class="admin-dashboard-status-list">${statuses.map(item=>`<li tabindex="0" data-chart-tooltip="${h(item.label)} · ${item.count} đơn · ${formatter.format(item.count/total*100)}%" class="admin-dashboard-order-status" data-status="${h(item.status)}"><i style="background:${colors[item.status]}" aria-hidden="true"></i><span>${h(item.label)}</span><strong>${formatter.format(item.count)} đơn</strong><small>${formatter.format(Math.round(item.count/total*1000)/10)}%</small></li>`).join('')}</ul>`;
}

function sortedSales(data, sort) {
  return [...data.productSales].sort((a, b) => {
    const primaryA = sort === "value" ? BigInt(a.valueVnd) : BigInt(a.quantity);
    const primaryB = sort === "value" ? BigInt(b.valueVnd) : BigInt(b.quantity);
    return primaryA === primaryB ? a.productId - b.productId : primaryA > primaryB ? -1 : 1;
  });
}

function renderSales(data, sort) {
  const total = BigInt(data.productSalesTotalVnd), items = sortedSales(data, sort).slice(0, 4);
  if (!items.length) return '<p class="admin-dashboard-empty">Chưa có sản phẩm bán trong khoảng ngày này.</p>';
  const maximum = items.reduce((max,item)=>{const value=BigInt(sort==='value'?item.valueVnd:item.quantity);return value>max?value:max;},1n);
  return `<ol class="admin-dashboard-sales">${items.map((item,index)=>{
    const share=total>0n?Number(BigInt(item.valueVnd)*10000n/total)/100:0;
    const metric=sort==='value'?money(item.valueVnd):formatter.format(item.quantity)+(item.productId===8?' combo':' sản phẩm');
    const ratio=Number(BigInt(sort==='value'?item.valueVnd:item.quantity)*10000n/maximum)/100;
    return `<li tabindex="0"><span class="admin-dashboard-rank">${String(index+1).padStart(2,'0')}</span>
      ${item.imagePath?`<img class="admin-dashboard-product-image" src="/${h(item.imagePath)}" alt="" width="36" height="36">`:'<span class="admin-dashboard-product-placeholder" aria-hidden="true"></span>'}
      <span class="admin-dashboard-sale-name"><strong>${h(item.productName)}</strong><small>SP${item.productId} · Đã bán: ${formatter.format(item.quantity)} ${item.productId===8?'combo':'sản phẩm'}</small></span>
      <span class="admin-dashboard-sale-value"><strong>${money(item.valueVnd)}</strong><small>${formatter.format(share)}% tổng giá trị sản phẩm</small></span>
      <progress data-sales-bar tabindex="0" max="100" value="${ratio}" aria-label="${h(item.productName)}" aria-valuetext="${h(metric)}" data-chart-tooltip="${h(metric)}"></progress></li>`;
  }).join('')}</ol>`;
}

function renderSeriesLegend(mode) {
  return ['orders','paid'].includes(mode)?'<span class="is-created">Đơn đã tạo · theo ngày tạo đơn</span><span class="is-paid">Đơn đã thanh toán · theo ngày thanh toán VNPay Sandbox</span>':'';
}

function renderActions(actions) {
  return `<ul class="admin-dashboard-action-list">${[...actions].sort((a,b)=>(b.available?b.count:-1)-(a.available?a.count:-1)).map(action => {
    const presentation = ACTION_PRESENTATION[action.key];
    const count = action.available ? formatter.format(action.count) : "Chưa kết nối dữ liệu";
    return `<li><a class="admin-dashboard-action" data-action-key="${h(action.key)}" href="${presentation.href}">
      <span class="admin-dashboard-action-icon" aria-hidden="true"><svg viewBox="0 0 24 24">${KPI_ICONS[({failedPrintFiles:"sold",paidOrdersMissingReadyFiles:"orders",paymentsNeedingReconciliation:"paid",newContactRequests:"customers"})[action.key]]}</svg></span>
      <span class="admin-dashboard-action-copy"><strong>${h(presentation.label)}</strong></span>
      <span class="admin-dashboard-action-count${!action.available ? " is-unavailable" : action.count === 0 ? " is-zero" : ""}">${h(count)}</span>
      <span class="admin-dashboard-action-arrow" aria-hidden="true">›</span>
    </a></li>`;
  }).join("")}</ul>`;
}


function controlIcon(path) {
  return '<svg class="dash-control-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>';
}
function renderResults(data, mode, salesSort) {
  const formatDate=date=>date.split('-').reverse().join('/');
  return `${renderKpis(data,mode)}<div class="admin-dashboard-overview"><div class="admin-dashboard-row admin-dashboard-row--primary">
    <section class="admin-dashboard-section" id="admin-dashboard-chart-panel" aria-labelledby="admin-dashboard-chart-title">
      <div class="admin-dashboard-section-heading"><div><h2 id="admin-dashboard-chart-title" class="admin-dashboard-chart-title"></h2>
        <p data-dashboard-description class="admin-visually-hidden"></p>
        <p><span data-dashboard-range>${formatDate(data.filter.from)} – ${formatDate(data.filter.to)} · Giờ Việt Nam</span><span data-dashboard-unit></span></p></div>
        <div class="dash-chart-controls"><label><select aria-label="Chế độ biểu đồ" data-chart-mode><option value="overview">Tổng quan</option>${Object.entries(KPIS).map(([k,m])=>'<option value="'+k+'">'+h(m.label)+'</option>').join("")}</select></label><button type="button" class="btn btn--secondary admin-dashboard-table-button" aria-haspopup="dialog" data-dashboard-open-table>Bảng số liệu</button><button type="button" data-expand aria-label="Phóng to biểu đồ" title="Phóng to biểu đồ">⛶</button></div></div>
      <div data-dashboard-series-legend class="admin-dashboard-series-legend"></div><div class="admin-dashboard-chart-frame" data-dashboard-chart></div>
    </section>
    <section aria-labelledby="admin-dashboard-status-heading" class="admin-dashboard-section admin-dashboard-status">
      <div class="admin-dashboard-section-heading"><div><h2 id="admin-dashboard-status-heading">Trạng thái đơn hàng</h2><p>Đơn không hủy tạo trong khoảng chọn · trạng thái hiện tại.</p></div></div>
      ${renderOrderStatuses(data.orderStatuses)}
    </section>
    </div><div class="admin-dashboard-row admin-dashboard-row--secondary">
    <section class="admin-dashboard-section admin-dashboard-best" aria-labelledby="admin-dashboard-best-heading">
      <div class="admin-dashboard-section-heading"><div><h2 id="admin-dashboard-best-heading">Sản phẩm bán chạy</h2></div>
      <label class="admin-dashboard-sort"><select aria-label="Xếp theo" data-sales-sort><option value="quantity" ${salesSort==='quantity'?'selected':''}>Số lượng bán</option><option value="value" ${salesSort==='value'?'selected':''}>Giá trị bán</option></select></label></div>
      <p class="admin-dashboard-sale-note admin-visually-hidden">Thanh ngang theo lựa chọn xếp hạng · giá trị sản phẩm trước voucher</p><div data-sales-list>${renderSales(data,salesSort)}</div>
    </section>
    <section class="admin-dashboard-section admin-dashboard-actions" aria-labelledby="admin-dashboard-actions-heading">
      <div class="admin-dashboard-section-heading"><div><h2 id="admin-dashboard-actions-heading">Cần xử lý</h2></div><span class="dash-current" tabindex="0" data-chart-tooltip="Không phụ thuộc bộ lọc ngày">Hiện tại</span></div>${renderActions(data.actionItems)}
    </section></div>${reportCards(data)}</div><dialog data-zoom-dialog aria-label="Biểu đồ phân tích phóng to"></dialog>`;
}

// Kiểm tra đủ cấu trúc và số liệu API trước khi vẽ; không biến phản hồi thiếu trường thành chỉ số 0.
function validResponse(data, from, to) {
  const count = value => Number.isSafeInteger(value) && value >= 0;
  const moneyValue = value => typeof value === "string" && /^\d+$/.test(value);
  const imagePath = value => value === null
    || (typeof value === "string" && /^images\/products\/[A-Za-z0-9._/-]+$/.test(value)
      && !value.split("/").includes(".."));
  const productRows = (rows, withImage = false) => Array.isArray(rows) && rows.every(item =>
    item && count(item.productId) && typeof item.productName === "string" && item.productName.length > 0
      && count(item.quantity) && (!withImage || imagePath(item.imagePath)));
  const expectedActions = Object.keys(ACTION_PRESENTATION);
  const validActions = Array.isArray(data?.actionItems) && data.actionItems.length === expectedActions.length
    && data.actionItems.every(item => {
      if (!item || typeof item.key !== "string" || typeof item.available !== "boolean") return false;
      const presentation = ACTION_PRESENTATION[item.key];
      return presentation && item.label === presentation.label && item.href === presentation.href
        && (item.available
          ? count(item.count)
          : item.count === null);
    })
    && new Set(data.actionItems.map(item => item.key)).size === expectedActions.length;
  const expectedDays = Math.floor((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`))
    / (24 * 60 * 60 * 1000)) + 1;
  if (!data || !data.filter || data.filter.from !== from || data.filter.to !== to
    || data.filter.timeZone !== "Asia/Ho_Chi_Minh"
    || data.units?.currency !== "VND" || typeof data.units.productQuantity !== "string"
    || !data.revenue || !moneyValue(data.revenue.grossVnd) || typeof data.revenue.label !== "string"
    || !count(data.totalOrders) || !count(data.paidOrderCount) || !moneyValue(data.averageOrderValueVnd)
    || !count(data.newCustomers) || !count(data.soldProductsQuantity) || !count(data.unpaidOrders)
    || !Array.isArray(data.daily) || data.daily.length !== expectedDays
    || data.daily.some((day, index) => !day || day.date !== shiftDate(from, index)
      || !moneyValue(day.revenueVnd) || !count(day.orderCount) || !count(day.paidOrderCount)
      || !count(day.newCustomers) || !count(day.soldProductsQuantity) || !count(day.unpaidOrders)
      || (day.paidOrderCount === 0
        ? day.averageOrderValueVnd !== null
        : !moneyValue(day.averageOrderValueVnd)))
    || !Array.isArray(data.orderStatuses)
    || data.orderStatuses.some(item => !item || !ORDER_STATUS_LABELS[item.status]
      || item.label !== ORDER_STATUS_LABELS[item.status] || !count(item.count))
    || new Set(data.orderStatuses.map(item => item.status)).size !== data.orderStatuses.length
    || !productRows(data.bestSellingProducts, true)
    || !productRows(data.productSales, true) || !moneyValue(data.productSalesTotalVnd)
    || data.productSales.some(row => !moneyValue(row.valueVnd))
    || data.productSales.reduce((sum, row) => sum + BigInt(row.valueVnd), 0n).toString() !== data.productSalesTotalVnd
    || !data.readyToShip || !count(data.readyToShip.totalQuantity)
    || typeof data.readyToShip.label !== "string" || !productRows(data.readyToShip.products)
    || !validActions) {
    return false;
  }
  return true;
}

export function loadAdminDashboard(root = document) {
  const panel = root.matches?.('[data-admin-panel="dashboard"]')
    ? root : root.querySelector('[data-admin-panel="dashboard"]');
  const content = panel?.querySelector("#admin-dashboard-content");
  if (!panel || !content || content.dataset.mounted === "true") return;
  content.dataset.mounted = "true";
  content.innerHTML = `<form class="admin-dashboard-filter" novalidate>
    <details class="dash-period"><summary>${controlIcon("M4 6h16v15H4z M8 3v6 M16 3v6 M4 11h16")} <span data-period-label></span> ${controlIcon("M6 9l6 6 6-6")}</summary><div class="dash-period-menu"><label>Khoảng thời gian<select name="preset"><option value="1">Hôm nay</option><option value="yesterday">Hôm qua</option><option value="7" selected>7 ngày qua</option><option value="30">30 ngày qua</option><option value="month">Tháng này</option><option value="lastMonth">Tháng trước</option><option value="custom">Tùy chỉnh</option></select></label>
    <div data-custom hidden><label>Từ ngày<input type="date" name="from" required></label>
    <label>Đến ngày<input type="date" name="to" required></label>
    <button class="btn btn--primary" type="submit">Áp dụng</button></div></div></details>
    <div class="dash-compare-row"><label><input type="checkbox" role="switch" name="compare"> So sánh kỳ trước</label><span data-compare-range></span></div>
    <button type="button" data-refresh title="Làm mới dữ liệu" aria-label="Làm mới dữ liệu"><span>${controlIcon("M20 5v6h-6 M4 19v-6h6 M5 9a8 8 0 0 1 14-2l1 4 M4 13l1 4a8 8 0 0 0 14-2")}</span></button>
    <button type="button" data-export disabled>${controlIcon("M12 3v12 M7 10l5 5 5-5 M4 16v4h16v-4")} Xuất báo cáo</button><time></time>
  </form>
  <p class="admin-dashboard-state" data-dashboard-state role="status" aria-live="polite"></p>
  <div class="admin-dashboard-results" data-dashboard-results hidden></div>
  <dialog class="admin-dashboard-dialog" aria-labelledby="admin-dashboard-table-title"
    aria-describedby="admin-dashboard-table-range admin-dashboard-table-description">
    <div class="admin-dashboard-dialog-inner">
      <div class="admin-dashboard-section-heading">
        <div><h2 id="admin-dashboard-table-title"></h2>
          <p id="admin-dashboard-table-range" data-dashboard-table-range></p>
          <p id="admin-dashboard-table-description" data-dashboard-table-description></p></div>
        <form method="dialog"><button type="submit" class="btn btn--secondary" autofocus>Đóng</button></form>
      </div>
      <div class="admin-dashboard-table-wrap admin-dashboard-dialog-table" data-dashboard-table
        tabindex="0" role="region" aria-label="Bảng số liệu"></div>
    </div>
  </dialog><dialog data-recent-dialog class="ao-quick" aria-label="Xem nhanh đơn hàng"><h2></h2><div data-preview></div><form method="dialog"><button>Đóng</button></form></dialog>`;

  const form = content.querySelector(".admin-dashboard-filter");
  const state = content.querySelector("[data-dashboard-state]");
  const results = content.querySelector("[data-dashboard-results]");
  const button = form.querySelector('button[type="submit"]');
  const today = todayInVietnam();
  form.elements.from.value = shiftDate(today, -6);
  form.elements.to.value = today;
  const picker=form.querySelector(".dash-period");
  const updatePeriod=()=>{form.querySelector("[data-period-label]").textContent=form.elements.preset.selectedOptions[0].text+" · "+[form.elements.from.value,form.elements.to.value].map(v=>v.slice(8)+"/"+v.slice(5,7)).join("–");};
  updatePeriod();
  content.ownerDocument.addEventListener("pointerdown",e=>{if(!picker.contains(e.target))picker.open=false;});
  picker.addEventListener("keydown",e=>{if(e.key==="Escape"){picker.open=false;picker.querySelector("summary").focus();}});
  let latestRequest = 0;
  let activeRequest;
  let initialLoadStarted = false;
  let latestData = null;
  let presented = false;
  const actionCounts = new Map();
  let chartSize;
  let chartMode = "revenue";
  let salesSort = "quantity";

  const compare = form.elements.compare;
  const refreshed = form.querySelector("time");
  panel.querySelector(".admin-dashboard-heading")?.append(refreshed);
  const win = content.ownerDocument.defaultView;
  let previous = null, comparisonRequest, recentRequest, recentRows = null;
  const compared = new Map();
  const hiddenSeries = new Set();
  let requestKey = "";
  const overview = {label:"Tổng quan",unit:"đơn / VND",description:"Đơn theo ngày tạo và doanh thu theo ngày thanh toán."};
  const currentMetric = () => KPIS[chartMode] ?? overview;
  const historical = () => chartMode === "overview" || (currentMetric().field && chartMode !== "unpaid");
  // Dùng biểu đồ phân tích cho Tổng quan hoặc khi có dữ liệu kỳ trước của chỉ số theo thời gian.
  const analysis = () => chartMode === "overview" || Boolean(previous && historical());
  const series = () => seriesFor(chartMode,KPIS,previous).filter(s=>!hiddenSeries.has(s.key));

  function synchronizeComparison() {
    for (const card of results.querySelectorAll("[data-dashboard-kpi]")) {
      const key = card.dataset.dashboardKpi, metric = KPIS[key];
      const badge = card.querySelector("[data-change]");
      const current=metric.total(latestData), prior=previous && metric.total(previous);
      const snapshot=["waiting","unpaid"].includes(key);
      const available=previous && !snapshot && !(key==="average" && (!previous.paidOrderCount || !latestData.paidOrderCount));
      const diff=available?BigInt(current)-BigInt(prior):0n;
      const rate=available && BigInt(prior)>0n?changeLabel(current,prior):"";
      badge.dataset.trend=available && diff!==0n?(diff>0n?"up":"down"):"equal";
      badge.textContent=snapshot?"Hiện tại":!previous?"":!available?"Thiếu dữ liệu":diff===0n?"Bằng kỳ trước":rate?rate.slice(2):"Mới phát sinh";
      if(rate && diff!==0n)badge.insertAdjacentHTML("afterbegin",'<svg aria-hidden="true" viewBox="0 0 16 16"><path d="M3 12L12 3M5 3h7v7"/></svg>');
      if(available){badge.tabIndex=0;badge.dataset.chartTooltip="Hiện tại: "+metricValue(metric,current)+" · Kỳ trước: "+metricValue(metric,prior)+" · Chênh lệch: "+formatter.format(diff)+" "+metric.unit+(rate?" · "+rate:"");}
      else {badge.removeAttribute("tabindex");delete badge.dataset.chartTooltip;}
    }
    updateMetric(false);
  }
  // Hủy yêu cầu so sánh trước đó và xóa kỳ cũ trước khi đọc kỳ tương ứng với bộ lọc hiện tại.
  async function comparePeriod(force = false) {
    comparisonRequest?.abort();
    previous = null;
    const message = form.querySelector("[data-compare-range]");
    message.textContent = "";
    if (!latestData || results.hidden) return;
    synchronizeComparison();
    if (!compare.checked) return;
    const [from,to]=preceding(latestData.filter.from,latestData.filter.to);
    const key=from+"/"+to;
    const cached=compared.get(key);
    const controller=new AbortController();
    comparisonRequest=controller;
    message.textContent="Kỳ trước · "+from+" – "+to;
    try {
      if (cached && !force && Date.now()-cached.at<60000) previous=cached.data;
      else {
        const response=await fetch("/api/admin/dashboard?"+new URLSearchParams({from,to}),{credentials:"same-origin",cache:"no-store",signal:controller.signal});
        const payload=await response.json();
        if(controller.signal.aborted)return;
        if(!response.ok || !payload.success || !validResponse(payload.data,from,to)) throw Error();
        previous=payload.data;
        if(compared.size>=4)compared.delete(compared.keys().next().value);
        compared.set(key,{data:previous,at:Date.now()});
      }
      message.textContent="Kỳ trước · "+from+" – "+to;
      synchronizeComparison();
    } catch {
      if(!controller.signal.aborted) message.textContent="Không tải được kỳ trước. Tắt rồi bật lại để thử lại.";
    }
  }
  // Tái sử dụng danh sách đơn gần đây đã đọc. Chỉ gọi lại khi cần làm mới hoặc chưa có dữ liệu.
  async function loadRecent(force=false) {
    recentRequest?.abort();
    const controller=new AbortController();
    recentRequest=controller;
    const target=results.querySelector("[data-dash-recent]");
    target.textContent="Đang tải đơn hàng…";
    try {
      if(!recentRows || force) {
        const response=await fetch("/api/admin/orders?page=1&page_size=5",{credentials:"same-origin",cache:"no-store",signal:controller.signal});
        const payload=await response.json();
        if(controller.signal.aborted)return;
        if(!response.ok || !payload.success || !Array.isArray(payload.data?.orders))throw Error();
        recentRows=payload.data.orders.slice(0,5);
      }
      target.innerHTML=recentRows.length?'<table class="recent-table"><thead><tr><th>Mã đơn</th><th>Trạng thái</th><th>Tổng tiền</th></tr></thead><tbody>'+recentRows.map((o,i)=>'<tr data-recent-row="'+i+'"><td><button type="button" title="'+h(o.order_code)+'" data-recent-index="'+i+'">'+h(o.order_code)+'</button></td><td><span class="order-pill" data-tone="'+h(o.order_status)+'">'+h(o.order_status_label??o.order_status)+'</span></td><td>'+h(money(o.grand_total))+' ›</td></tr>').join("")+'</tbody></table>':"Chưa có đơn hàng.";
    } catch {
      if(!controller.signal.aborted) target.innerHTML='Không tải được đơn. <button type="button" data-retry-recent>Thử lại</button>';
    }
  }
  let points = [];
  const dialog = content.querySelector("dialog");
  let tableOpener;
  const chartFrame = () => results.querySelector("[data-dashboard-chart]");
  const ResizeObserver = content.ownerDocument.defaultView.ResizeObserver;
  const chartResize = ResizeObserver ? new ResizeObserver(drawChart) : null;

  const tooltip = content.ownerDocument.createElement("div");
  tooltip.className = "admin-dashboard-tooltip";
  tooltip.id = "admin-dashboard-tooltip";
  tooltip.role = "tooltip";
  tooltip.hidden = true;
  content.append(tooltip);
  let tooltipTarget;
  function hideTooltip() {
    content.querySelector(".chart-guide")?.remove();
    content.querySelectorAll(".chart-picked").forEach(el=>el.classList.remove("chart-picked"));
    const inspected=content.querySelector("svg[data-inspected]");if(inspected)delete inspected.dataset.inspected;
    if(tooltipTarget?.dataset.status && latestData){
      for(const el of results.querySelectorAll(".is-inspected"))el.classList.remove("is-inspected");
      const center=results.querySelector("[data-status-total]");
      if(center){center.textContent=formatter.format(latestData.orderStatuses.reduce((n,r)=>n+r.count,0));center.nextElementSibling.textContent="đơn hàng";}
    }
    tooltip.hidden = true;
    tooltipTarget?.removeAttribute("aria-describedby");
    tooltipTarget = null;
  }
  function showTooltip(event) {
    const target = event.target.closest?.("[data-chart-tooltip]");
    if (!target) return;
    hideTooltip();
    tooltipTarget = target;
    if(target.dataset.status){
      const item=latestData.orderStatuses.find(r=>r.status===target.dataset.status);
      const center=results.querySelector("[data-status-total]");
      if(center && item){center.textContent=formatter.format(item.count);center.nextElementSibling.textContent=item.label;
        for(const el of results.querySelectorAll('[data-status="'+item.status+'"]'))el.classList.add("is-inspected");}
    }
    tooltip.textContent = target.dataset.chartTooltip;
    target.setAttribute("aria-describedby", tooltip.id);
    tooltip.hidden = false;
    const rect = target.getBoundingClientRect();
    const view = content.ownerDocument.defaultView;
    const box = tooltip.getBoundingClientRect();
    tooltip.style.left = Math.max(8, Math.min(rect.left + rect.width / 2 - box.width / 2, view.innerWidth - box.width - 8)) + "px";
    tooltip.style.top = Math.max(8, Math.min(rect.top - box.height - 8, view.innerHeight - box.height - 8)) + "px";
  }
  content.addEventListener("pointerover", showTooltip);
  content.addEventListener("focusin", showTooltip);
  content.addEventListener("click", showTooltip);
  content.addEventListener("pointerout", event => {
    if (event.target.closest?.("[data-chart-tooltip]") && event.pointerType !== "touch") hideTooltip();
  });
  content.addEventListener("focusout", hideTooltip);
  content.addEventListener("keydown", event => { if (event.key === "Escape") hideTooltip(); });
  panel.addEventListener("admin:pagechange", hideTooltip);
  content.ownerDocument.defaultView.addEventListener("scroll", hideTooltip, { passive: true });

  // Tính điểm gần nhất từ vị trí người dùng trên biểu đồ. Tách khỏi lượt vẽ để dữ liệu gốc không đổi khi rê chuột.
  function inspectChart(event) {
    const svg=event.target.closest?.("svg.admin-dashboard-chart");
    if(!svg || !latestData || !svg.getScreenCTM?.())return;
    const matrix=svg.getScreenCTM().inverse();
    const cursor=new win.DOMPoint(event.clientX,event.clientY).matrixTransform(matrix);
    const width=svg.viewBox.baseVal.width;
    const left=analysis()?52:width<450?72:76;
    const right=analysis()?54:16;
    const days=latestData.daily;
    const step=(width-left-right)/days.length;
    const i=Math.max(0,Math.min(days.length-1,Math.floor((cursor.x-left)/step)));
    const x=left+(i+.5)*step;
    const key=String(i);
    if(svg.dataset.inspected===key && !tooltip.hidden)return;
    hideTooltip();
    svg.dataset.inspected=key;
    const lines=[days[i].date];
    const shown=analysis()?series():seriesFor(chartMode,KPIS,false);
    for(const s of shown){
      const day=s.prior?previous.daily[i]:days[i];
      const value=day[s.field];
      lines.push(s.label+": "+(value==null?"Chưa có dữ liệu":formatter.format(BigInt(value))+" "+s.unit));
      if(s.prior && value!=null && days[i][s.field]!=null)lines.push("Chênh lệch: "+formatter.format(BigInt(days[i][s.field])-BigInt(value))+" "+s.unit+" · "+changeLabel(days[i][s.field],value));
    }
    const guide=svg.ownerDocument.createElementNS("http://www.w3.org/2000/svg","line");
    guide.classList.add("chart-guide");guide.setAttribute("x1",x);guide.setAttribute("x2",x);
    guide.setAttribute("y1",20);guide.setAttribute("y2",svg.viewBox.baseVal.height-30);svg.append(guide);
    for(const mark of svg.querySelectorAll("[data-chart-tooltip]")){
      const box=mark.getBBox();if(Math.abs(box.x+box.width/2-x)<step*.49)mark.classList.add("chart-picked");
    }
    tooltip.textContent=lines.join("\n");tooltip.hidden=false;
    const box=tooltip.getBoundingClientRect();
    tooltip.style.left=Math.max(8,Math.min(event.clientX+10,win.innerWidth-box.width-8))+"px";
    tooltip.style.top=Math.max(8,event.clientY-box.height-12)+"px";
  }
  content.addEventListener("keydown",event=>{
    if(event.target.matches("[data-change][tabindex]") && ["Enter"," "].includes(event.key)){
      event.preventDefault();showTooltip(event);
    }
  });
  content.addEventListener("pointermove",inspectChart);
  content.addEventListener("click",inspectChart);
  content.addEventListener("pointerout",event=>{
    const svg=event.target.closest?.("svg.admin-dashboard-chart");
    if(svg && !svg.contains(event.relatedTarget) && event.pointerType!=="touch")hideTooltip();
  });
  content.ownerDocument.addEventListener("pointerdown",event=>{
    if(!event.target.closest?.("[data-chart-tooltip],svg.admin-dashboard-chart"))hideTooltip();
  });
  function drawChart(resizeEntries) {
    const frame = chartFrame();
    if (!frame || results.hidden) return;
    const metric = currentMetric();
    const size = frame.clientWidth + "x" + frame.clientHeight;
    if (resizeEntries && size === chartSize) return;
    chartSize = size;
    frame.innerHTML = analysis() ? analysisChart(latestData.daily,previous,series(),Math.max(240,frame.clientWidth||800),frame.clientHeight||260) : metric.field
      ? renderDailyChart(points, metric, Math.max(220, frame.clientWidth || 800), frame.clientHeight || 260)
      : renderProductChart(points, metric);
  }

  function renderDialog() {
    const metric = currentMetric();
    dialog.querySelector("h2").textContent = metric.label;
    dialog.querySelector("[data-dashboard-table-range]").textContent =
      `${results.querySelector("[data-dashboard-range]").textContent} · ${metric.unit}`;
    dialog.querySelector("[data-dashboard-table-description]").textContent = metric.description;
    dialog.querySelector("[data-dashboard-table]").innerHTML = analysis() ? analysisTable(latestData,previous,series()) : renderMetricTable(points, metric);
  }

  function updateMetric(animate = true) {
    hideTooltip();
    const metric = currentMetric();
    points = chartMode === "overview" ? [] : chartPoints(latestData, metric);
    results.querySelector("[data-chart-mode]").value=chartMode;
    results.querySelector(".admin-dashboard-chart-title").textContent =
      chartMode==="overview" ? "Tổng quan theo ngày" : `${chartMode === "revenue" ? "Doanh thu" : metric.label} ${metric.field ? "theo ngày" : "theo sản phẩm"}`;
    results.querySelector("[data-dashboard-unit]").textContent = ` · Đơn vị ${metric.unit}`;
    results.querySelector("[data-dashboard-description]").textContent = metric.description;
    results.querySelector("[data-dashboard-description]").classList.toggle(
      "admin-visually-hidden", !["waiting", "unpaid"].includes(chartMode),
    );
    for (const card of results.querySelectorAll("[data-dashboard-kpi]")) {
      card.setAttribute("aria-pressed", String(card.dataset.dashboardKpi === chartMode));
    }
    results.querySelector("[data-dashboard-series-legend]").innerHTML = analysis() ? seriesFor(chartMode,KPIS,previous).map(s=>'<button type="button" data-series-toggle="'+s.key+'" aria-pressed="'+!hiddenSeries.has(s.key)+'">'+h(s.label)+'</button>').join("") : renderSeriesLegend(chartMode);
    drawChart();
    if (animate) chartEntrance(chartFrame());
    if (dialog.open) renderDialog();
  }


  function showState(kind, message, action = "") {
    state.hidden = !message;
    state.dataset.state = kind;
    state.setAttribute("role", kind === "error" ? "alert" : "status");
    state.innerHTML = `<span>${h(message)}</span>${action}`;
  }

  async function load(refresh = false) {
    const key=form.elements.from.value+"/"+form.elements.to.value;
    if(content.hasAttribute("aria-busy") && requestKey===key)return;
    requestKey=key;
    // Chỉ giữ kết quả cũ khi làm mới đúng khoảng ngày đang xem; đổi khoảng phải dùng trạng thái tải riêng.
    const retain=refresh && latestData && !results.hidden && key===latestData.filter.from+"/"+latestData.filter.to;
    comparisonRequest?.abort();
    recentRequest?.abort();
    results.querySelector("[data-zoom-dialog][open]")?.close();
    form.querySelector("[data-export]").disabled=!retain;
    hideTooltip();
    // Đánh số request cùng AbortController để phản hồi bộ lọc cũ không ghi đè Dashboard hiện tại.
    const requestId = ++latestRequest;
    activeRequest?.abort();
    button.disabled = false;
    content.removeAttribute("aria-busy");
    if (dialog.open) dialog.close();
    if (!form.elements.from.value || !form.elements.to.value) {
      showState("error", "Hãy chọn đủ ngày bắt đầu và ngày kết thúc.");
      results.hidden = true;
      form.elements.from.focus();
      return;
    }

    const from = form.elements.from.value;
    const to = form.elements.to.value;
    if (from > to) {
      showState("error", "Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.");
      results.hidden = true;
      form.elements.from.focus();
      return;
    }
    if ((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / (24 * 60 * 60 * 1000) >= 366) {
      showState("error", "Khoảng ngày không được vượt quá 366 ngày.");
      results.hidden = true;
      form.elements.from.focus();
      return;
    }

    activeRequest = new AbortController();
    button.disabled = true;
    results.hidden = !retain;
    content.setAttribute("aria-busy", "true");
    showState("loading", "Đang tải số liệu Dashboard…");

    try {
      const response = await fetch(
        `/api/admin/dashboard?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
        { credentials: "same-origin", cache: "no-store", signal: activeRequest.signal },
      );
      let payload;
      try {
        payload = await response.json();
      } catch {
        throw Object.assign(new Error("Phản hồi Dashboard không hợp lệ."), { status: response.status });
      }

      if (requestId !== latestRequest) return;
      if (response.status === 401 || response.status === 403) {
        results.hidden=true; results.replaceChildren(); latestData=null; recentRows=null; previous=null; compared.clear();
        refreshed.textContent=""; form.querySelector("[data-export]").disabled=true;
      }
      if (response.status === 401) {
        showState("error", "Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.",
          '<a class="btn btn--secondary" href="login.html?next=%2Fadmin.html%23dashboard">Đăng nhập</a>');
        return;
      }
      if (response.status === 403) {
        showState("error", "Tài khoản hiện tại không có quyền xem Dashboard.");
        return;
      }
      if (!response.ok || payload?.success !== true || !validResponse(payload.data, from, to)) {
        showState("error", payload?.error?.message || "Không tải được Dashboard. Vui lòng thử lại.",
          '<button class="btn btn--secondary" type="button" data-dashboard-retry>Thử lại</button>');
        return;
      }

      latestData = payload.data;
      picker.open=false;updatePeriod();
      previous=null;
      const now=new Date();
      refreshed.dateTime=now.toISOString();
      refreshed.textContent="Cập nhật "+now.toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});
      form.querySelector("[data-export]").disabled=false;
      chartResize?.disconnect();
      results.innerHTML = renderResults(latestData, chartMode, salesSort);
      results.hidden = false;
      updateMetric(false);
      if (!presented) {
        dashboardEntrance(results);
        presented = true;
      }
      for (const action of results.querySelectorAll("[data-action-key]")) {
        const badge = action.querySelector(".admin-dashboard-action-count");
        const key = action.dataset.actionKey;
        const value = badge.classList.contains("is-unavailable") ? null : badge.textContent;
        if (value !== null && actionCounts.get(key) != null && value !== actionCounts.get(key)) {
          reveal(badge, [{scale:"1"}, {scale:"1.09"}, {scale:"1"}], 300);
        }
        actionCounts.set(key, value);
      }
      chartResize?.observe(chartFrame());
      loadRecent(refresh);
      if(compare.checked)comparePeriod(refresh); else form.querySelector("[data-compare-range]").textContent="";
      const hasData = latestData.totalOrders > 0 || latestData.paidOrderCount > 0
        || latestData.newCustomers > 0 || latestData.soldProductsQuantity > 0
        || BigInt(latestData.revenue.grossVnd) > 0n || latestData.bestSellingProducts.length > 0
        || latestData.readyToShip.totalQuantity > 0;
      showState("success", hasData
        ? ""
        : "Không có dữ liệu trong khoảng ngày này; các số 0 là kết quả hợp lệ.");
    } catch (error) {
      if (requestId !== latestRequest || error.name === "AbortError") return;
      showState("error", "Không kết nối được để tải Dashboard. Vui lòng thử lại.",
        '<button class="btn btn--secondary" type="button" data-dashboard-retry>Thử lại</button>');
    } finally {
      if (requestId === latestRequest) {
        button.disabled = false;
        content.removeAttribute("aria-busy");
      }
    }
  }

  content.addEventListener("change", event => {
    if(event.target===form.elements.preset) form.querySelector("[data-custom]").hidden=event.target.value!=="custom";
    if(event.target===form.elements.preset && event.target.value!=="custom"){
      [form.elements.from.value,form.elements.to.value]=period(event.target.value,todayInVietnam());picker.open=false;updatePeriod();load();return;
    }
    if(event.target===form.elements.from || event.target===form.elements.to) form.elements.preset.value="custom";
    if(event.target===compare){comparePeriod();return;}
    if(event.target.matches("[data-chart-mode]")){chartMode=event.target.value;updateMetric();return;}
    if (!event.target.matches("[data-sales-sort]") || !latestData) return;
    salesSort = event.target.value;
    results.querySelector("[data-sales-list]").innerHTML = renderSales(latestData, salesSort);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    load();
  });
  // Điều phối nút làm mới, xuất CSV, xem nhanh đơn và mở rộng biểu đồ từ cùng vùng nội dung.
  content.addEventListener("click", (event) => {
    if(event.target.closest("[data-refresh]")) {load(true);return;}
    if(event.target.closest("[data-retry-recent]")) {loadRecent(true);return;}
    if(event.target.closest("[data-export]") && latestData && !results.hidden) {
      const url=win.URL.createObjectURL(new win.Blob([csvReport(latestData,KPIS)],{type:"text/csv;charset=utf-8"}));
      const link=content.ownerDocument.createElement("a");
      link.href=url;link.download="Memoria-Dashboard-"+latestData.filter.from+"_"+latestData.filter.to+".csv";
      link.click();win.setTimeout(()=>win.URL.revokeObjectURL(url),1000);
      return;
    }
    const recentButton=event.target.closest("[data-recent-row]")?.querySelector("[data-recent-index]");
    if(recentButton) {
      const order=recentRows[Number(recentButton.dataset.recentIndex)];
      const preview=content.querySelector("[data-recent-dialog]");
      preview.querySelector("h2").textContent=order.order_code;
      preview.querySelector("[data-preview]").innerHTML=orderPreview(order);
      preview.showModal();return;
    }
    const toggle=event.target.closest("[data-series-toggle]");
    if(toggle) {
      const key=toggle.dataset.seriesToggle;
      if(hiddenSeries.has(key)) hiddenSeries.delete(key); else hiddenSeries.add(key);
      updateMetric(false);
      results.querySelector('[data-series-toggle="'+key+'"]')?.focus({preventScroll:true});return;
    }
    if(event.target.closest("[data-expand]")) {
      const zoom=results.querySelector("[data-zoom-dialog]");
      const section=results.querySelector("#admin-dashboard-chart-panel");
      if(zoom.open) {zoom.close();return;}
      const marker=content.ownerDocument.createComment("chart location");
      section.before(marker);zoom.append(section,tooltip);
      const opener=section.querySelector("[data-expand]");
      opener.textContent="×";opener.setAttribute("aria-label","Đóng biểu đồ");
      zoom.addEventListener("close",()=>{
        marker.replaceWith(section);content.append(tooltip);hideTooltip();
        opener.textContent="⛶";opener.setAttribute("aria-label","Phóng to biểu đồ");
        opener.focus({preventScroll:true});drawChart();
      },{once:true});
      zoom.showModal();drawChart();return;
    }
    if(event.target.closest("[data-change][tabindex]"))return;
    const card = event.target.closest("[data-dashboard-kpi]");
    if (card && !results.hidden) {
      chartMode = card.dataset.dashboardKpi;
      updateMetric();
      return;
    }
    const open = event.target.closest("[data-dashboard-open-table]");
    if (open && !results.hidden) {
      tableOpener = open;
      renderDialog();
      dialog.showModal();
      dialog.querySelector("[autofocus]").focus({ preventScroll: true });
      return;
    }
    if (event.target.closest("[data-dashboard-retry]")) load(!results.hidden);
  });
  dialog.addEventListener("close", () => {
    if (!dialog.open && !results.hidden && tableOpener?.isConnected) {
      tableOpener.focus({ preventScroll: true });
    }
  });
  dialog.addEventListener("keydown", event => {
    if (event.key === "Escape" && dialog.open) {
      event.preventDefault();
      dialog.close();
    }
  });
  panel.addEventListener("admin:pagechange", (event) => {
    if (event.detail?.page === "dashboard" && !initialLoadStarted) {
      initialLoadStarted = true;
      load();
    }
  });

  if (!panel.hidden && panel.ownerDocument.defaultView.location.hash === "#dashboard") {
    initialLoadStarted = true;
    load();
  }
}

if (typeof document !== "undefined") loadAdminDashboard(document);

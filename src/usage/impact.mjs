// All displayed counts have been validated as nonnegative, bounded integers.
function renderDashboard(r,stamp,since,zh){
 const t=(a,b)=>zh?a:b
 const fmt=n=>n.toLocaleString(zh?'zh-CN':'en-US')
 const title=t('使用统计','Usage report')
 const lang=zh?'zh':'en'
 const items=[
  [r.active,t('合计使用过','Active browsers'),t('自愿参加后打开过示例或用过自己的照片，两项重叠只计一次。','Opted in and tried the demo or used their own photos. Counts each browser once across both groups.')],
  [r.demo,t('体验过示例','Tried the demo'),t('打开过示例工作台。单独预览样张不计入。','Opened the demo workspace. Previewing a sample alone is excluded.')],
  [r.reports,t('导出过报告','Exported a report'),t('用自选照片生成 PDF 或 JPG 并触发下载，示例文件除外。','Generated a PDF or JPG from their own photos and started a download. Demo files are excluded.')],
  [r.repeat,t('跨日复用','Used on multiple days'),t('至少在两个不同的 UTC 日期使用自己的照片。','Used their own photos on at least two different UTC dates.')],
  [r.cleanup,t('志愿清洁版','Volunteer cleanup mode'),t('在志愿清洁版用过自己的照片。无法据此确定团队数量。','Used their own photos in cleanup mode. A team may use multiple browsers.')],
  [r.active-r.own,t('仅体验示例','Demo only'),t('只体验过内置示例，未计入用过自己照片的浏览器数。','Tried the built-in demo without a recorded use of their own photos.')]
 ]
 const cards=items.map(([value,label,detail])=>'<article><h2>'+label+'</h2><strong>'+fmt(value)+'</strong><p>'+detail+'</p></article>').join('')
 const copy=[
 t('只有主动参加的在线浏览器才会计入。打开网页、开启统计、扫描二维码、下载离线版都不会增加使用数。未开启统计的使用、离线版和统计上线前的活动无法补算。','Only participating browsers in the online app can count. Opening the site, opting in, scanning a code or getting the offline copy adds no usage. Earlier activity, offline use and people who decline are outside this report.'),
 t('同一浏览器反复操作，每项最多计一次。各项有重叠，请勿相加。不同设备、隐私窗口或清空站点数据可能导致重复，多人共用设备可能少算。数据来自浏览器上报，无法核验真实人数、身份或现场活动。','Each browser counts once per metric. Groups overlap, so do not add the cards. Switching devices, private windows or clearing data may overcount. Sharing a browser can undercount. These client-reported figures cannot verify people, identities or completed cleanups.'),
 t('每次参加统计的有效期最长为 365 天，撤回或到期后从汇总中移除，合计可能下降。要删除本机记录，请在原浏览器打开应用，点「使用统计已开启」和「停止并删除记录」。','Enrollment lasts up to 365 days. Counts may fall after withdrawal or expiry. To remove this browser’s contribution, open the app on this browser, choose Usage counting on, then Stop and erase.')]
 return '<!doctype html><html lang="'+(zh?'zh-CN':'en')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#153577"><link rel="icon" href="/icon-192.png"><title>RinsePair · '+title+'</title><style>'+IMPACT_CSS+'</style></head><body>'+
 '<header><nav><a class="brand" href="/"><img alt="" src="/icon-192.png" width="34" height="34">RinsePair</a><a class="lang" hreflang="'+(zh?'en':'zh')+'" href="/impact?lang='+(zh?'en':'zh')+'">'+t('English','中文')+'</a></nav></header>'+
 '<main><div class="heading"><div><h1>'+title+'</h1><p>'+t('自 ','Tracking since ')+since+t(' 起 · 更新于 ',' · Updated ')+stamp.slice(0,16).replace('T',' ')+' UTC</p></div><div class="tools"><a href="/impact?lang='+lang+'">'+t('刷新','Refresh')+'</a><a href="/impact.csv" download><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>'+t('下载 CSV','Download CSV')+'</a></div></div>'+
 '<section class="lead"><div><h2>'+t('用过自己照片的独立浏览器','Distinct browsers using their own photos')+'</h2><strong id="rpOwn">'+fmt(r.own)+'</strong></div><p>'+t('成功导入自选照片、打开含照片的非示例备份，或导出自己的报告。每个已参加的浏览器只计一次。','Imported their own photo, opened a non-demo backup with photos, or exported their own report. Each participating browser counts once.')+'</p></section>'+
 '<p class="unit">'+t('以下数字均为参与统计的独立浏览器数。无法确认实际人数。','All figures count participating browsers. The number of individual people is unknown.')+'</p>'+
 '<section class="cards">'+cards+'</section><section class="method"><h2>'+t('如何理解这些数字','How to read the counts')+'</h2>'+copy.map(x=>'<p>'+x+'</p>').join('')+'</section>'+
 '<footer><a href="/#cleanup">'+t('志愿清洁版','Volunteer cleanups')+' ↗</a><a href="/">'+t('打开 RinsePair','Open RinsePair')+' ↗</a></footer></main></body></html>'
}

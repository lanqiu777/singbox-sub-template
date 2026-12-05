// Sub-Store 文件脚本参数：#name=zh&type=组合
const args = typeof $arguments === 'object' && $arguments ? $arguments : {}
const name = String(args.name ?? '').trim()
const kind = String(args.type ?? 'subscription').toLowerCase()
const collections = ['1', 'col', 'collection', '组合', '合集']
const subscriptions = ['0', 'sub', 'subscription', '订阅', '单订阅']
if (!name) throw new Error('请在脚本链接的 #name= 参数填写订阅或组合的实际名称')
if (!collections.includes(kind) && !subscriptions.includes(kind)) {
  throw new Error('type 应为 组合 / collection 或 订阅 / subscription')
}
const type = collections.includes(kind) ? 'collection' : 'subscription'

const config = JSON.parse($content)
const artifact = await produceArtifact({ name, type, platform: 'sing-box' })
const source = typeof artifact === 'string' ? JSON.parse(artifact) : artifact
if (!source || (!Array.isArray(source.outbounds) && !Array.isArray(source.endpoints))) {
  throw new Error('Sub-Store 没有返回 sing-box 节点或端点')
}

const regions = [
  ['HK', 'APAC', '🇭🇰', 'HK|HKG|HONG[ _-]*KONG', /香港|九龙|九龍|新界|(?:^|[\s_|-])港(?=$|[\d\s_|-])/],
  ['JP', 'APAC', '🇯🇵', 'JP|JPN|JAPAN|TOKYO|OSAKA|NAGOYA|FUKUOKA|KIX|NRT|HND', /日本|东京|東京|大阪|埼玉|名古屋|福冈|福岡|(?:^|[\s_|-])日(?=$|[\d\s_|-])/],
  ['SG', 'APAC', '🇸🇬', 'SG|SGP|SINGAPORE|SIN', /新加坡|狮城|獅城|(?:^|[\s_|-])新(?=$|[\d\s_|-])/],
  ['TW', 'APAC', '🇹🇼', 'TW|TWN|TAIWAN|TAIPEI|TPE', /台湾|臺灣|台北|臺北|台中|臺中|高雄|新北|彰化|(?:^|[\s_|-])[台臺](?=$|[\d\s_|-])/],
  ['KR', 'APAC', '🇰🇷', 'KR|KOR|KOREA|SEOUL|ICN', /韩国|韓國|首尔|首爾|仁川|(?:^|[\s_|-])[韩韓](?=$|[\d\s_|-])/],
  ['MO', 'APAC', '🇲🇴', 'MO|MACAU|MACAO', /澳门|澳門/],
  ['CN', 'APAC', '🇨🇳', 'CN|CHINA|BEIJING|SHANGHAI|GUANGZHOU|SHENZHEN', /中国大陆|中國大陸|北京|上海|广州|廣州|深圳/],
  ['VN', 'APAC', '🇻🇳', 'VN|VNM|VIET[ _-]*NAM|HANOI|HO[ _-]*CHI[ _-]*MINH', /越南|河内|河內|胡志明/],
  ['TH', 'APAC', '🇹🇭', 'TH|THA|THAILAND|BANGKOK', /泰国|泰國|曼谷/],
  ['MY', 'APAC', '🇲🇾', 'MY|MYS|MALAYSIA|KUALA[ _-]*LUMPUR', /马来西亚|馬來西亞|吉隆坡/],
  ['PH', 'APAC', '🇵🇭', 'PH|PHL|PHILIPPINES|MANILA', /菲律宾|菲律賓|马尼拉|馬尼拉/],
  ['ID', 'APAC', '🇮🇩', 'ID|IDN|INDONESIA|JAKARTA', /印度尼西亚|印度尼西亞|印尼|雅加达|雅加達/],
  ['IN', 'APAC', '🇮🇳', 'IN|IND|INDIA|MUMBAI|DELHI|BANGALORE', /印度(?!尼)/],
  ['AU', 'APAC', '🇦🇺', 'AU|AUS|AUSTRALIA|SYDNEY|MELBOURNE|SYD', /澳大利亚|澳大利亞|澳洲|悉尼|雪梨|墨尔本|墨爾本/],
  ['NZ', 'APAC', '🇳🇿', 'NZ|NZL|NEW[ _-]*ZEALAND|AUCKLAND', /新西兰|新西蘭|紐西蘭|奥克兰|奧克蘭/],
  ['US', 'AMERICAS', '🇺🇸🇺🇲', 'US|USA|UNITED[ _-]*STATES|LOS[ _-]*ANGELES|SEATTLE|NEW[ _-]*YORK|CHICAGO|DALLAS|SFO|LAX|SEA', /美国|美國|洛杉矶|洛杉磯|硅谷|矽谷|西雅图|西雅圖|纽约|紐約|圣何塞|聖何塞|波特兰|波特蘭|(?:^|[\s_|-])美(?=$|[\d\s_|-])/],
  ['CA', 'AMERICAS', '🇨🇦', 'CA|CANADA|TORONTO|VANCOUVER|MONTREAL', /加拿大|多伦多|多倫多|温哥华|溫哥華/],
  ['BR', 'AMERICAS', '🇧🇷', 'BR|BRA|BRAZIL|SAO[ _-]*PAULO', /巴西|圣保罗|聖保羅/],
  ['MX', 'AMERICAS', '🇲🇽', 'MX|MEX|MEXICO', /墨西哥/],
  ['UK', 'EUROPE', '🇬🇧', 'UK|GB|GBR|UNITED[ _-]*KINGDOM|BRITAIN|LONDON', /英国|英國|伦敦|倫敦/],
  ['DE', 'EUROPE', '🇩🇪', 'DE|DEU|GERMANY|FRANKFURT|BERLIN', /德国|德國|法兰克福|法蘭克福|柏林/],
  ['FR', 'EUROPE', '🇫🇷', 'FR|FRA|FRANCE|PARIS', /法国|法國|巴黎/],
  ['NL', 'EUROPE', '🇳🇱', 'NL|NLD|NETHERLANDS|AMSTERDAM', /荷兰|荷蘭|阿姆斯特丹/],
  ['CH', 'EUROPE', '🇨🇭', 'CH|CHE|SWITZERLAND|ZURICH', /瑞士|苏黎世|蘇黎世/],
  ['SE', 'EUROPE', '🇸🇪', 'SE|SWE|SWEDEN|STOCKHOLM', /瑞典|斯德哥尔摩|斯德哥爾摩/],
  ['FI', 'EUROPE', '🇫🇮', 'FI|FIN|FINLAND|HELSINKI', /芬兰|芬蘭|赫尔辛基|赫爾辛基/],
  ['IT', 'EUROPE', '🇮🇹', 'IT|ITA|ITALY|MILAN|ROME', /意大利|義大利|米兰|米蘭|罗马|羅馬/],
  ['ES', 'EUROPE', '🇪🇸', 'ES|ESP|SPAIN|MADRID|BARCELONA', /西班牙|马德里|馬德里|巴塞罗那|巴塞羅那/],
  ['RU', 'EUROPE', '🇷🇺', 'RU|RUS|RUSSIA|MOSCOW', /俄罗斯|俄羅斯|莫斯科/],
  ['TR', 'MIDDLE-EAST', '🇹🇷', 'TR|TUR|TURKEY|ISTANBUL', /土耳其|伊斯坦布尔|伊斯坦堡/],
  ['AE', 'MIDDLE-EAST', '🇦🇪', 'AE|UAE|DUBAI', /阿联酋|阿聯酋|迪拜|杜拜/],
  ['ZA', 'AFRICA', '🇿🇦', 'ZA|ZAF|SOUTH[ _-]*AFRICA|JOHANNESBURG', /南非|约翰内斯堡|約翰尼斯堡/],
  ['PK', 'APAC', '🇵🇰', 'PK|PAK|PAKISTAN|KARACHI|ISLAMABAD', /巴基斯坦|卡拉奇|伊斯兰堡|伊斯蘭堡/],
  ['BD', 'APAC', '🇧🇩', 'BD|BGD|BANGLADESH|DHAKA', /孟加拉|达卡|達卡/],
  ['LK', 'APAC', '🇱🇰', 'LK|LKA|SRI[ _-]*LANKA|COLOMBO', /斯里兰卡|斯里蘭卡|科伦坡|可倫坡/],
  ['KH', 'APAC', '🇰🇭', 'KH|KHM|CAMBODIA|PHNOM[ _-]*PENH', /柬埔寨|金边|金邊/],
  ['MM', 'APAC', '🇲🇲', 'MM|MMR|MYANMAR|BURMA|YANGON', /缅甸|緬甸|仰光/],
  ['NP', 'APAC', '🇳🇵', 'NP|NPL|NEPAL|KATHMANDU', /尼泊尔|尼泊爾|加德满都|加德滿都/],
  ['KZ', 'APAC', '🇰🇿', 'KZ|KAZ|KAZAKHSTAN|ALMATY|ASTANA', /哈萨克斯坦|哈薩克斯坦|阿拉木图|阿拉木圖/],
  ['AR', 'AMERICAS', '🇦🇷', 'AR|ARGENTINA|BUENOS[ _-]*AIRES', /阿根廷|布宜诺斯艾利斯|布宜諾斯艾利斯/],
  ['CL', 'AMERICAS', '🇨🇱', 'CL|CHL|CHILE', /智利/],
  ['CO', 'AMERICAS', '🇨🇴', 'CO|COL|COLOMBIA|BOGOTA', /哥伦比亚|哥倫比亞|波哥大/],
  ['PE', 'AMERICAS', '🇵🇪', 'PE|PERU|LIMA', /秘鲁|秘魯|利马|利馬/],
  ['AT', 'EUROPE', '🇦🇹', 'AT|AUT|AUSTRIA|VIENNA', /奥地利|奧地利|维也纳|維也納/],
  ['BE', 'EUROPE', '🇧🇪', 'BE|BEL|BELGIUM|BRUSSELS', /比利时|比利時|布鲁塞尔|布魯塞爾/],
  ['CZ', 'EUROPE', '🇨🇿', 'CZ|CZE|CZECHIA|CZECH[ _-]*REPUBLIC|PRAGUE', /捷克|布拉格/],
  ['DK', 'EUROPE', '🇩🇰', 'DK|DNK|DENMARK|COPENHAGEN', /丹麦|丹麥|哥本哈根/],
  ['GR', 'EUROPE', '🇬🇷', 'GR|GRC|GREECE|ATHENS', /希腊|希臘|雅典/],
  ['HU', 'EUROPE', '🇭🇺', 'HU|HUN|HUNGARY|BUDAPEST', /匈牙利|布达佩斯|布達佩斯/],
  ['IE', 'EUROPE', '🇮🇪', 'IE|IRL|IRELAND|DUBLIN', /爱尔兰|愛爾蘭|都柏林/],
  ['IS', 'EUROPE', '🇮🇸', 'IS|ISL|ICELAND|REYKJAVIK', /冰岛|冰島|雷克雅未克/],
  ['NO', 'EUROPE', '🇳🇴', 'NO|NOR|NORWAY|OSLO', /挪威|奥斯陆|奧斯陸/],
  ['PL', 'EUROPE', '🇵🇱', 'PL|POL|POLAND|WARSAW', /波兰|波蘭|华沙|華沙/],
  ['PT', 'EUROPE', '🇵🇹', 'PT|PRT|PORTUGAL|LISBON', /葡萄牙|里斯本/],
  ['RO', 'EUROPE', '🇷🇴', 'RO|ROU|ROMANIA|BUCHAREST', /罗马尼亚|羅馬尼亞|布加勒斯特/],
  ['UA', 'EUROPE', '🇺🇦', 'UA|UKR|UKRAINE|KYIV|KIEV', /乌克兰|烏克蘭|基辅|基輔/],
  ['BG', 'EUROPE', '🇧🇬', 'BG|BGR|BULGARIA|SOFIA', /保加利亚|保加利亞|索非亚|索非亞/],
  ['IL', 'MIDDLE-EAST', '🇮🇱', 'IL|ISR|ISRAEL|TEL[ _-]*AVIV', /以色列|特拉维夫|特拉維夫/],
  ['SA', 'MIDDLE-EAST', '🇸🇦', 'SA|SAU|SAUDI[ _-]*ARABIA|RIYADH|JEDDAH', /沙特|沙乌地|沙烏地|利雅得/],
  ['QA', 'MIDDLE-EAST', '🇶🇦', 'QA|QAT|QATAR|DOHA', /卡塔尔|卡達|多哈/],
  ['IR', 'MIDDLE-EAST', '🇮🇷', 'IR|IRN|IRAN|TEHRAN', /伊朗|德黑兰|德黑蘭/],
  ['EG', 'AFRICA', '🇪🇬', 'EG|EGY|EGYPT|CAIRO', /埃及|开罗|開羅/],
  ['NG', 'AFRICA', '🇳🇬', 'NG|NGA|NIGERIA|LAGOS', /尼日利亚|奈及利亞|拉各斯/],
  ['KE', 'AFRICA', '🇰🇪', 'KE|KEN|KENYA|NAIROBI', /肯尼亚|肯亞|内罗毕|奈洛比/],
  ['MA', 'AFRICA', '🇲🇦', 'MA|MAR|MOROCCO|CASABLANCA', /摩洛哥|卡萨布兰卡|卡薩布蘭卡/],
].map(([id, area, flags, aliases, han]) => {
  const alternatives = aliases.split('|')
  const code = alternatives.filter(alias => /^[A-Z]{2}$/.test(alias))
  const places = alternatives.filter(alias => !code.includes(alias))
  const pattern = names => new RegExp(`(?:^|[^a-z0-9])(?:${names.join('|')})(?=$|[^a-z])`, 'i')
  return { id, area, han, flags: flags.match(/\p{Regional_Indicator}{2}/gu),
    code: pattern(code), places: pattern(places) }
})

function regionOf(tag) {
  // For labels such as "HK → JP", the segment on the right describes the exit.
  const segments = tag.normalize('NFKD').replace(/\p{Mark}/gu, '')
    .split(/\s*(?:→|⇒|➜|⟶|->|=>)\s*/u).reverse()
  for (const part of segments) {
    const flags = [...(part.match(/\p{Regional_Indicator}{2}/gu) ?? [])].reverse()
    const region = flags.map(flag => regions.find(region => region.flags.includes(flag))).find(Boolean)
      ?? regions.find(({ han }) => han.test(part))
      ?? regions.find(({ places }) => places.test(part))
      ?? regions.find(({ code }) => code.test(part))
    if (region) return region
  }
}

function autoLimit(key) {
  const defaultLimit = key === 'maxAuto' ? 0 : 15
  const value = String(args[key] ?? defaultLimit).toLowerCase()
  if (value === 'all' || value === '0') return Infinity
  if (/^[1-9][0-9]*$/.test(value) && Number.isSafeInteger(Number(value))) return Number(value)
  throw new Error(`${key} 应为正整数或 all`)
}

const areas = ['APAC', 'AMERICAS', 'EUROPE', 'MIDDLE-EAST', 'AFRICA', 'OTHER']
const codes = [...regions.map(({ id }) => id), ...areas]
const placeholders = new Map(config.outbounds.map(group => [group.tag, group]))
const reserved = new Set(placeholders.keys())
const noNodes = 'NO-NODES'
for (const code of codes) {
  if (!placeholders.has(`${code}-SELECT`) || !placeholders.has(`${code}-AUTO`)) {
    throw new Error(`模板缺少地区出站：${code}`)
  }
}

const structure = new Set(['selector', 'urltest', 'direct', 'bridge', 'block', 'dns', 'bypass'])
const clientEndpoints = new Set(['wireguard', 'tailscale', 'openconnect', 'openvpn-client', 'masque-client'])
const serverEndpoints = new Set(['openvpn-server', 'masque-server'])
const inputOutbounds = (source.outbounds ?? []).filter(node => node?.type && node?.tag && !structure.has(node.type))
const inputEndpoints = (source.endpoints ?? []).filter(node => node?.type && node?.tag && !serverEndpoints.has(node.type))
const nodes = [...inputOutbounds, ...inputEndpoints].filter(node => !serverEndpoints.has(node.type))
if (!nodes.length) throw new Error('订阅或组合没有可用的 sing-box 代理节点')

const existingTags = new Set([...reserved, ...nodes.map(({ tag }) => tag)])
const assigned = new Set(reserved)
const firstTag = new Map()
const copies = nodes.map((node, index) => {
  let tag = node.tag
  if (assigned.has(tag)) {
    let suffix = 2
    while (existingTags.has(`${tag} (${suffix})`)) suffix++
    tag = `${tag} (${suffix})`
    existingTags.add(tag)
  }
  assigned.add(tag)
  if (!firstTag.has(node.tag)) firstTag.set(node.tag, tag)
  return {
    tag, region: regionOf(node.tag),
    endpoint: index >= inputOutbounds.length || clientEndpoints.has(node.type),
    outbound: { ...node, tag },
  }
})

const directTags = new Set((source.outbounds ?? []).filter(node => node?.type === 'direct').map(node => node.tag))
for (const { outbound } of copies) {
  if (!outbound.detour) continue
  if (firstTag.has(outbound.detour)) outbound.detour = firstTag.get(outbound.detour)
  else if (directTags.has(outbound.detour)) delete outbound.detour
  else throw new Error(`节点 ${outbound.tag} 的前置出站 ${outbound.detour} 不在订阅节点中`)
}

const all = copies.map(({ tag }) => tag)
const limit = autoLimit('maxAuto')
const regionalLimit = autoLimit('maxRegionAuto')

function fillPool(tag, pool, max = Infinity) {
  const group = placeholders.get(tag)
  if (!group) throw new Error(`模板缺少节点组：${tag}`)
  group.outbounds = pool.length ? pool.slice(0, max) : [noNodes]
}

fillPool('AUTO', all, limit)
fillPool('SELECT', all)
for (const code of codes) {
  const pool = copies
    .filter(({ region }) => region?.id === code || (region?.area ?? 'OTHER') === code)
    .map(({ tag }) => tag)
  fillPool(`${code}-AUTO`, pool, regionalLimit)
  fillPool(`${code}-SELECT`, pool)
}
const googleRegions = new Set(['US', 'JP', 'SG', 'TW', 'KR', 'UK', 'DE', 'CA', 'NL', 'AU'])
const preferred = copies.filter(({ region }) => googleRegions.has(region?.id)).map(({ tag }) => tag)
fillPool('Google-AUTO', [...new Set([...preferred, ...all])], limit)
fillPool('Netflix-SELECT', all.filter(tag => /netflix|奈飞|奈飛|(?:^|[^a-z])nf(?:$|[^a-z])/i.test(tag)))

config.outbounds.push(...copies.filter(node => !node.endpoint).map(({ outbound }) => outbound))
config.endpoints = copies.filter(node => node.endpoint).map(({ outbound }) => outbound)

const blockControls = {
  banAd: ['acl/BanAD'],
  banProgramAd: ['acl/BanProgramAD'],
  easyList: ['acl/BanEasyList', 'acl/BanEasyListChina'],
  easyPrivacy: ['acl/BanEasyPrivacy'],
}
const disabled = new Set(Object.entries(blockControls)
  .filter(([flag]) => /^(0|false|off)$/i.test(String(args[flag])))
  .flatMap(([, tags]) => tags))
config.route.rules = config.route.rules.filter(rule =>
  !(rule.action === 'reject' && rule.rule_set?.every(tag => disabled.has(tag))))
config.route.rule_set = config.route.rule_set.filter(rule => !disabled.has(rule.tag))

if (String(args.aclCDN) === '1') {
  const raw = 'https://raw.githubusercontent.com/lanqiu777/singbox-sub-template/main/'
  const cdn = 'https://cdn.jsdelivr.net/gh/lanqiu777/singbox-sub-template@main/'
  for (const rule of config.route.rule_set) {
    if (rule.tag.startsWith('acl/') && rule.url.startsWith(raw)) {
      rule.url = cdn + rule.url.slice(raw.length)
    }
  }
}
const downloadClients = new Map([['DIRECT', 'client_direct'], ['PROXY', 'client_proxy']])
function selectDownloadClient(outbound, parameter) {
  const group = placeholders.get(outbound)
  if (!group || group.tag === noNodes || group.outbounds?.every(tag => tag === noNodes)) {
    throw new Error(`${parameter} 的下载出站不可用：${outbound}`)
  }
  if (!downloadClients.has(outbound)) {
    const proxy = config.http_clients.find(client => client.tag === 'client_proxy')
    const tag = `client_proxy_${outbound}`
    config.http_clients.push({ ...proxy, tag, detour: outbound })
    downloadClients.set(outbound, tag)
  }
  return downloadClients.get(outbound)
}

if (args.rulesVia) {
  config.route.default_http_client = selectDownloadClient(args.rulesVia, 'rulesVia')
}
if (args.uiVia) {
  const client = selectDownloadClient(args.uiVia, 'uiVia')
  config.experimental.clash_api.external_ui_download_detour = args.uiVia
  config.services.find(service => service.tag === 'sing-box-api').dashboard.http_client = client
}
$content = JSON.stringify(config, null, 2)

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

const probe = 'https://www.gstatic.com/generate_204'
const regions = [
  ['HK', 'APAC', '🇭🇰', 'HK|HKG|HONG[ _-]*KONG', /香港|九龙|九龍|新界/],
  ['JP', 'APAC', '🇯🇵', 'JP|JPN|JAPAN|TOKYO|OSAKA|NAGOYA|FUKUOKA|KIX|NRT|HND', /日本|东京|東京|大阪|埼玉|名古屋|福冈|福岡/],
  ['SG', 'APAC', '🇸🇬', 'SG|SGP|SINGAPORE|SIN', /新加坡|狮城|獅城/],
  ['TW', 'APAC', '🇹🇼', 'TW|TWN|TAIWAN|TAIPEI|TPE', /台湾|臺灣|台北|臺北|台中|臺中|高雄|新北|彰化/],
  ['KR', 'APAC', '🇰🇷', 'KR|KOR|KOREA|SEOUL|ICN', /韩国|韓國|首尔|首爾|仁川/],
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
  ['US', 'AMERICAS', '🇺🇸🇺🇲', 'US|USA|UNITED[ _-]*STATES|LOS[ _-]*ANGELES|SEATTLE|NEW[ _-]*YORK|CHICAGO|DALLAS|SFO|LAX|SEA', /美国|美國|洛杉矶|洛杉磯|硅谷|矽谷|西雅图|西雅圖|纽约|紐約|圣何塞|聖何塞|波特兰|波特蘭/],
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
].map(([id, area, flags, aliases, han]) => ({
  id, area, han, flags: flags.match(/\p{Regional_Indicator}{2}/gu),
  aliases: new RegExp(`(?:^|[^a-z0-9])(?:${aliases})(?=$|[^a-z])`, 'i'),
}))

function regionOf(tag) {
  // For labels such as "HK → JP", the segment on the right describes the exit.
  const segments = tag.normalize('NFKC').split(/\s*(?:→|⇒|->|=>)\s*/u).reverse()
  for (const part of segments) {
    const region = regions.find(({ flags }) => flags.some(flag => part.includes(flag)))
      ?? regions.find(({ han }) => han.test(part))
      ?? regions.find(({ aliases }) => aliases.test(part))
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

function selector(tag, options) {
  return {
    type: 'selector', tag, outbounds: [...new Set(options)],
    default: options[0], interrupt_exist_connections: false,
  }
}

function urltest(tag, options, limit = Infinity, tolerance = 80, interval = '8m') {
  return {
    type: 'urltest', tag, outbounds: options.slice(0, limit),
    url: probe, interval, tolerance, interrupt_exist_connections: false,
  }
}

const areas = ['APAC', 'AMERICAS', 'EUROPE', 'MIDDLE-EAST', 'AFRICA', 'OTHER']
const codes = [...regions.map(({ id }) => id), ...areas]
const reserved = new Set([
  ...config.outbounds.map(({ tag }) => tag),
  ...codes.flatMap(code => [`${code}-AUTO`, `${code}-SELECT`]),
  'Google-AUTO', 'Netflix-SELECT',
])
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
const groups = [urltest('AUTO', all, limit), selector('SELECT', all)]
const regionalChoices = []
for (const code of codes) {
  const pool = copies
    .filter(({ region }) => region?.id === code || (region?.area ?? 'OTHER') === code)
    .map(({ tag }) => tag)
  if (!pool.length) continue
  const auto = `${code}-AUTO`
  const select = `${code}-SELECT`
  groups.push(urltest(auto, pool, regionalLimit), selector(select, pool))
  regionalChoices.push(auto, select)
}
const googleRegions = new Set(['US', 'JP', 'SG', 'TW', 'KR', 'UK', 'DE', 'CA', 'NL', 'AU'])
const preferred = copies.filter(({ region }) => googleRegions.has(region?.id)).map(({ tag }) => tag)
const googlePool = [...new Set([...preferred, ...all])]
groups.push(urltest('Google-AUTO', googlePool, limit, 150, '12m'))
const netflix = all.filter(tag => /netflix|奈飞|奈飛|(?:^|[^a-z])nf(?:$|[^a-z])/i.test(tag))
if (netflix.length) groups.push(selector('Netflix-SELECT', netflix))

const specificChoices = {
  'AI-ALL': ['US-SELECT', 'JP-SELECT', 'SG-SELECT'],
  'Gemini': ['AI-ALL'],
  'Google-AI-Tools': ['Google', 'AI-ALL'],
  'Google': ['US-SELECT', 'JP-SELECT', 'SG-SELECT'],
  'YouTube': ['Media-ALL'],
  'Netflix': ['Netflix-SELECT'],
  'Bahamut': ['TW-AUTO', 'Media-ALL'],
  'Bilibili': ['TW-SELECT', 'HK-SELECT', 'China-Media'],
  'Apple-TV+': ['Media-ALL'],
}
const available = new Set([...config.outbounds.map(({ tag }) => tag), ...groups.map(({ tag }) => tag)])
const selectors = config.outbounds.filter(group => group.type === 'selector' && group.tag !== 'SELECT')
for (const group of selectors) {
  const fallback = group.tag === 'Bahamut' ? 'Media-ALL' : 'PROXY'
  const preferredChoices = [group.default, ...(specificChoices[group.tag] ?? [])]
  const options = [
    ...preferredChoices, fallback, 'AUTO', 'SELECT', ...regionalChoices, 'DIRECT',
  ].filter(tag => tag !== group.tag && available.has(tag))
  Object.assign(group, selector(group.tag, options))
}

const leaves = copies.filter(node => !node.endpoint).map(({ outbound }) => outbound)
config.outbounds = [
  ...config.outbounds.filter(group => group.tag !== 'AUTO' && group.tag !== 'SELECT'),
  ...groups, ...leaves,
]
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

if (String(args.tun) === '0') config.inbounds = config.inbounds.filter(inbound => inbound.type !== 'tun')
if (String(args.aclCDN) === '1') {
  const raw = 'https://raw.githubusercontent.com/lanqiu777/singbox-sub-template/main/'
  const cdn = 'https://cdn.jsdelivr.net/gh/lanqiu777/singbox-sub-template@main/'
  for (const rule of config.route.rule_set) {
    if (rule.tag.startsWith('acl/') && rule.url.startsWith(raw)) {
      rule.url = cdn + rule.url.slice(raw.length)
    }
  }
}
if (args.rulesVia && args.rulesVia !== 'DIRECT') {
  if (!available.has(args.rulesVia)) throw new Error(`规则集下载出站不存在：${args.rulesVia}`)
  config.http_clients.find(client => client.tag === 'rule-download').detour = args.rulesVia
}
$content = JSON.stringify(config, null, 2)

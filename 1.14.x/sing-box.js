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
  ['hk', '🇭🇰', 'HK|HKG|HONG[ _-]*KONG', /香港|九龙|九龍|新界|(?:^|[\s_|-])港(?=$|[\d\s_|-])/],
  ['tw', '🇹🇼', 'TW|TWN|TAIWAN|TAIPEI|TPE', /台湾|臺灣|台北|臺北|台中|臺中|高雄|新北|彰化|(?:^|[\s_|-])[台臺](?=$|[\d\s_|-])/],
  ['jp', '🇯🇵', 'JP|JPN|JAPAN|TOKYO|OSAKA|NAGOYA|FUKUOKA|KIX|NRT|HND', /日本|东京|東京|大阪|埼玉|名古屋|福冈|福岡|(?:^|[\s_|-])日(?=$|[\d\s_|-])/],
  ['sg', '🇸🇬', 'SG|SGP|SINGAPORE|SIN', /新加坡|狮城|獅城|(?:^|[\s_|-])新(?=$|[\d\s_|-])/],
  ['us', '🇺🇸🇺🇲', 'US|USA|UNITED[ _-]*STATES|LOS[ _-]*ANGELES|SEATTLE|NEW[ _-]*YORK|CHICAGO|DALLAS|SFO|LAX|SEA', /美国|美國|洛杉矶|洛杉磯|硅谷|矽谷|西雅图|西雅圖|纽约|紐約|圣何塞|聖何塞|波特兰|波特蘭|(?:^|[\s_|-])美(?=$|[\d\s_|-])/],
].map(([tag, flags, aliases, han]) => {
  const alternatives = aliases.split('|')
  const codes = alternatives.filter(alias => /^[A-Z]{2}$/.test(alias))
  const names = alternatives.filter(alias => !codes.includes(alias))
  const pattern = options => new RegExp(`(?:^|[^a-z0-9])(?:${options.join('|')})(?=$|[^a-z])`, 'i')
  return {
    tag, han, flags: flags.match(/\p{Regional_Indicator}{2}/gu),
    code: pattern(codes), place: pattern(names),
  }
})

function regionOf(tag) {
  // A relay label describes the exit after the final arrow.
  const exit = tag.normalize('NFKD').replace(/\p{Mark}/gu, '')
    .split(/\s*(?:→|⇒|➜|⟶|->|=>)\s*/u).pop()
  const flags = exit.match(/\p{Regional_Indicator}{2}/gu)
  if (flags) return regions.find(region => region.flags.includes(flags[flags.length - 1]))?.tag ?? 'other'

  const region = regions.find(({ han }) => han.test(exit))
    ?? regions.find(({ place }) => place.test(exit))
    ?? regions.find(({ code }) => code.test(exit))
  return region?.tag ?? 'other'
}

function autoLimit(key) {
  const defaultLimit = key === 'maxAuto' ? 0 : 15
  const value = String(args[key] ?? defaultLimit).toLowerCase()
  if (value === 'all' || value === '0') return Infinity
  if (/^[1-9][0-9]*$/.test(value) && Number.isSafeInteger(Number(value))) return Number(value)
  throw new Error(`${key} 应为正整数或 all`)
}

const regionalTags = [...regions.map(({ tag }) => tag), 'other']
const noNodes = 'NO-NODES'
const legacyRegionAliases = new Map(regionalTags.flatMap(tag => [
  [`${tag.toUpperCase()}-SELECT`, tag],
  [`${tag.toUpperCase()}-AUTO`, `${tag}-auto`],
]))

function migrateRegionalGroups(outbounds) {
  const byTag = new Map(outbounds.map(group => [group.tag, group]))
  const currentTags = [...legacyRegionAliases.values()]
  const missing = currentTags.find(tag => !byTag.has(tag))
  if (!missing) return outbounds

  // Sub-Store can cache the template and its script separately.
  const oldGroup = /^(?:[A-Z]{2}|APAC|AMERICAS|EUROPE|MIDDLE-EAST|AFRICA|OTHER)-(?:SELECT|AUTO)$/
  const legacyPools = new Set(outbounds
    .filter(group => oldGroup.test(group.tag) &&
      group.outbounds?.length === 1 && group.outbounds[0] === noNodes)
    .map(group => group.tag))
  if (![...legacyRegionAliases.keys()].every(tag => legacyPools.has(tag))) {
    throw new Error(`模板缺少节点组：${missing}。请用同一提交版本的 sing-box.json 和 sing-box.js。`)
  }

  const services = outbounds.filter(group => !legacyPools.has(group.tag) && !currentTags.includes(group.tag))
  for (const group of services) {
    if (!group.outbounds?.some(tag => legacyPools.has(tag))) continue
    const options = group.outbounds.filter(tag => !legacyPools.has(tag))
    for (const [oldTag, tag] of legacyRegionAliases) {
      if (group.outbounds.includes(oldTag)) options.push(tag)
    }
    if (legacyPools.has(group.default)) {
      group.default = legacyRegionAliases.get(group.default) ??
        (group.default.endsWith('-AUTO') ? 'other-auto' : 'other')
      options.push(group.default)
    }
    group.outbounds = [...new Set(options)]
  }

  const pools = Array.from(legacyRegionAliases, ([oldTag, tag]) => ({
    ...(byTag.get(tag) ?? byTag.get(oldTag)), tag,
  }))
  return [...services, ...pools]
}

config.outbounds = migrateRegionalGroups(config.outbounds)
const placeholders = new Map(config.outbounds.map(group => [group.tag, group]))
const reserved = new Set(placeholders.keys())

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
for (const region of regionalTags) {
  const pool = copies.filter(node => node.region === region).map(({ tag }) => tag)
  fillPool(`${region}-auto`, pool, regionalLimit)
  fillPool(region, pool)
}
const googleRegions = new Set(['us', 'jp', 'sg', 'tw'])
const preferred = copies.filter(({ region }) => googleRegions.has(region)).map(({ tag }) => tag)
fillPool('Google-AUTO', [...new Set([...preferred, ...all])], limit)
fillPool('Netflix-SELECT', all.filter(tag => /netflix|奈飞|奈飛|(?:^|[^a-z])nf(?:$|[^a-z])/i.test(tag)))

config.outbounds.push(...copies.filter(node => !node.endpoint).map(({ outbound }) => outbound))
config.endpoints = copies.filter(node => node.endpoint).map(({ outbound }) => outbound)

const blockControls = {
  banAd: ['geosite-category-ads'],
  banProgramAd: ['geosite-category-ads-and-telemetry@cn'],
  easyList: ['geosite-category-ads-all@ads', 'geosite-cn@ads'],
  easyPrivacy: ['geosite-category-telemetry'],
}
const disabled = new Set(Object.entries(blockControls)
  .filter(([flag]) => /^(0|false|off)$/i.test(String(args[flag])))
  .flatMap(([, tags]) => tags))
config.route.rules = config.route.rules.filter(rule =>
  !(rule.action === 'reject' && rule.rule_set?.every(tag => disabled.has(tag))))
config.route.rule_set = config.route.rule_set.filter(rule => {
  if (!Array.isArray(rule.tag)) return !disabled.has(rule.tag)
  rule.tag = rule.tag.filter(tag => !disabled.has(tag))
  return rule.tag.length > 0
})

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

function downloadOutbound(outbound) {
  return legacyRegionAliases.get(outbound) ?? outbound
}

if (args.rulesVia) {
  const client = selectDownloadClient(downloadOutbound(args.rulesVia), 'rulesVia')
  config.route.default_http_client = client
  for (const rule of config.route.rule_set) {
    if (rule.type === 'remote' && rule.http_client === 'client_direct') rule.http_client = client
  }
}
if (args.uiVia) {
  const outbound = downloadOutbound(args.uiVia)
  const client = selectDownloadClient(outbound, 'uiVia')
  config.experimental.clash_api.external_ui_download_detour = outbound
  config.services.find(service => service.tag === 'sing-box-api').dashboard.http_client = client
}
$content = JSON.stringify(config, null, 2)

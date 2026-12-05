# sing-box 1.14.x 分流模板

这套模板由 Sub-Store 把订阅节点填入 sing-box 配置。地区按节点名称识别，Google、AI、媒体各有独立策略组。验证版本为 sing-box **1.14.7**。

## 在 Sub-Store 中使用

1. 新建文件，文件类型选择普通远程文件。内容地址填 [sing-box.json](https://raw.githubusercontent.com/lanqiu777/singbox-sub-template/main/1.14.x/sing-box.json)。
2. 添加「脚本操作」，选择通过链接加载，填下面的地址。例子使用名为 `zh` 的组合。单订阅改为 `type=subscription`，`name` 填实际名称并做 URL 编码。
   ```text
   https://raw.githubusercontent.com/lanqiu777/singbox-sub-template/main/1.14.x/sing-box.js#name=zh&type=%E7%BB%84%E5%90%88
   ```
3. 把 Sub-Store 生成的文件链接导入 sing-box。基础配置只开启本机混合代理 `127.0.0.1:57890`。需要 TUN 时，用生成后的配置和系统对应的 TUN 文件一起运行。
4. 在客户端策略组或网页面板中切换出站。配置会缓存手选结果。

若 Sub-Store 的主机访问 GitHub Raw 不稳定，两个文件地址可以使用同一 CDN，分别填入以下地址。

```text
https://cdn.jsdelivr.net/gh/lanqiu777/singbox-sub-template@main/1.14.x/sing-box.json
https://cdn.jsdelivr.net/gh/lanqiu777/singbox-sub-template@main/1.14.x/sing-box.js#name=zh&type=%E7%BB%84%E5%90%88
```

如果预览提示「模板缺少节点组」，检查远程 JSON 和脚本是否从同一版本下载。取用同一 Git 提交的两个 Raw 链接可以避开分别缓存的 `main` 或 CDN 文件。保持脚本链接末尾的 `#name=…&type=…` 参数。

## 网页管理面板

| 面板 | 访问地址 | 下载设置 |
| --- | --- | --- |
| Clash UI（Yacd-meta） | [127.0.0.1:60001/ui/](http://127.0.0.1:60001/ui/) | `experimental.clash_api.external_ui_download_detour` |
| sing-box Dashboard | [127.0.0.1:60000/dashboard/](http://127.0.0.1:60000/dashboard/) | `services[].dashboard.http_client` |

两个面板都只监听本机。Yacd-meta 首次打开会提示添加后端，协议选 HTTP，Host 填 `127.0.0.1`，Port 填 `60001`，点「Add」后在已保存后端里选中该地址。sing-box Dashboard 默认识别同源服务，若显示连接表单，URL 用 `http://127.0.0.1:60000`。模板的 Secret 默认留空。

模板提供两个共享 HTTP client。`client_direct` 直连并使用本地 DNS 用于下载规则和原生 Dashboard，`client_proxy` 使用 `PROXY` 出站。Clash UI 的下载字段接受的是出站标签。若设备直连 GitHub 下载失败，可在 Sub-Store 脚本地址加 `&uiVia=SELECT` 后重新生成配置并重启。原生 Dashboard 会选用匹配该出口的 HTTP client，Yacd-meta 直接使用该出站。`rulesVia` 单独控制规则集下载。 [Clash API 文档](https://github.com/SagerNet/sing-box/blob/v1.14.7/docs/configuration/experimental/clash-api.md) · [原生 API 文档](https://github.com/SagerNet/sing-box/blob/v1.14.7/docs/configuration/service/api.md)

首次启动要写入工作目录下的 `ui/clash` 和 `ui/sing-box`，可以用 CLI 的 `-D` 指定可写的工作目录。如果网页返回 404，先确认访问正确端口和路径，再看日志里是否有 `download external ui error` 或 `update dashboard`，并检查对应目录根部有没有 `index.html`。如果自动下载失败，可以在能访问 GitHub 的设备下载 ZIP，把归档最外层目录中的内容解压到对应位置，使 `index.html` 和 `assets` 直接位于面板目录。目录里已有不完整文件时，可先把旧目录改名保留，再用空目录重试。 [Yacd-meta ZIP](https://codeload.github.com/MetaCubeX/Yacd-meta/zip/refs/heads/gh-pages) · [sing-box Dashboard ZIP](https://codeload.github.com/SagerNet/sing-box-dashboard/zip/refs/heads/gh-pages)

## 按需启用 TUN

下载 [Linux TUN JSON](1.14.x/tun-linux.json) 或 [Windows TUN JSON](1.14.x/tun-windows.json)，与 Sub-Store 生成的配置同时指定。两个配置默认只接管 FakeIP 和 TUN DNS 路由，保留宿主机对外服务及 Docker、虚拟机使用的系统路由。启动命令、端口诊断、真实 IP 全量接管和平台差异见 [TUN 使用说明](docs/tun.md)。

## 策略组和默认出口

| 策略组 | 默认和可调选项 |
| --- | --- |
| `AUTO` / `SELECT` | 全局测速 / 从订阅的全部节点中手选，对应参考配置的 `all-auto` / `all`。普通代理和无匹配流量默认跟随 `AUTO`。 |
| 地区测速和手选 | 香港 `hk`、台湾 `tw`、日本 `jp`、新加坡 `sg`、美国 `us` 和其他 `other`。每组同名标签用于手选，`-auto` 用于测速。其余地区和未识别的节点归入 `other`。中转标签按最后一个箭头后的出口归组。 |
| `Google` | 默认走 `Google-AUTO`。也可固定到 `us`、`jp`、`sg` 或其他地区手选。Google 登录、API、Fonts、`gstatic.com`、`googleusercontent.com`、reCAPTCHA、Play 都纳入路由。FCM 和 Google CN 可单独切换，默认跟随 Google。 |
| `Gemini` / `Google-AI-Tools` | Gemini、AI Studio、Generative Language API 单独匹配。NotebookLM、Antigravity 和相关 Cloud Code API 可单独调整。默认与 Google 共用出口，涵盖登录和静态资源。 |
| `OpenAI` / `Codex` | Codex CLI 在可识别进程且目的地匹配 OpenAI 时用独立规则。ChatGPT 网页 Codex 与 ChatGPT 共用域名，走 `OpenAI`。两组默认共用出口，保持登录与 API 一致。 |
| `Claude` / `Claude-Code` | Claude Code CLI 在可识别进程且目的地匹配 Anthropic 时独立分流，`code.claude.com` 也有专门规则。共用网页或 API 域名、进程不可见时按 `Claude` 路由。 |
| `AI-ALL` | OpenAI、Claude、Microsoft Copilot、GitHub Copilot 和其他 AI 默认汇入这个组。其他 AI 由 ACL4SSR AI、SagerNet AI 分类和 Perplexity、Cursor、Grok、Mistral 等补充域名匹配。首次使用 `SELECT` 会取订阅的首个节点，重要流量可先在这一组选择已验证的固定节点。 |
| `Media-ALL` | 国外媒体的集中策略。Netflix、Disney+、Prime Video、Max、Hulu、Paramount+、Peacock、Twitch、DAZN、ESPN、Crunchyroll、Spotify、TikTok 默认跟随。YouTube 默认跟随 `Google`，也可改用 `Media-ALL`。Apple TV+ 默认跟随 Apple，巴哈姆特默认跟随 `Media-ALL`，可选台湾手选或测速。Bilibili、国内媒体默认直连。 |
| `Microsoft` / `Apple` | 默认 `DIRECT`。Bing、OneDrive、Apple Intelligence、Apple TV+ 有各自的选择组。Codex、Copilot、Gemini 等具体 AI 先于通用厂商规则匹配。 |
| ACL4SSR 其他分类 | 保留局域网直连、广告与遥测拦截、Steam 中国、游戏平台、网易云音乐、Telegram、国内外域名、下载和 CN GeoIP 的策略入口。对应上游见下方说明。 |

Gemini、GitHub 等服务组的 `default` 和 `outbounds` 已在 JSON 中写好。每个服务都能直接选任意地区测速或手选，也能用全局策略或直连。例如可以同时配置 `Gemini → jp-auto`、`GitHub → sg`、`Codex → us`。Sub-Store 脚本填入各组的节点成员，并保留服务组的默认值和选项。没有匹配节点的地区只显示 `NO-NODES`，选中时连接会被拒绝。升级后可以在客户端重新选择已改名的地区组，`rulesVia` 和 `uiVia` 仍接受保留地区的旧参数名。 [1.13 分组参考](https://gist.githubusercontent.com/ambiguous-pointer/d8a563147b2bec8fc35a1ab607f0bfed/raw/d80d99016e2ffeb2875d6c481f4223ecfbb3eaec/config.json)

所有测速组使用 `https://www.gstatic.com/generate_204`。Google 测速组把常用候选地区排在前面，并设置更长的间隔和更大的延迟容差。测速只能判断探针延迟，Google 登录状态、节点 IP 信誉、Gemini 地区资格及流媒体解锁需要用实际服务验证。Google 出现反复登录或静态资源失败时，先固定 `Google` 出口，并检查 `Gemini`、`YouTube`、`Google-FCM`、`Google-CN` 是否仍跟随它。TUN 的 A/AAAA 查询使用 FakeIP 保留域名。Google 相关的真实地址查询使用经 Google 策略发出的 DoH。

## 可选参数

将参数追加到脚本地址的 `#name=…&type=…` 后。

| 参数 | 作用 |
| --- | --- |
| `dedup=1` | 按完整连接配置去重，保留第一项。重名但协议、认证、传输、TLS 或前置出站不同的节点仍可保留。默认关闭。 |
| `excludeInsecure=1` | 排除跳过 TLS 证书校验的节点（`tls.insecure: true`，例如订阅中的 `skip-cert-verify: true`），以及依赖它们作为前置出站的节点。普通无 TLS 节点继续保留。默认关闭。 |
| `sourceSuffix=subscription` | 节点名追加原始子订阅名。有显示名时优先使用显示名，也可简写为 `sourceSuffix=1`。使用 `sourceSuffix=collection` 可改为追加组合订阅名。默认关闭。 |
| `suffixSep=%20%7C%20` | 自定义来源后缀分隔符。默认显示为 `节点名 \| 来源`。 |
| `maxAuto=60` | 限制全局和 Google 测速节点数，默认 `all`。 |
| `maxRegionAuto=15` | 每个地区组的测速上限，默认 15。设为 `all` 可测速全部。手选组保留全部节点。 |
| `banAd=0`、`banProgramAd=0`、`easyList=0`、`easyPrivacy=0` | 分别关闭基础广告、中国应用广告与遥测、扩展广告、遥测规则。沿用旧参数名，下载的是 SagerNet 对应分类。 |
| `rulesVia=SELECT` | 用指定策略组下载规则集，默认直连。 |
| `uiVia=SELECT` | 用指定策略组下载两个网页面板，默认直连。也可用 `PROXY` 或有节点的地区组。 |

例如，给组合订阅追加 `&dedup=1&excludeInsecure=1&sourceSuffix=subscription`。地区与 Netflix 标签仍按原节点名识别。来源后缀使用 Sub-Store 的内部节点元数据，组合中缺少子订阅元数据的节点保留原名。 [Sub-Store 参数说明](https://github.com/sub-store-org/Sub-Store/wiki/链接参数说明)

## 规则来源与更新

`route.rule_set` 使用 sing-box 1.14 的 `tag` 数组和 `{tag}` 占位符。64 个远程规则集共用 3 条 URL 声明。例如 `geosite-openai` 会展开为 `…/geosite-openai.srs`，路由和 DNS 通过这个标签引用对应规则。 [官方 rule-set 文档](https://sing-box.sagernet.org/configuration/rule-set/#tag)

| 规则来源 | 内容 |
| --- | --- |
| [SagerNet sing-geosite](https://cdn.jsdelivr.net/gh/SagerNet/sing-geosite@rule-set/) | Google 登录与静态资源、AI、媒体、游戏、国内外域名、广告和遥测。 |
| [MetaCubeX meta-rules-dat](https://cdn.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@sing/) | 私有网络、Google、Cloudflare、Telegram、X、Apple 和 Netflix 的 IP 规则。 |
| [SagerNet sing-geoip](https://api.github.com/repos/SagerNet/sing-geoip/contents?ref=rule-set) | 中国 IP 规则。 |
| [ACL4SSR Online Full Adblock Plus](https://cdn.jsdelivr.net/gh/ACL4SSR/ACL4SSR@HEAD/Clash/config/ACL4SSR_Online_Full_AdblockPlus.ini) | 分流分类参考。项目的 Clash `.list` 由 SagerNet 和 MetaCubeX 可用的规则集映射。 |

远程规则默认走 `client_direct`，每 `24h0m0s` 检查更新。没有可用缓存时，先尝试从工作目录读取 `rules/{tag}.srs`，例如 `rules/geosite-openai.srs`。文件缺失时会记录警告并从上游下载。`initial_path` 用来读取你预置的文件。启动后仍可在后台刷新，下载的内容由内核缓存。日志默认级别为 `warn`。ACL4SSR 中独有的 UnBan 白名单、EasyList/China/EasyPrivacy 条目、中国公司 IP、FCM 专用 IP 以及 URL 路径规则和现有上游分类的覆盖范围有差异。通用私网、广告、遥测、中国 IP 与 Google IP 分别使用对应的上游规则。手动覆盖过旧规则标签的配置，请按当前 `route.rule_set` 更新引用。 [ACL4SSR 规则目录](https://cdn.jsdelivr.net/gh/ACL4SSR/ACL4SSR@HEAD/)

服务规则优先引用上游。Codex、Claude Code 和下载工具的进程列表集中在 `route.rule_set` 的内联规则集，NotebookLM 和 Antigravity 从 Gemini 分类里单独分流。Google 共享静态和 API 域名优先走 Google，以保持 Fonts 等资源和 Google 主服务的出口一致。网易云音乐、Microsoft Copilot、Paramount+、Peacock、Crunchyroll 和个别上游未覆盖域名保留简短的路由条件。下载策略使用 BitTorrent 识别、上游下载分类和进程名。 [SagerNet sing-geosite](https://github.com/SagerNet/sing-geosite/tree/rule-set)

自定义应用匹配可以写成 `type: inline`，或存成含 `version` 和 `rules` 的独立 JSON 文件，经 `rule-set compile` 生成 `.srs`。进程名、进程路径正则、Android 包名和包名正则均可放入规则集。如果包含 `package_name_regex`，源文件使用 `version: 5`。出站、`action`、`inbound` 限制和匹配优先级仍在 `route.rules` 设置。使用本地文件时，规则集声明的 `type` 为 `local`，并配置 `path`。 [Headless Rule](https://sing-box.sagernet.org/configuration/rule-set/headless-rule/) · [源文件格式](https://sing-box.sagernet.org/configuration/rule-set/source-format/)

## 1.14 配置和校验

基础模板与两个 TUN 文件均声明官方 `$schema`。DNS 使用类型化服务和 1.14 识别的 `preferred_by`，让 hosts 和 mDNS 优先用本地解析。FakeIP 的 `query_type` 规则限定在 `tun-in`。规则下载通过 `route.rule_set[].http_client` 引用共享客户端，`route.default_http_client` 用于没有单独指定客户端的规则集。DNS 超时已显式配置，FakeIP 映射可持久化。通用 `stack` 字段由内核选择默认值，配置同时兼容 1.14.7 的 schema 与在线 schema。 [1.14.7 官方配置](https://github.com/SagerNet/sing-box/tree/v1.14.7/docs/configuration) · [1.14 迁移说明](https://github.com/SagerNet/sing-box/blob/v1.14.7/docs/migration.md)

安装 Python 的 `jsonschema` 后，下面的命令会用官方在线 schema 和固定到 1.14.7 的官方 schema 检查三份 JSON。也可传入 Sub-Store 输出路径。

```sh
python3 tools/check-schema.py
python3 tools/check-schema.py config.json
sing-box check -c config.json -c tun-linux.json
```

`sing-box check` 还会检查 schema 无法表达的策略组依赖和平台选项。Windows 检查时换用 `tun-windows.json`。 [官方在线 schema](https://sing-box.sagernet.org/schema.json) · [1.14.7 固定版 schema](https://github.com/SagerNet/sing-box/blob/v1.14.7/docs/schema.json)

如果含 WireGuard 的文件经 `sing-box merge` 输出，1.14.7 可能把单项的 `address`、`allowed_ips` 缩写成字符串。1.14.7 schema 和内核都接受这种写法，在线 schema 当前要求数组。对这种合并输出，用对应版本的 schema 单独校验。

```sh
python3 tools/check-schema.py --schema https://raw.githubusercontent.com/SagerNet/sing-box/v1.14.7/docs/schema.json merged.json
```

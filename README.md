# sing-box 1.14.x 分流模板

这套模板由 Sub-Store 把订阅节点填入 sing-box 配置。地区按节点名称识别，Google、AI、媒体各有独立策略组。验证版本为 sing-box **1.14.7**。

## 在 Sub-Store 中使用

1. 新建文件，文件类型选择普通远程文件。内容地址填 [sing-box.json](https://raw.githubusercontent.com/lanqiu777/singbox-sub-template/main/1.14.x/sing-box.json)。
2. 添加「脚本操作」，选择通过链接加载，填下面的地址。例子使用名为 `zh` 的组合。单订阅改为 `type=subscription`，`name` 填实际名称并做 URL 编码。
   ```text
   https://raw.githubusercontent.com/lanqiu777/singbox-sub-template/main/1.14.x/sing-box.js#name=zh&type=%E7%BB%84%E5%90%88
   ```
3. 把 Sub-Store 生成的文件链接导入 sing-box。默认配置含 TUN 和仅监听本机的混合代理 `127.0.0.1:60011`。加 `&tun=0` 只保留混合代理。
4. 在客户端策略组中切换出站。桌面端可接入本机 Clash API `127.0.0.1:60020`。配置会缓存手选结果。

若 Sub-Store 的主机访问 GitHub Raw 不稳定，两个文件地址可以使用同一 CDN，分别填入以下地址。

```text
https://cdn.jsdelivr.net/gh/lanqiu777/singbox-sub-template@main/1.14.x/sing-box.json
https://cdn.jsdelivr.net/gh/lanqiu777/singbox-sub-template@main/1.14.x/sing-box.js#name=zh&type=%E7%BB%84%E5%90%88
```

## 策略组和默认出口

| 策略组 | 默认和可调选项 |
| --- | --- |
| `AUTO` / `SELECT` | 全局测速 / 从订阅的全部节点中手选。普通代理和无匹配流量默认跟随 `AUTO`。 |
| `HK`、`JP`、`SG`、`TW`、`KR`、`US` 等 | 每个识别到的地区生成独立的 `-AUTO` / `-SELECT`。另有亚太、欧洲、美洲、中东、非洲和未识别地区汇总。地区缺少节点时省略该对分组。中转标签如 `HK → JP` 优先识别箭头右侧。 |
| `Google` | 默认走 `Google-AUTO`。也可固定到 `US-SELECT`、`JP-SELECT`、`SG-SELECT` 或其他地区手选。Google 登录、API、Fonts、`gstatic.com`、`googleusercontent.com`、reCAPTCHA、Play 都纳入路由。FCM 和 Google CN 可单独切换，默认跟随 Google。 |
| `Gemini` / `Google-AI-Tools` | Gemini、AI Studio、Generative Language API 单独匹配。NotebookLM、Antigravity 和相关 Cloud Code API 可单独调整。默认与 Google 共用出口，涵盖登录和静态资源。 |
| `OpenAI` / `Codex` | Codex CLI 在可识别进程且目的地匹配 OpenAI 时用独立规则。ChatGPT 网页 Codex 与 ChatGPT 共用域名，走 `OpenAI`。两组默认共用出口，保持登录与 API 一致。 |
| `Claude` / `Claude-Code` | Claude Code CLI 在可识别进程且目的地匹配 Anthropic 时独立分流，`code.claude.com` 也有专门规则。共用网页或 API 域名、进程不可见时按 `Claude` 路由。 |
| `AI-ALL` | OpenAI、Claude、Microsoft Copilot、GitHub Copilot 和其他 AI 默认汇入这个组。其他 AI 由 ACL4SSR AI、SagerNet AI 分类和 Perplexity、Cursor、Grok、Mistral 等补充域名匹配。首次使用 `SELECT` 会取订阅的首个节点，重要流量可先在这一组选择已验证的固定节点。 |
| `Media-ALL` | 国外媒体的集中策略。Netflix、Disney+、Prime Video、Max、Hulu、Paramount+、Peacock、Twitch、DAZN、ESPN、Crunchyroll、Spotify、TikTok 默认跟随。YouTube 默认跟随 `Google`，也可改用 `Media-ALL`。Apple TV+ 默认跟随 Apple，巴哈姆特优先用台湾手选。Bilibili、国内媒体默认直连。 |
| `Microsoft` / `Apple` | 默认 `DIRECT`。Bing、OneDrive、Apple Intelligence、Apple TV+ 有各自的选择组。Codex、Copilot、Gemini 等具体 AI 先于通用厂商规则匹配。 |
| ACL4SSR 其他分类 | LAN 和 UnBan 在规则模式优先直连（Google 的下载域名跟随 Google CN），覆盖广告拦截、应用净化、EasyList、中国 EasyList、隐私防护、Steam 中国、游戏平台、网易云音乐、Telegram、中国域名、中国公司 IP、下载和 CN GeoIP。 |

所有测速组使用 `https://www.gstatic.com/generate_204`。Google 测速组把常用候选地区排在前面，并设置更长的间隔和更大的延迟容差。测速只能判断探针延迟，Google 登录状态、节点 IP 信誉、Gemini 地区资格及流媒体解锁需要用实际服务验证。Google 出现反复登录或静态资源失败时，先固定 `Google` 出口，并检查 `Gemini`、`YouTube`、`Google-FCM`、`Google-CN` 是否仍跟随它。TUN 的 A/AAAA 查询使用 FakeIP 保留域名。Google 相关的其他查询使用经 Google 策略发出的 DoH。

## 可选参数

将参数追加到脚本地址的 `#name=…&type=…` 后。

| 参数 | 作用 |
| --- | --- |
| `maxAuto=60` | 限制全局和 Google 测速节点数，默认 `all`。 |
| `maxRegionAuto=15` | 每个地区或汇总组的测速上限，默认 15。设为 `all` 可测速全部。手选组保留全部节点。 |
| `banAd=0`、`banProgramAd=0`、`easyList=0`、`easyPrivacy=0` | 分别关闭广告、应用净化、两套 EasyList、隐私规则。EasyList 和隐私表较大，可按设备内存取舍。 |
| `rulesVia=SELECT` | 用指定策略组下载规则集。默认直连下载。首次启动时需要确保该策略组的节点能访问规则源。 |
| `aclCDN=1` | ACL4SSR 二进制改用 jsDelivr 下载。 |
| `tun=0` | 只保留本机混合代理入站。 |

## 规则来源与更新

ACL4SSR 的 [Online Full Adblock Plus](https://github.com/ACL4SSR/ACL4SSR/blob/079be51298965266e62a319d2f5770622314fc10/Clash/config/ACL4SSR_Online_Full_AdblockPlus.ini) 共引用 34 个列表。本仓库将它们分别转换为 sing-box SRS，并保留原分类。转换和发布的派生规则遵循 ACL4SSR 的 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 许可证。源路径、版本及未转换条目见 [manifest.json](1.14.x/rules/acl4ssr/manifest.json)。

五条 ACL URL 正则按主机名转换。四条依赖 URL 路径、查询或应用层文本的规则无法在 sing-box 中等价匹配，详见清单。Prime Video 已有域名规则，下载组保留可匹配的域名和进程规则。HTTPS 同域路径的 AI 网页也有同样限制。规则按顺序匹配，通用广告规则保留 Google 登录和静态资源所需的例外。

补充二进制规则来自 [SagerNet sing-geosite](https://github.com/SagerNet/sing-geosite/tree/rule-set)、[SagerNet sing-geoip](https://github.com/SagerNet/sing-geoip/tree/rule-set) 和 [MetaCubeX meta-rules-dat](https://github.com/MetaCubeX/meta-rules-dat/tree/sing)。Sub-Store 接入方式参考 [sinspired/sub-store-template](https://github.com/sinspired/sub-store-template/tree/main/1.14.x)。

更新 ACL4SSR 规则时，用已安装的 sing-box 1.14.x 重新编译。把下方 SHA 换成要使用的 ACL4SSR 提交。

```sh
python3 tools/update-acl4ssr.py 079be51298965266e62a319d2f5770622314fc10
```

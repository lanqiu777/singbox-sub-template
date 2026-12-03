# Linux 和 Windows 的 TUN 配置

以下示例用 sing-box 1.14.7 CLI。先将 Sub-Store 生成的配置保存为 `config.json`，再下载对应平台的 TUN 文件。基础配置可独立运行，只合并当前系统对应的一个 TUN 文件。

## 运行

**Linux**

```sh
sing-box check -c config.json -c tun-linux.json
sudo sing-box run -c config.json -c tun-linux.json
```

**Windows**（提升权限的 PowerShell）

```powershell
.\sing-box.exe check -c config.json -c tun-windows.json
.\sing-box.exe run -c config.json -c tun-windows.json
```

需要给只接受单个文件的 CLI 封装交付配置时，用 `sing-box merge merged.json -c config.json -c tun-linux.json`。Windows 换成 `tun-windows.json`。关掉 TUN 时，只运行 `sing-box run -c config.json`。从旧模板升级请先在 Sub-Store 重新生成 `config.json`，避免合并出两个 `tun-in`。 [官方配置与合并说明](https://github.com/SagerNet/sing-box/blob/v1.14.7/docs/configuration/index.md)

## 默认路由

两份配置都只给 FakeIP 地址段 `198.19.0.0/16`、`fc00::/18` 和 TUN DNS 地址 `198.18.0.2`、`fc00:4000::2` 安装 TUN 路由。使用这套 DNS 的应用会按域名走 sing-box 分流。其余真实 IP 流量继续使用系统路由，宿主机对外监听服务的回包和容器网络可以使用原有路径。应用若直接访问真实 IP、自带 DoH 或仍缓存了启动前的真实地址，可能直连。系统 DNS 若仍返回真实 IP，先检查 TUN DNS 配置是否生效。

`dns_mode: "native"` 让内核配置系统的接口 DNS。基础模板对 `tun-in` 的 DNS 请求执行劫持，并只对该入站的 A/AAAA 使用 FakeIP。宿主机已有的 UDP/TCP 53 服务仍由原系统网络接收。本机代理也不会向外发 FakeIP。若虚拟网络已经使用这些网段，修改 TUN 的 `address` 和 `dns_address` 时，须同步修改对应的 `route_address`；更换 FakeIP 网段还要同步修改基础模板里的 `inet4_range`、`inet6_range`。 [官方 TUN DNS 和自定义路由](https://github.com/SagerNet/sing-box/blob/v1.14.7/docs/configuration/inbound/tun.md)

## Linux：Docker、Podman、libvirt 和多网卡

- `exclude_interface` 预设了常见的桥名。用 `ip -br link` 和 `ip -br addr` 找到实际接口，按需添加实际的 `br-…`、自建网桥或虚拟机接口。该字段使用接口全名。目的地址可通过 `route_exclude_address` 排除，包括自建网桥、VPN 和管理网段。
- `native` 在 Linux 上通过 systemd-resolved 配置接口 DNS。在启用 systemd-resolved 的系统上，可用 `resolvectl status sbtun0` 检查接口配置。其他 DNS 管理器需要自行把应由 TUN 分流的查询送到 TUN DNS，也可以给应用配置基础模板的本机混合代理。用 `dig @198.18.0.2 fonts.gstatic.com A` 检查 TUN DNS，再用系统默认解析器检查普通查询。
- 检查监听和回程时，用 `ss -lntup` 确认应用端口，再用 `ip route get <客户端IP> from <宿主机地址>` 确认回程网卡。从另一台设备实际连接 TCP 或 UDP。容器服务还需正确发布主机端口，分别检查 TCP 和 UDP。 [Docker 端口发布](https://docs.docker.com/engine/network/port-publishing/)
- 需要把真实 IP 流量也纳入透明代理时，在 Linux TUN 文件中删除 `route_address`，并在支持 nftables 的内核上启用 `auto_redirect`。保留 `route_exclude_address` 和已确认的桥接口。重新验证从外网来的 TCP、UDP 和容器端口映射，特别是多 WAN、策略路由或已有防火墙标记的主机。官方建议在适合的 Linux 内核上使用 `auto_redirect`。历史版本有公网入站 UDP 回包误入 TUN 的报告，1.14.7 所用的 sing-tun 已包含回复方向的判定。 [官方 auto_redirect 说明](https://github.com/SagerNet/sing-box/blob/v1.14.7/docs/configuration/inbound/tun.md#auto_redirect) · [UDP 回包报告](https://github.com/SagerNet/sing-tun/issues/95) · [1.14.7 所用 sing-tun 实现](https://github.com/SagerNet/sing-tun/blob/dcdf1d3ba7de/redirect_nftables_rules.go#L175-L208)

## Windows：Hyper-V、WSL2、Docker Desktop 和入站端口

- Windows 使用 TUN 路由与每接口 DNS，配置只声明 DNS 和 FakeIP 路由。Linux 的 `auto_redirect`、`exclude_interface`、`iproute2_*` 和 `netns` 选项仅用于 Linux。Windows 这里使用 `strict_route: false`，让系统继续处理现有多网卡路由和 DNS。它允许其他接口仍参与系统 DNS 查询。官方说明严格路由可能影响 VirtualBox，严格路由与 `hijack` 同用还会阻断其他网卡的 53 端口通信。 [官方 strict_route 说明](https://github.com/SagerNet/sing-box/blob/v1.14.7/docs/configuration/inbound/tun.md#strict_route) · [IPv6 严格路由问题](https://github.com/SagerNet/sing-box/issues/4560)
- 用 `Get-DnsClientServerAddress -InterfaceAlias 'sing-box-tun'` 和 `Get-NetRoute -InterfaceAlias 'sing-box-tun'` 核实实际设置。先运行 `Resolve-DnsName fonts.gstatic.com -Type A -Server 198.18.0.2 -DnsOnly`，再去掉 `-Server` 比较默认接口的解析结果。启动报 `Access is denied` 时，先确认在提升权限的终端启动，再排查 Wintun 网卡创建。 [Windows TUN 权限问题](https://github.com/SagerNet/sing-box/issues/4640)
- 从另一台设备访问宿主机的物理或桥接地址。用 `Get-NetTCPConnection -State Listen`、`Get-NetUDPEndpoint` 和 `Get-NetConnectionProfile` 检查监听地址和 Windows 防火墙配置。对于 Hyper-V、WSL2 NAT 或 Docker Desktop 内部的服务，再核对虚拟交换机、宿主端口发布以及对应的入站防火墙规则。`0.0.0.0` 是 IPv4 通配地址，IPv6 客户端还需要可达的 IPv6 监听。 [WSL 网络与防火墙](https://learn.microsoft.com/en-us/windows/wsl/networking)
- 如果刻意在 Windows 上接管真实 IP 流量，可在单独的本地副本删除 `route_address`，并用 `route_exclude_address` 排除实际的 LAN、虚拟网段及需要保留的对端地址。排除规则按目的 IP 匹配，不能按宿主机的监听端口保留任意公网客户端的回程。对外提供服务的机器优先使用仓库里的默认配置。 [官方 Windows TUN 说明](https://github.com/SagerNet/sing-box/blob/v1.14.7/docs/configuration/inbound/tun.md) · [Windows UDP 路由回环报告](https://github.com/SagerNet/sing-box/issues/4455)

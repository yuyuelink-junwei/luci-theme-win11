# luci-theme-win11 更新日志

> 说明：v1.0–v2.1 的源码在重做过程中被原地覆盖，没有保留快照，无法原样恢复，
> 因此本仓库从 v2.2 起完整记录代码；下面是每一版实际的更新与修复内容。

## v2.3.5

- 修多窗口堆叠时拖动 / 缩放失控（事件被其他窗口的 iframe 吞掉、缩放到边界时对边移动、单击最大化窗口标题栏就还原）。
- 修标签页被 cascade.css 固定高度裁切。
- LuCI 弹窗层级调到任务栏之上。
- `install.sh` 安装时清理 LuCI 缓存。

## v2.3.4 — 2026-11-29

- **修本地图片上传壁纸失败（上传链路三处修复）**：
  - **魔数检查不用 `od`**：不少 OpenWrt 的 BusyBox 没有 `od`，读不到文件头，
    任何图片都会被判 "not a JPEG or PNG"。现在改用 `head -c 3` / `head -c 4`
    对比文件头（JPEG `FF D8 FF`、PNG `89 50 4E 47`）。
  - **base64 解码器 fallback**：很多 BusyBox 没编译 `base64` 小程序
    （`base64: not found`），解码必然失败。现在按顺序找解码器：`base64` →
    `ucode`（LuCI 自带，一定有）→ `openssl`，都没有才报错并说明原因。
  - **8 KB 分片上传可重试**：前端把图片按 8 KB 分片（`set_wallpaper_file`，
    `data`/`index`/`total`）依次上传，每片在路由器上单独存成一个文件，
    重试同一片只会覆盖不会重复数据；最后一片到齐后才解码、校验（JPEG/PNG
    魔数、≤800 KB）并落盘，缺片会报具体缺了几片。

## v2.3.2 — 2026-11-29

- **修桌面窗口内容一片空白（v2.3 的 bug）**：点图标打开的窗口只显示一个
  "在新标签页打开"链接，iframe 里的页面看不到。原因是 `.win-app-loading` /
  `.win-app-error` 写了 `display:flex`，覆盖了浏览器默认的 `[hidden]` 隐藏
  规则，白底的错误层一直盖在 iframe 上面。现在给这两个类补上
  `[hidden]{display:none !important}`。
- **修上传壁纸最后一步总判"not a JPEG or PNG"**：文件头检查原来用 `od`
  读前 4 个字节，而不少 OpenWrt 的 BusyBox 没有 `od`，读出来是空的，任何图片
  都被拒绝。现在改成只用 shell 内置功能加 `head` 对比文件头（JPEG `FF D8 FF`、
  PNG `89 50 4E 47`），错误提示里也会带上解码后的字节数，方便排查。
- **修上传壁纸的真正主因：路由器没有 `base64` 命令**：BusyBox 里没编译
  `base64` 小程序（`base64: not found`），而 `set_wallpaper_file` 一直靠
  `base64 -d` 解码，所以最后一步必然报"invalid base64 data"，与图片大小无关。
  现在脚本按顺序找解码器：`base64`、`ucode`（LuCI 自己依赖，一定有）、
  `openssl`，都没有才报错并说明原因。下面那条"分片上传"是另一处独立的修复。
- **修本地图片上传壁纸失败**：`luci.win11` 的 `set_wallpaper_file` 用
  jshn 的 `json_load` 解析请求，它会把整个 JSON 当成**一个**命令行参数交给
  `jshn -r`，而 Linux 单个参数上限是 128 KiB，几百 KB 的图片 base64 后
  远超这个值，解析结果为空（报"missing data"或没有响应）；uhttpd 的 ubus
  接口对请求体大小也有限制。现在前端把图片按 8 KB 分片依次上传，每片在路由器上单独存成一个文件（重试同一片
  不会重复数据），传输中断时自动重试最多 3 次；
  （`data`/`index`/`total`），路由器端用 sed 直接从请求里取分片、存到
  /tmp，最后一片再检查片数齐全、解码、校验（JPEG/PNG 魔数、≤800 KB）并落盘。
  失败时会显示路由器返回的具体原因。

## v2.3.1 — 2026-11-29

- **修主题装上后还是 Argon（v2.3 的 bug）**：`uci get luci.main.mediaurlbase`
  明明已经是 `/luci-static/win11`、模板文件也在，但页面仍显示 Argon。
  原因是 LuCI 选主题时先编译 `themes/win11/header`，编译失败就一声不吭
  地退回 `luci.themes` 列表里下一个能编译的主题（Argon）。v2.3 新加的
  内嵌模式判断写了 `{% else: %}`，而 ucode 模板语法里 `else` 后面不能
  带冒号（Argon 和 luci-base 都写 `{% else %}`），所以 header.ut 和
  footer.ut 在路由器上编译失败，整个主题一次都没渲染出来。现在两处都
  改成 `{% else %}`，并用固件树里的目标版 ucode 解释器实测：6 个模板
  全部编译通过（之前只靠桩检查，没发现这个错误）。

## v2.3 — 2026-11-29

- **修壁纸持久化失效（v2.2 的 bug）**：换浏览器就恢复默认，根本原因是
  第一次安装时 `install.sh` 还没修，`/etc/config/win11` 从没建起来
  （`uci set` 建不了全新的配置文件），而 `luci.win11` 脚本里的
  `ensure_section` 同样是直接 `uci set` 没先 `touch` 文件，所以每次保存
  都悄悄失败，但接口还是返回 `ok:1`——保存假装成功，实际什么都没存，
  新浏览器一读就拿到 `default`。现在三处都修了：`ensure_section` 先
  `touch /etc/config/win11` 再 `uci set`；`set_wallpaper` /
  `set_wallpaper_file` 写完后 `uci -q get` 读回来核对、文件校验大小，
  写失败就返回明确的 `error`，不再假装成功；前端保存失败时在个性化
  面板里直接显示失败原因。`install.sh` 装完还会自检：调一次
  `ubus call luci.win11 get_wallpaper`，调不通就打印警告和诊断命令。
  注意：之前用旧版 `install.sh` 装过的路由器，要重新跑一次新版
  `install.sh`（或手动 `touch /etc/config/win11` 再重新设置一次壁纸）。
- **修本地上传壁纸失败**：除了 `ensure_section` 没 `touch` 的问题，还有
  一个原因：ubus 单条消息上限约 1MB（`UBUS_MAX_MSGLEN`，`libubus-io.c`
  里直接拒收超限消息），800KB 图片转 base64 后约 1.09MB，加上 JSON
  开销会超限导致调用直接失败（已在固件源码树的 ubus 源码里核实）。
  现在前端上传前把图片压得更小（最长边 1600px、JPEG 0.75），发送前
  检查 base64 长度，超过约 700KB 就提示“图片太大，请换张小一点的”
  而不是直接发；服务端保留解码后 ≤800KB 的上限，但返回明确的错误信息，
  前端把服务端返回的原因原样显示在面板里，不再静默失败。
- **多窗口堆叠**：从桌面图标、开始菜单、二级菜单、任务栏点开页面时，
  不再让主窗口整页跳转，而是开一个新窗口（iframe 嵌对应 LuCI 页面），
  主窗口保留；多个窗口堆叠显示，点谁谁到最前面。每个窗口都能拖动
  （拖标题栏）、缩放（拖边框 / 四角）、最小化（收到任务栏，点任务栏
  图标恢复）、最大化 / 还原、关闭（只关这个窗口，主窗口的关闭还是
  最小化）。任务栏为每个打开的窗口显示一个按钮，当前活动窗口高亮。
  最多同时开 6 个窗口，超了就聚焦最早的那个。关键是 iframe 里的页面
  不能再套一层 Win11 桌面：`header.ut` / `footer.ut` 加了内嵌模式，
  URL 带 `?embed=1` 时只渲染 `#maincontent`，不渲染桌面、任务栏、
  开始菜单和菜单脚本，iframe 的地址就是原 LuCI 地址加 `?embed=1`；
  内嵌模式下 CBI 表单、`cbi.js` 等功能照常（header 里除桌面壳之外的
  东西都没省）。iframe 加载失败（8 秒超时或加载出错）时窗口里显示
  提示和“在新标签页打开”链接，不会白屏。小屏（≤854px）保持原来的
  单窗口整页跳转，不开多窗口。
- **Netdata 内嵌**：右键菜单和“状态”二级菜单里的 Netdata 项，点开后
  在桌面上开一个 Win11 窗口，里面 iframe 嵌
  `http://当前路由器地址:19999`（地址用 `window.location.hostname`
  拼，不写死 IP），不再新开标签页。窗口标题 Netdata，图标是已有的
  折线图。iframe 加载失败（8 秒超时、或服务没运行）时窗口里显示
  提示，并给一个“在新标签页打开”链接。
- 预览（`preview.html`）同步更新：能演示多窗口（开两个窗口拖一拖、
  拉一拉、最小化恢复），Netdata 用 `http://192.168.1.1:19999` 占位地址
  演示 iframe 窗口。

## v2.2 — 2026-11-28

- **壁纸设置服务端持久化**：不再只存在浏览器里。选择存在路由器
  `/etc/config/win11`（section `config win11 'global'`，选项
  `wallpaper` / `wallpaper_url` / `wallpaper_file`），读写走
  `luci.win11` rpcd 接口（`root/usr/libexec/rpcd/luci.win11`，照
  `luci.51ddns` 的写法；权限在
  `root/usr/share/rpcd/acl.d/luci-theme-win11.json`）。
  换浏览器、换设备登录，壁纸都一样。上传的图片存在路由器
  `/www/luci-static/win11/custom-wallpaper.jpg`，只接受 JPEG/PNG、
  解码后不超过 800KB；自定义链接只接受 http/https 开头、2048 字符以内。
  rpcd 不可用时（预览、或没重装 rpcd 脚本的老版本）自动回退到
  localStorage，老版本行为不断。
- **默认壁纸可指定**：主题默认壁纸是独立文件
  `htdocs/luci-static/win11/wallpaper-default.jpg`（当前是 Linda
  指定的图：Kali 主题深色壁纸，1672×941，JPG 质量 85，271KB）。
  CSS 默认层写成图片层 + 下面的 Bloom 渐变两层叠加，文件不存在时
  自动露出 Bloom；想换默认图只需替换这个文件重新打包，不用改代码。
- **图标换成描边图标库**：桌面、开始菜单、二级菜单、任务栏、右键菜单
  共用同一套图标函数（`win11.js` 里的 `WIN11_ICONS` /
  `window.__win11Icon`）。图标是 24×24 描边 SVG（2px 描边、圆角端点，
  Lucide / Feather 风格），共 24 个，手绘后随主题发布，不从 CDN
  加载，路由器没网也能显示。按菜单节点名映射（状态→活动折线、
  系统→齿轮、网络→地球、服务→网格、防火墙→盾牌、Docker→集装箱、
  OpenClash→闪电、终端→终端窗口、Netdata→折线图、WireGuard→锁……），
  取不到的用通用盒子图标兜底，不会再出现方框占位。
- **桌面右键菜单扩充**：除了“个性化”，还有网络接口、防火墙、Docker、
  Netdata、终端，每项都有对应图标。Docker 和终端按实际加载到的菜单树
  判断——菜单里有对应节点才显示，没有就不显示，不会点进去 404；
  Netdata 没有 LuCI 页面，固定显示，新标签页打开
  `http://路由器地址:19999`。
- **修任务栏搜索框**：之前点一下只在按住鼠标时才显示，松开就消失。
  原因是点搜索框时 `focus` 事件打开开始菜单，随后冒泡到 document 的
  `click` 事件被当成“点外部关闭菜单”又立刻关掉。已修：外部点击关闭
  时排除任务栏搜索框；现在单击展开并保持、自动聚焦开始菜单搜索框，
  能打字过滤应用，点外面或按 Esc 才收起。
- **修安装脚本**：`uci set` 建不了全新的配置文件，没 `touch
  /etc/config/win11` 时四个设置加一次提交都会报 `uci: Entry not found`
  （共五条），壁纸配置建不起来。现在安装前先 `touch`（和
  luci-app-example / syncdial / syncthing 一个做法），装完还会打印
  当前主题和壁纸设置，方便确认；`uci-defaults` 脚本同样修了。

## v2.1 — 2026-11-28

- **锁屏背景改用 Bing 每日图片**：登录页锁屏自动拉取当日 Bing 首页图
  （右下角小字显示图片说明，像 Windows 聚焦那样）。实测：Bing 官方接口
  `HPImageArchive.aspx` 没有 CORS 头、也不理会 `callback` 参数，浏览器里
  直接用不了；改用 `bing.biturl.top` 镜像（返回同样的图片地址和 copyright，
  带 `Access-Control-Allow-Origin: *`，浏览器 fetch 可用）。拉到的图会缓存
  （localStorage，`win11-bing-daily`），下次先显示缓存图再刷新；没网或接口
  不通时回退 Bloom 渐变，登录页不受影响。
- **桌面壁纸个性化**：桌面点右键 → “个性化”，或开始菜单里的“个性化”，
  打开设置面板：预设壁纸（默认、Bloom、必应每日图片、深蓝、深紫、墨绿渐变）、
  自定义图片链接（填 URL，加载失败会提示并保持原壁纸）、上传本地图片
  （自动等比缩到最长边 1920、JPEG 0.8 后保存；太大存不下会提示改用链接），
  还有“恢复默认”。锁屏背景不受桌面设置影响，锁屏始终是 Bing 每日图
  （或回退的 Bloom）。这一版的设置只存在浏览器 localStorage 里
  （v2.2 已改成存在路由器上）。

## v2.0 — 2026-11-28

- **模板改基于 Argon**：`header.ut` / `footer.ut` / 登录页按 Argon 主题
  的骨架改写，菜单数据流和 Argon 一样（`ui.menu.load()` 取菜单树，
  `footer.ut` 里 `L.require('menu-win11')` 加载菜单模块）。
- **二级菜单**：点“服务”“状态”“系统”“网络”等有子项的栏目时，不再直接跳到
  第一个插件页，而是先弹出二级菜单小窗口，列出该栏目下的所有子项
  （如服务下的 OpenClash、DDNS、Docker……），点子项才打开对应页面。
  桌面图标、开始菜单、任务栏都一样。没有子项的栏目还是直接打开。
- **锁屏登录改纯 HTML**：登录页是 Windows 锁屏，全屏实时时钟和日期，
  点一下或按任意键锁屏向上滑走，露出头像 + 用户名 + 密码框，回车登录；
  登录失败显示错误提示。登录表单直接写在 `sysauth.ut` 里，不再依赖 JS
  渲染——修掉了 v1 登录页空白的问题。
- 另外修了一个小毛病：`.win-submenu` 的 `display:flex` 会覆盖浏览器内置的
  `[hidden]` 规则，导致二级菜单面板在页面加载时就可见；加了
  `[hidden]` 强制隐藏兜底。

## v1.0 — 2026-11-28

- 首版。基于 Bootstrap 主题模板（`feeds/luci/themes/luci-theme-bootstrap`
  的 ucode 模板），`cascade.css` 直接复用 Bootstrap 的，所有 LuCI 功能
  （菜单、表单、登录、翻译）保持原样，只是换了外壳。
- Windows 11 外观：Bloom 渐变壁纸、左侧桌面图标（单击选中、双击打开）、
  底部任务栏（开始按钮、搜索框、固定应用、托盘时钟）、居中开始菜单
  （应用搜索 + 用户 + 注销）、窗口标题栏（最小化 / 最大化 / 关闭，
  关闭即最小化，点任务栏图标恢复）、Windows 锁屏式登录页。
- 一键安装脚本 `install.sh`：把主题文件夹传到路由器 `/tmp`，跑脚本即
  复制文件、切换主题、重启 uhttpd；也可以放进源码编译。
- 已知问题（v2.0 已修）：登录页依赖 JS view（`resources/view/win11/sysauth.js`）
  渲染表单，脚本加载失败时 LuCI 会清空页面，登录页没有输入框和登录按钮；
  点“服务”“状态”等栏目会直接跳到第一个插件页，没有二级菜单。

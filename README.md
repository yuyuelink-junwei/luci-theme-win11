# luci-theme-win11 — Windows 11 桌面风 OpenWrt 主题

把 LuCI 管理界面变成 Windows 11 桌面：Bloom 壁纸、左侧桌面图标、底部任务栏
（开始按钮、搜索框、固定应用、托盘时钟）、居中开始菜单、窗口标题栏
（最小化 / 最大化 / 关闭）、锁屏式登录页。

v2 改基于 Argon 主题模板（Apache-2.0）制作，`cascade.css` 继续沿用 Bootstrap
的，所有 LuCI 功能（菜单、表单、登录、翻译）都保持原样，只是换了外壳。

> 适用：使用 ucode 模板的新版 LuCI（Lean's LEDE / OpenWrt 23.05+ 的 luci-master）。
> 旧版 LuCI（Lua `.htm` 模板，如 19.07/21.02）不能用这个主题。

## v2 改了什么

- **模板改基于 Argon**：`header.ut` / `footer.ut` / 登录页按 Argon 的骨架改写，
  菜单数据流和 Argon 一样（`ui.menu.load()` 取菜单树，`footer.ut` 里
  `L.require('menu-win11')` 加载菜单模块）。
- **二级菜单**：点“服务”“状态”“系统”“网络”等有子项的栏目时，不再直接跳到
  第一个插件页，而是先弹出二级菜单小窗口，列出该栏目下的所有子项
  （如服务下的 OpenClash、DDNS、Docker……），点子项才打开对应页面。
  桌面图标、开始菜单、任务栏都一样。没有子项的栏目还是直接打开。
- **锁屏登录**：登录页是 Windows 锁屏，全屏实时时钟和日期，点一下或按任意键
  锁屏向上滑走，露出头像 + 用户名 + 密码框，回车登录；登录失败显示错误提示。
  登录表单是纯 HTML（直接写在 `sysauth.ut` 里），不再依赖 JS 渲染——
  v1 的登录页因为 JS 加载失败会整个变空白，这个问题不会再出现。

## v2.1 新功能（2026-11-28）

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
  （或回退的 Bloom）。

## v2.3.3 更新（2026-11-29）

- **修本地上传壁纸失败，只报“路由器没有响应”**：旧版一次性发完整张图
  的 base64，超过 ubus 单条消息约 1MB 上限直接失败，前端又只剩一句统
  一的“没有响应”。现在改成分片上传：图片先压到最长边 1600px、JPEG
  0.75，再按 32KB 一片依次发给路由器（`set_wallpaper_chunk`），路由器
  用 sed 取分片追加到 `/tmp` 临时文件，最后一片才解码、校验 JPEG/PNG
  且解码后不超过 800KB，再落盘并写 uci；失败时显示路由器返回的具体
  原因，上传中显示第几片/共几片。旧的 700KB 客户端上限已取消。

- **修窗口里插件和设置的子菜单出不来**：窗口里打开防火墙这类带子页面的
  插件或设置，只显示默认子页面，切不到其他子页面。原因是内嵌模式下页面
  顶上的标签栏（`#tabmenu`）根本没画出来，菜单模块也没加载。现在内嵌模式
  也画标签栏并加载菜单模块（只画标签），标签链接带 `?embed=1`，窗口里其他
  跳转丢了 `?embed=1` 时窗口管理器会自动用内嵌地址重载一次，不会在窗口里
  再套一个完整桌面。

## v2.3 新功能（2026-11-29）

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
  **注意**：之前用旧版 `install.sh` 装过的路由器，要重新跑一次新版
  `install.sh`（或手动 `touch /etc/config/win11` 再重新设置一次壁纸），
  否则配置还是建不起来。
- **修本地上传壁纸失败**：除了上面 `ensure_section` 没 `touch` 的问题，
  还有一个原因：ubus 单条消息上限约 1MB（`UBUS_MAX_MSGLEN`，`libubus-io.c`
  里直接拒收超限消息），800KB 图片转 base64 后约 1.09MB，加上 JSON
  开销会超限导致调用直接失败。现在前端上传前把图片压得更小（最长边
  1600px、JPEG 0.75），再按 32KB 分片依次发送（`set_wallpaper_chunk`，
  参数 data/index/total），路由器用 sed 取分片追加到 `/tmp` 临时文件，
  最后一片才解码、校验并落盘；服务端保留解码后 ≤800KB 的上限，失败
  时返回明确的错误信息（“image too large (decoded size must
  be <= 800 KB)”等），前端把服务端返回的原因原样显示在面板里，
  不再静默失败。详见 v2.3.3。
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

## v2.2 新功能（2026-11-28）

- **壁纸设置服务端持久化**：不再只存在浏览器里。选择存在路由器
  `/etc/config/win11`（section `config win11 'global'`，选项
  `wallpaper` / `wallpaper_url` / `wallpaper_file`），读写走
  `luci.win11` rpcd 接口（`root/usr/libexec/rpcd/luci.win11`，
  照 `luci.51ddns` 的写法；权限在
  `root/usr/share/rpcd/acl.d/luci-theme-win11.json`，读
  `get_wallpaper`，写 `set_wallpaper` / `set_wallpaper_file`）。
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
  个性化面板里的“默认”预设指向的就是这个文件。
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
- **修任务栏搜索框**：之前点一下只在按住鼠标时长按才显示，松开就消失。
  原因是点搜索框时 `focus` 事件打开开始菜单，随后冒泡到 document 的
  `click` 事件被当成“点外部关闭菜单”又立刻关掉。已修：外部点击关闭
  时排除任务栏搜索框；现在单击展开并保持、自动聚焦开始菜单搜索框，
  能打字过滤应用，点外面或按 Esc 才收起。

## 预览

先看 `preview.html`（用浏览器直接打开），效果和装上后基本一致。
打开先是锁屏（Bing 每日图背景，点一下滑走看到登录框）；登录后点桌面上的
“服务”试试二级菜单；桌面点右键或开始菜单里的“个性化”试试换壁纸。
v2.3 的预览还能演示多窗口：从桌面图标、开始菜单、二级菜单点开页面会开
新窗口，可以拖一拖、拉一拉、最小化恢复；点 Netdata 会在窗口里内嵌打开
`http://192.168.1.1:19999`（占位地址，局域网里这个地址真有 Netdata 时
能直接看到，否到会显示加载失败提示）。
改了主题文件后，用 `python3 make-preview.py` 重新生成 `preview.html`
（它会把 `win11.css` 内联进去，并把默认壁纸嵌成 data URI；这个脚本不
进发布的 zip 包）。

## 安装方法

### 方法 A：放进源码编译（推荐）

```sh
cp -r luci-theme-win11 feeds/luci/themes/
./scripts/feeds install luci-theme-win11
make menuconfig   # LuCI -> Themes -> 选中 luci-theme-win11
make package/feeds/luci/luci-theme-win11/compile
# 生成的 ipk 在 bin/packages/*/luci/luci-theme-win11_*.ipk，拷到路由器上 opkg install
```

### 方法 B：直接拷到已运行的路由器

先把 `luci-theme-win11` 文件夹传到路由器的 `/tmp` 目录
（WinSCP，或 Windows PowerShell 里执行
`scp -r luci-theme-win11 root@192.168.1.1:/tmp/`），
然后 SSH 登录路由器，执行一键安装脚本：

```sh
sh /tmp/luci-theme-win11/install.sh
```

脚本会自己复制文件、切换主题并重启 uhttpd，刷新 LuCI 页面就是
Win11 主题了。想换回来：**系统 → 语言与界面 → 主题**选回 Bootstrap。

手动安装（不用脚本）的话：

```sh
mkdir -p /usr/share/ucode/luci/template/themes/win11
cp -r /tmp/luci-theme-win11/ucode/template/themes/win11/* \
    /usr/share/ucode/luci/template/themes/win11/
mkdir -p /www/luci-static/win11
cp /tmp/luci-theme-win11/htdocs/luci-static/win11/* /www/luci-static/win11/
cp /tmp/luci-theme-win11/htdocs/luci-static/resources/menu-win11.js \
    /www/luci-static/resources/
# 壁纸持久化：rpcd 接口 + 权限（没有这两样，壁纸设置只存浏览器）
mkdir -p /usr/libexec/rpcd /usr/share/rpcd/acl.d
cp /tmp/luci-theme-win11/root/usr/libexec/rpcd/luci.win11 /usr/libexec/rpcd/
chmod +x /usr/libexec/rpcd/luci.win11
cp /tmp/luci-theme-win11/root/usr/share/rpcd/acl.d/luci-theme-win11.json \
    /usr/share/rpcd/acl.d/
# v1 的登录 view 已废弃，删掉残留文件
rm -f /www/luci-static/resources/view/win11/sysauth.js
sh /tmp/luci-theme-win11/root/etc/uci-defaults/30_luci-theme-win11
/etc/init.d/rpcd restart
/etc/init.d/uhttpd restart
```

然后在 LuCI 里切换：**系统 → 语言与界面 → 主题 → Win11**，
或直接命令行：

```sh
uci set luci.main.mediaurlbase=/luci-static/win11
uci commit luci
/etc/init.d/uhttpd restart
```

## 玩法

- 桌面图标：单击选中，双击打开；有子项的栏目单击先弹二级菜单。
  点开页面会开一个新窗口（主窗口还在），窗口可以拖、可以拉大拉小、
  最小化到任务栏、最大化、关闭；最多同时开 6 个。
- 开始按钮：打开开始菜单，里面可以搜应用；点有子项的应用先弹二级菜单。
- 任务栏图标：点有子项的栏目弹二级菜单，没子项的直接开新窗口；
  每个打开的窗口在任务栏都有一个按钮，点它聚焦 / 恢复，当前活动
  窗口高亮；任务栏最右边还有“显示桌面”（全部最小化）。
- 窗口右上角：最小化会把窗口收到任务栏（点任务栏图标恢复），
  最大化铺满屏幕，关闭只关这个窗口（主窗口的关闭还是最小化，
  不会登出）。
- 开始菜单右下角电源按钮：注销登录。
- 登录页是 Windows 锁屏：Bing 每日图片背景，点一下或按任意键滑走，头像 + 密码框，回车登录。
- 换壁纸：桌面空白处点右键 → “个性化”，或开始菜单里的“个性化”；预设、必应每日图、图片链接、上传本地图片都行，恢复默认一键还原。设置保存在路由器上，换浏览器、换设备也一样；上传的图片先压到最长边 1600px、JPEG 0.75，再按 32KB 分片传到路由器，解码后超过 800KB 会提示原因。
- 桌面右键菜单：个性化、网络接口、防火墙、Docker、Netdata（在桌面窗口里内嵌打开 :19999，不新开标签页）、终端；Docker 和终端只在路由器装了对应插件时才出现。“状态”二级菜单里也有 Netdata。
- 任务栏搜索框：点一下展开开始菜单，直接打字就能过滤应用；点外面或按 Esc 收起。

## 文件结构

```
Makefile                              OpenWrt 编译打包
root/etc/uci-defaults/30_luci-theme-win11   安装时注册主题 + 建 /etc/config/win11
root/usr/libexec/rpcd/luci.win11      壁纸读写 rpcd 接口（get/set/set_file）
root/usr/share/rpcd/acl.d/luci-theme-win11.json   rpcd 接口权限
ucode/template/themes/win11/
  header.ut                           桌面 + 窗口 + 任务栏结构（Argon 骨架），
                                  URL 带 ?embed=1 时只渲染页面内容（多窗口内嵌）
  footer.ut                           开始菜单 + 任务栏 + 二级菜单面板 + 脚本，
                                  ?embed=1 时跳过整个桌面壳
  header_login.ut                     登录页 head（Argon 骨架）
  out_header_login.ut                 登录页 head 只发一次（Argon 机制）
  footer_login.ut                     登录页 footer
  sysauth.ut                          锁屏登录页（纯 HTML 表单）
htdocs/luci-static/win11/
  cascade.css                         Bootstrap 原版样式（功能样式底子）
  win11.css                           Windows 11 外观（桌面/锁屏/二级菜单）
  win11.js                            时钟、窗口按钮、开始菜单、搜索、壁纸、图标、右键菜单、
                                  多窗口管理（拖动 / 缩放 / 最小化 / 最大化 / 关闭 / 任务栏按钮）
  wallpaper-default.jpg               默认壁纸（可替换，见上；仓库里不含这个
                                  二进制文件，它在 Release 的 zip 包里，
                                  没有它时默认显示 Bloom 渐变）
  mobile.css                          小屏适配
  logo.svg                            开始按钮图标
htdocs/luci-static/resources/
  menu-win11.js                       桌面图标 / 开始菜单 / 任务栏 / 二级菜单 / 页内标签
```

## License

Apache License 2.0（与上游 LuCI 一致）。

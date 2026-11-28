# luci-theme-win11 更新日志

> 说明：v1.0–v2.1 的源码在重做过程中被原地覆盖，没有保留快照，无法原样恢复，
> 因此本仓库从 v2.2 起完整记录代码；下面是每一版实际的更新与修复内容。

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

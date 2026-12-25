#!/bin/sh
# luci-theme-win11 一键安装脚本
# 用法：
#   1. 把整个 luci-theme-win11 文件夹传到路由器的 /tmp 目录
#   2. SSH 登录路由器，执行：sh /tmp/luci-theme-win11/install.sh
#   3. 刷新 LuCI 页面就是 Win11 主题了
#
# 要求：新版 LuCI（ucode 模板，OpenWrt 23.05+ / Lean's LEDE 新版）

SRC=/tmp/luci-theme-win11

[ -d "$SRC/ucode" ] || {
	echo "找不到 $SRC，请先把 luci-theme-win11 文件夹传到路由器的 /tmp 目录"
	exit 1
}

echo "正在安装 Win11 主题..."

mkdir -p /usr/share/ucode/luci/template/themes/win11
cp -r "$SRC"/ucode/template/themes/win11/* \
	/usr/share/ucode/luci/template/themes/win11/

mkdir -p /www/luci-static/win11
cp "$SRC"/htdocs/luci-static/win11/* /www/luci-static/win11/
cp "$SRC"/htdocs/luci-static/resources/menu-win11.js \
	/www/luci-static/resources/

# uhttpd 只提供 other 可读的文件，这里统一修正权限
chmod 755 /www/luci-static/win11 /usr/share/ucode/luci/template/themes/win11
chmod 644 /www/luci-static/win11/* /www/luci-static/resources/menu-win11.js \
	/usr/share/ucode/luci/template/themes/win11/*

# router-side wallpaper storage: rpcd object + ACL (same pattern
# as luci.51ddns / Argon). The uploaded wallpaper file, if any,
# lives outside the package and is never touched here.
mkdir -p /usr/libexec/rpcd /usr/share/rpcd/acl.d
cp "$SRC"/root/usr/libexec/rpcd/luci.win11 /usr/libexec/rpcd/
chmod +x /usr/libexec/rpcd/luci.win11
cp "$SRC"/root/usr/share/rpcd/acl.d/luci-theme-win11.json \
	/usr/share/rpcd/acl.d/

# create /etc/config/win11 only when missing - never overwrite an
# existing wallpaper choice (same rule as the uci-defaults script).
# NOTE: uci set cannot create a brand-new config file - without the
# touch below every set fails with "uci: Entry not found" (that is
# why a first install printed the error five times: four sets plus
# the commit). This is the same idiom luci-app-example/syncdial/
# syncthing use in their uci-defaults scripts.
touch /etc/config/win11
if ! uci -q get win11.global >/dev/null 2>&1; then
	uci set win11.global=win11
	uci set win11.global.wallpaper='default'
	uci set win11.global.wallpaper_url=''
	uci set win11.global.wallpaper_file='/www/luci-static/win11/custom-wallpaper.jpg'
	uci commit win11
fi

# v1 的登录 view 已废弃（登录页改成纯 HTML 表单），删掉残留文件，
# 否则旧的 sysauth.js 还留在路由器上
rm -f /www/luci-static/resources/view/win11/sysauth.js
rmdir /www/luci-static/resources/view/win11 2>/dev/null
rmdir /www/luci-static/resources/view 2>/dev/null

uci set luci.themes.Win11=/luci-static/win11
uci set luci.main.mediaurlbase=/luci-static/win11
uci commit luci

rm -rf /tmp/luci-indexcache* /tmp/luci-modulecache
/etc/init.d/rpcd restart
/etc/init.d/uhttpd restart

# self-check: the wallpaper interface must answer, otherwise the
# setting silently falls back to per-browser storage (v2.2 bug:
# /etc/config/win11 was never created on a first install, so every
# save pretended to succeed and a new browser read back 'default')
echo "自检壁纸接口："
if ubus call luci.win11 get_wallpaper 2>/dev/null; then
	echo "壁纸接口正常"
else
	echo "警告：壁纸接口调不通，壁纸设置将只保存在当前浏览器。"
	echo "诊断：ls -l /usr/libexec/rpcd/luci.win11；ubus call luci.win11 get_wallpaper；cat /etc/config/win11"
fi

echo "安装完成！当前主题：$(uci -q get luci.main.mediaurlbase)，壁纸设置：$(uci -q get win11.global.wallpaper)"
echo "刷新浏览器里的 LuCI 页面就是 Win11 主题了。"
echo "想换回原来的主题：系统 -> 语言与界面 -> 主题，选回 Bootstrap；"
echo "或执行：uci set luci.main.mediaurlbase=/luci-static/bootstrap; uci commit luci; /etc/init.d/uhttpd restart"

#
# Copyright (C) 2026 luci-theme-win11
#
# This is free software, licensed under the Apache License, Version 2.0.
#
# Windows 11 desktop style theme for LuCI (ucode templates).
# Template skeleton based on luci-theme-argon (Apache-2.0);
# cascade.css is copied from luci-theme-bootstrap and kept
# under the same license.
#

include $(TOPDIR)/rules.mk

LUCI_TITLE:=Windows 11 Theme (Win11 desktop style)
LUCI_DEPENDS:=+luci-base

PKG_VERSION:=2.3.4
PKG_LICENSE:=Apache-2.0

define Package/luci-theme-win11/postrm
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] || {
	uci -q delete luci.themes.Win11
	uci commit luci
}
endef

include ../../luci.mk

# call BuildPackage - OpenWrt buildroot signature

/* luci-theme-win11 - desktop chrome behaviour (plain script, no LuCI deps)
 *
 * Wallpaper: the choice is stored on the ROUTER (/etc/config/win11,
 * via the luci.win11 rpcd object) so every browser and device sees
 * the same wallpaper; localStorage only caches the last choice and
 * is the fallback when rpcd is unavailable (preview / old install).
 * The lock screen is NOT affected by this - it always shows the
 * Bing daily photo (sysauth.ut) or the Bloom gradient as fallback.
 *
 * Icons: one shared hand-drawn stroke-icon set (WIN11_ICONS, 24x24,
 * 2px stroke, round caps - Lucide/Feather style), exposed as
 * window.__win11Icon for the menu module (menu-win11.js), so the
 * desktop icons, Start menu, submenu, taskbar and context menu all
 * use the same icons. */
(function () {
	'use strict';

	function $(s) { return document.querySelector(s); }

	var win = $('#win-window');
	var startBtn = $('#start-btn');
	var startMenu = $('#startmenu');
	var ts = $('#taskbar-search');

	/* ---- tray clock ---- */
	function tick() {
		var now = new Date();
		var t = $('#clock-time'), d = $('#clock-date');
		if (t)
			t.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
		if (d)
			d.textContent = now.toLocaleDateString([], { month: 'numeric', day: 'numeric', weekday: 'short' });
	}
	tick();
	setInterval(tick, 10000);

	/* ---- shared stroke icons ----
	 * Hand-drawn 24x24 outline icons (2px stroke, round caps/joins),
	 * in the style of the MIT/ISC Lucide and Feather icon sets.
	 * Shipped with the theme, never loaded from a CDN, so they work
	 * on a router without internet. Each icon has its own colour;
	 * ICON_BY_NODE maps LuCI menu node names to icons, and any
	 * unmapped node falls back to the generic 'package' box - never
	 * a blank square. */
	var WIN11_ICONS = {
		'activity': { c: '#0078d4', s: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>' },
		'gauge': { c: '#0078d4', s: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>' },
		'settings': { c: '#5b5fc7', s: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M20 12h2.5M17.7 17.7l1.8 1.8M12 20v2.5M6.3 17.7l-1.8 1.8M4 12H1.5M6.3 6.3L4.5 4.5M12 4V1.5M17.7 6.3l1.8-1.8"/>' },
		'globe': { c: '#0a7cff', s: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>' },
		'layout-grid': { c: '#7b61ff', s: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>' },
		'lock': { c: '#107c10', s: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>' },
		'shield': { c: '#d83b01', s: '<path d="M12 2 4 5v6c0 5.2 3.4 9.8 8 11 4.6-1.2 8-5.8 8-11V5l-8-3z"/>' },
		'shield-check': { c: '#107c10', s: '<path d="M12 2 4 5v6c0 5.2 3.4 9.8 8 11 4.6-1.2 8-5.8 8-11V5l-8-3z"/><path d="m9 12 2 2 4-4"/>' },
		'server': { c: '#0a7cff', s: '<rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><path d="M6 6h.01"/><path d="M6 18h.01"/>' },
		'container': { c: '#0a7cff', s: '<rect x="2" y="6" width="20" height="12" rx="1"/><path d="M7 6v12"/><path d="M12 6v12"/><path d="M17 6v12"/>' },
		'terminal': { c: '#107c10', s: '<polyline points="4 17 10 11 4 5"/><path d="M12 19h8"/>' },
		'zap': { c: '#d83b01', s: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>' },
		'chart-line': { c: '#0078d4', s: '<path d="M3 3v18h18"/><polyline points="7 15 11 10 14 13 20 6"/>' },
		'refresh-cw': { c: '#0078d4', s: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>' },
		'wifi': { c: '#0a7cff', s: '<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1" fill="currentColor" stroke="none"/>' },
		'folder': { c: '#c08a2d', s: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>' },
		'download': { c: '#0078d4', s: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><path d="M12 15V3"/>' },
		'package': { c: '#0078d4', s: '<path d="M21 8 12 3 3 8v8l9 5 9-5Z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/>' },
		'users': { c: '#5b5fc7', s: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>' },
		'power': { c: '#c42b1c', s: '<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.8 0"/>' },
		'save': { c: '#0078d4', s: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>' },
		'log-out': { c: '#c42b1c', s: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><path d="M21 12H9"/>' },
		'network': { c: '#0a7cff', s: '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/>' },
		'palette': { c: '#0078d4', s: '<path d="M12 3a9 9 0 1 0 0 18c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16a5 5 0 0 0 5-5c0-4.42-4.03-8-9-8z"/><circle cx="6.5" cy="11.5" r="1" fill="currentColor" stroke="none"/><circle cx="9.5" cy="7.5" r="1" fill="currentColor" stroke="none"/><circle cx="14.5" cy="7.5" r="1" fill="currentColor" stroke="none"/>' }
	};

	/* LuCI menu node name -> icon key. Unknown nodes fall back to
	 * the generic 'package' box, never a blank square. */
	var ICON_BY_NODE = {
		'status': 'activity', 'overview': 'gauge',
		'system': 'settings', 'admin': 'settings',
		'network': 'globe', 'interfaces': 'network',
		'wireless': 'wifi', 'firewall': 'shield',
		'dhcp': 'network', 'routes': 'network',
		'switch': 'network', 'diagnostics': 'activity',
		'services': 'layout-grid', 'vpn': 'lock',
		'wireguard': 'lock', 'openvpn': 'lock',
		'docker': 'container', 'openclash': 'zap',
		'ttyd': 'terminal', 'netdata': 'chart-line',
		'ddns': 'refresh-cw', 'samba': 'folder',
		'transmission': 'download', 'adguardhome': 'shield-check',
		'upnp': 'network', 'packages': 'package',
		'users': 'users', 'reboot': 'power',
		'backup': 'save', 'flash': 'save',
		'logout': 'log-out', 'processes': 'gauge',
		'startup': 'power', 'crontab': 'refresh-cw',
		'zerotier': 'globe', 'sqm': 'gauge',
		'statistics': 'chart-line', 'realtime': 'activity',
		'filebrowser': 'folder'
	};

	function iconForKey(key) {
		var def = WIN11_ICONS[key] || WIN11_ICONS.package;
		return '<svg viewBox="0 0 24 24" fill="none" stroke="' + def.c + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + def.s + '</svg>';
	}

	function iconFor(name) {
		var key = ICON_BY_NODE[name] || (WIN11_ICONS[name] ? name : 'package');
		return iconForKey(key);
	}

	/* shared by menu-win11.js (desktop / Start / submenu / taskbar)
	 * and by the context menu below */
	window.__win11Icon = iconFor;
	window.__win11IconKey = iconForKey;

	/* ---- wallpaper / personalization ----
	 * Types match the uci whitelist in /etc/config/win11
	 * (wallpaper: default | bloom | bing | gradient-blue |
	 * gradient-purple | gradient-green | url | upload).
	 * 'default' is the user-supplied photo
	 * (/luci-static/win11/wallpaper-default.jpg) layered over the
	 * Bloom gradient in CSS; 'bloom' is the pure Bloom gradient. */
	var WALL_KEY = 'win11-wallpaper';
	var WALL_CUSTOM_KEY = 'win11-wallpaper-custom';
	var BING_KEY = 'win11-bing-daily';
	var BING_API = 'https://bing.biturl.top/?resolution=1920&format=json&index=0&mkt=zh-CN';
	var WALL_DEFAULT_URL = '/luci-static/win11/wallpaper-default.jpg';
	var WALL_FILE_URL = '/luci-static/win11/custom-wallpaper.jpg';
	var WALL_TYPES = ['default', 'bloom', 'bing', 'gradient-blue', 'gradient-purple', 'gradient-green', 'url', 'upload'];
	/* v2.1 stored preset-bloom / preset-blue / ... - map them over */
	var WALL_LEGACY = {
		'preset-bloom': 'bloom', 'preset-blue': 'gradient-blue',
		'preset-purple': 'gradient-purple', 'preset-green': 'gradient-green'
	};

	/* same Bloom gradient as the --win-wallpaper fallback in win11.css */
	var BLOOM_CSS =
		'radial-gradient(1100px 620px at 72% 18%, rgba(76, 194, 255, .75), rgba(76, 194, 255, 0) 62%), ' +
		'radial-gradient(900px 600px at 18% 82%, rgba(123, 97, 255, .65), rgba(123, 97, 255, 0) 62%), ' +
		'radial-gradient(720px 520px at 88% 86%, rgba(255, 122, 217, .45), rgba(255, 122, 217, 0) 60%), ' +
		'radial-gradient(600px 420px at 30% 12%, rgba(0, 173, 239, .55), rgba(0, 173, 239, 0) 65%), ' +
		'linear-gradient(135deg, #0a4fd6 0%, #0a6cff 46%, #2f7bff 100%)';

	var WALL_PRESETS = {
		'default': { label: '默认', css: null, thumb: WALL_DEFAULT_URL },
		'bloom': { label: 'Bloom', css: BLOOM_CSS },
		'bing': { label: '必应每日图片', css: null },
		'gradient-blue': {
			label: '深蓝',
			css: 'radial-gradient(900px 500px at 80% 10%, rgba(56, 189, 248, .55), rgba(56, 189, 248, 0) 60%), ' +
				'radial-gradient(700px 500px at 10% 90%, rgba(29, 78, 216, .6), rgba(29, 78, 216, 0) 62%), ' +
				'linear-gradient(135deg, #082a5e 0%, #0b3d91 55%, #0e4fd8 100%)'
		},
		'gradient-purple': {
			label: '深紫',
			css: 'radial-gradient(900px 500px at 78% 12%, rgba(192, 132, 252, .55), rgba(192, 132, 252, 0) 60%), ' +
				'radial-gradient(700px 500px at 12% 88%, rgba(126, 34, 206, .6), rgba(126, 34, 206, 0) 62%), ' +
				'linear-gradient(135deg, #2b0a4d 0%, #5b21b6 55%, #7c3aed 100%)'
		},
		'gradient-green': {
			label: '墨绿',
			css: 'radial-gradient(900px 500px at 80% 10%, rgba(52, 211, 153, .5), rgba(52, 211, 153, 0) 60%), ' +
				'radial-gradient(700px 500px at 10% 90%, rgba(4, 120, 87, .6), rgba(4, 120, 87, 0) 62%), ' +
				'linear-gradient(135deg, #052e22 0%, #065f46 55%, #047857 100%)'
		}
	};

	var bingInflight = null;
	function getBingCached() {
		try {
			var c = JSON.parse(localStorage.getItem(BING_KEY) || 'null');
			return (c && c.url) ? c : null;
		} catch (e) { return null; }
	}

	function fetchBingDaily() {
		if (bingInflight)
			return bingInflight;
		bingInflight = new Promise(function (resolve, reject) {
			if (typeof fetch !== 'function') {
				reject(new Error('no fetch'));
				return;
			}
			var ctrl = null;
			try { ctrl = new AbortController(); } catch (e) { /* old browser */ }
			var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 8000);
			fetch(BING_API, ctrl ? { signal: ctrl.signal } : undefined).then(function (r) {
				if (!r.ok)
					throw new Error('bing http ' + r.status);
				return r.json();
			}).then(function (d) {
				clearTimeout(timer);
				if (!d || !d.url)
					throw new Error('bing no url');
				var info = { url: d.url, copyright: d.copyright || '' };
				try { localStorage.setItem(BING_KEY, JSON.stringify(info)); } catch (e) {}
				resolve(info);
			}).catch(function (err) {
				clearTimeout(timer);
				reject(err);
			});
		});
		bingInflight.then(function () { bingInflight = null; }, function () { bingInflight = null; });
		return bingInflight;
	}

	/* ---- router-side storage (luci.win11 rpcd object) ----
	 * Server is the source of truth: once get_wallpaper answers,
	 * serverMode is on and every change goes to the router first.
	 * If rpcd is missing (preview / old install) or the call fails,
	 * everything keeps working on localStorage exactly like v2.1. */
	var serverMode = false;
	var serverFileMtime = 0;
	var wallpaperDirty = false;
	var rpcApi = null;
	var rpcLoading = null;

	function loadRpc() {
		if (rpcLoading)
			return rpcLoading;
		rpcLoading = new Promise(function (resolve) {
			if (typeof L === 'undefined' || !L.require) {
				resolve(null);
				return;
			}
			try {
				L.require('rpc').then(function (rpc) {
					rpcApi = {
						get: rpc.declare({ object: 'luci.win11', method: 'get_wallpaper' }),
						set: rpc.declare({ object: 'luci.win11', method: 'set_wallpaper', params: ['wallpaper', 'wallpaper_url'] }),
						setFile: rpc.declare({ object: 'luci.win11', method: 'set_wallpaper_file', params: ['data', 'index', 'total'] })
					};
					resolve(rpcApi);
				}).catch(function () { resolve(null); });
			} catch (e) { resolve(null); }
		});
		return rpcLoading;
	}

	function serverToLocalSetting(d) {
		var t = (d.wallpaper && WALL_TYPES.indexOf(d.wallpaper) !== -1) ? d.wallpaper : 'default';
		var s = { type: t };
		if (t === 'url' && d.wallpaper_url)
			s.value = d.wallpaper_url;
		return s;
	}

	function setWallpaperVar(value) {
		if (value)
			document.documentElement.style.setProperty('--win-wallpaper', value);
		else
			document.documentElement.style.removeProperty('--win-wallpaper');
	}

	function applyWallpaper(setting) {
		if (!setting)
			setting = { type: 'default' };
		if (setting.type === 'default') {
			/* CSS default: wallpaper-default.jpg over Bloom */
			setWallpaperVar(null);
		} else if (WALL_PRESETS[setting.type] && WALL_PRESETS[setting.type].css) {
			setWallpaperVar(WALL_PRESETS[setting.type].css);
		} else if (setting.type === 'bing') {
			var cached = getBingCached();
			if (cached) {
				setWallpaperVar('url("' + cached.url.replace(/"/g, '%22') + '")');
			} else {
				fetchBingDaily().then(function (info) {
					setWallpaperVar('url("' + info.url.replace(/"/g, '%22') + '")');
				}).catch(function () {
					/* offline / API down: fall back to default */
					setWallpaperVar(null);
				});
			}
		} else if (setting.type === 'url' && setting.value) {
			setWallpaperVar('url("' + String(setting.value).replace(/"/g, '%22') + '")');
		} else if (setting.type === 'upload') {
			if (serverMode) {
				var u = WALL_FILE_URL + (serverFileMtime ? '?v=' + serverFileMtime : '');
				setWallpaperVar('url("' + u + '")');
			} else {
				var data = null;
				try { data = localStorage.getItem(WALL_CUSTOM_KEY); } catch (e) {}
				if (data)
					setWallpaperVar('url("' + data + '")');
				else
					setWallpaperVar(null);
			}
		} else {
			setWallpaperVar(null);
		}
		markActivePreset(setting);
	}

	function loadWallpaperSetting() {
		try {
			var s = JSON.parse(localStorage.getItem(WALL_KEY) || 'null');
			if (s && s.type) {
				if (WALL_LEGACY[s.type])
					s.type = WALL_LEGACY[s.type];
				if (WALL_TYPES.indexOf(s.type) !== -1)
					return s;
			}
		} catch (e) {}
		return { type: 'default' };
	}

	function saveWallpaperSettingLocal(s) {
		try { localStorage.setItem(WALL_KEY, JSON.stringify(s)); } catch (e) {}
	}

	/* save a choice: router first when serverMode is on (only
	 * apply locally once the router stored it), otherwise local.
	 * NOTE: LuCI's rpc only rejects when the reply's error is an
	 * object with code+message (rpc.js); our rpcd script returns
	 * a plain string error, so the promise RESOLVES with
	 * {error: "..."} - check res.error here, or a failed save
	 * would silently look successful. */
	function saveWallpaperSetting(s) {
		wallpaperDirty = true;
		if (serverMode && rpcApi) {
			rpcApi.set(s.type, s.type === 'url' ? (s.value || '') : '').then(function (res) {
				if (res && res.error) {
					showWpError('保存失败：' + res.error + '，已保持原壁纸');
					markActivePreset(loadWallpaperSetting());
					return;
				}
				saveWallpaperSettingLocal(s);
				applyWallpaper(s);
			}).catch(function () {
				showWpError('保存失败：路由器没有响应，已保持原壁纸');
				markActivePreset(loadWallpaperSetting());
			});
		} else {
			saveWallpaperSettingLocal(s);
			applyWallpaper(s);
		}
	}

	function markActivePreset(setting) {
		document.querySelectorAll('#wp-presets .wp-preset').forEach(function (el) {
			el.classList.toggle('active', el.getAttribute('data-type') === (setting && setting.type));
		});
	}

	function showWpError(msg) {
		var el = $('#wp-error');
		if (el) {
			el.textContent = msg;
			el.hidden = false;
		}
	}

	function hideWpError() {
		var el = $('#wp-error');
		if (el)
			el.hidden = true;
	}

	function buildPresets() {
		var box = $('#wp-presets');
		if (!box || box.children.length)
			return;
		Object.keys(WALL_PRESETS).forEach(function (key) {
			var p = WALL_PRESETS[key];
			var b = document.createElement('button');
			b.type = 'button';
			b.className = 'wp-preset';
			b.setAttribute('data-type', key);
			if (key === 'default' && p.thumb) {
				b.style.backgroundImage = 'url("' + p.thumb + '")';
			} else if (p.css) {
				b.style.backgroundImage = p.css;
			} else {
				/* Bing: show the cached daily photo if we have it,
				 * otherwise a photo-ish blue placeholder */
				var cached = getBingCached();
				if (cached)
					b.style.backgroundImage = 'url("' + cached.url.replace(/"/g, '%22') + '")';
				else
					b.style.backgroundImage = 'linear-gradient(135deg, #0a5cff 0%, #00adef 60%, #7b61ff 100%)';
			}
			var label = document.createElement('span');
			label.textContent = p.label;
			b.appendChild(label);
			b.addEventListener('click', function () {
				hideWpError();
				saveWallpaperSetting({ type: key });
				if (key === 'bing' && !getBingCached()) {
					fetchBingDaily().then(function () {
						applyWallpaper({ type: 'bing' });
						b.style.backgroundImage = 'url("' + getBingCached().url.replace(/"/g, '%22') + '")';
					}).catch(function () {
						showWpError('必应每日图片暂时无法加载（网络或接口问题），已恢复默认壁纸');
					});
				}
			});
			box.appendChild(b);
		});
		markActivePreset(loadWallpaperSetting());
	}

	function openPersonalize() {
		var panel = $('#win-personalize');
		if (!panel)
			return;
		buildPresets();
		var input = $('#wp-url');
		if (input) {
			var s = loadWallpaperSetting();
			input.value = (s.type === 'url' && s.value) ? s.value : '';
		}
		hideWpError();
		panel.hidden = false;
		closeCtxMenu();
		if (window.__win11CloseStart)
			window.__win11CloseStart();
	}

	function closePersonalize() {
		var panel = $('#win-personalize');
		if (panel)
			panel.hidden = true;
	}

	function applyCustomUrl() {
		var input = $('#wp-url');
		if (!input)
			return;
		var url = input.value.trim();
		if (!url) {
			showWpError('请先输入图片链接');
			return;
		}
		if (!/^https?:\/\//i.test(url)) {
			showWpError('链接要以 http:// 或 https:// 开头');
			return;
		}
		var done = false;
		var img = new Image();
		var timer = setTimeout(function () {
			if (!done) {
				done = true;
				showWpError('图片加载超时，请检查链接是否正确');
			}
		}, 10000);
		img.onload = function () {
			if (done)
				return;
			done = true;
			clearTimeout(timer);
			hideWpError();
			saveWallpaperSetting({ type: 'url', value: url });
		};
		img.onerror = function () {
			if (done)
				return;
			done = true;
			clearTimeout(timer);
			showWpError('图片加载失败，请检查链接是否正确、网站是否允许引用');
		};
		img.src = url;
	}

	function handleUpload(file) {
		if (!file)
			return;
		if (file.type.indexOf('image/') !== 0) {
			showWpError('请选择图片文件');
			return;
		}
		var nameEl = $('#wp-file-name');
		if (nameEl)
			nameEl.textContent = file.name;
		var reader = new FileReader();
		reader.onload = function () {
			var img = new Image();
			img.onload = function () {
				var max = 1600, w = img.naturalWidth, h = img.naturalHeight;
				var scale = Math.min(1, max / Math.max(w, h));
				var cv = document.createElement('canvas');
				cv.width = Math.max(1, Math.round(w * scale));
				cv.height = Math.max(1, Math.round(h * scale));
				cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
				var dataUrl;
				try {
					dataUrl = cv.toDataURL('image/jpeg', 0.75);
				} catch (e) {
					showWpError('图片处理失败，请换一张图片');
					return;
				}
				/* ubus caps a single message at ~1 MiB
				 * (UBUS_MAX_MSGLEN, checked in libubus-io.c):
				 * an 800 KB image is ~1.09 MB as base64 and the
				 * call fails outright, so compress harder and
				 * cap the payload well below the limit here
				 * (700 KB base64 is about 525 KB decoded); the
				 * router still enforces its own <= 800 KB
				 * decoded limit as a backstop */
				var b64 = (dataUrl.split(',')[1] || '');
				if (b64.length > 700 * 1024) {
					showWpError('图片太大，请换张小一点的（上传到路由器只支持约 500KB 以内）');
					return;
				}
				if (serverMode && rpcApi) {
					/* send in small chunks, one after another: a
					 * single big call hits the 128 KiB argv limit
					 * of jshn on the router, and big request bodies
					 * can be cut off by the web server in front of
					 * ubus. Each chunk is stored separately on the
					 * router, so retrying a chunk is safe. */
					var CHUNK = 8 * 1024;
					var total = Math.ceil(b64.length / CHUNK);
					var sendChunk = function (i, attempt) {
						return rpcApi.setFile(b64.substr(i * CHUNK, CHUNK), i, total).then(function (res) {
							if (res && res.error)
								throw new Error(res.error);
							if (i + 1 < total)
								return sendChunk(i + 1, 0);
							return res;
						}, function (err) {
							/* transport hiccup (aborted/failed XHR): retry */
							if (attempt < 3)
								return new Promise(function (r) { setTimeout(r, 400 * (attempt + 1)); })
									.then(function () { return sendChunk(i, attempt + 1); });
							throw new Error((err && err.message ? err.message : 'request failed') + '（第 ' + (i + 1) + '/' + total + ' 片）');
						});
					};
					sendChunk(0, 0).then(function (res) {
						if (res && res.file_mtime)
							serverFileMtime = res.file_mtime;
						else
							serverFileMtime = Math.floor(Date.now() / 1000);
						try { localStorage.setItem(WALL_CUSTOM_KEY, dataUrl); } catch (e) {}
						hideWpError();
						saveWallpaperSettingLocal({ type: 'upload' });
						applyWallpaper({ type: 'upload' });
					}).catch(function (err) {
						var m = err && err.message;
						showWpError(m ? '上传失败：' + m + '，已保持原壁纸' : '上传失败：路由器没有响应，已保持原壁纸');
					});
					return;
				}
				try {
					localStorage.setItem(WALL_CUSTOM_KEY, dataUrl);
				} catch (e) {
					showWpError('图片太大，浏览器存不下，请改用图片链接方式');
					return;
				}
				hideWpError();
				saveWallpaperSetting({ type: 'upload' });
			};
			img.onerror = function () { showWpError('图片读取失败，请换一张图片'); };
			img.src = reader.result;
		};
		reader.onerror = function () { showWpError('文件读取失败'); };
		reader.readAsDataURL(file);
	}

	function restoreDefault() {
		/* NOTE: do NOT remove WALL_KEY here - saveWallpaperSetting
		 * needs the old value to restore the highlight if the
		 * router save fails; on success it overwrites the key. */
		try { localStorage.removeItem(WALL_CUSTOM_KEY); } catch (e) {}
		var input = $('#wp-url');
		if (input)
			input.value = '';
		var nameEl = $('#wp-file-name');
		if (nameEl)
			nameEl.textContent = '';
		hideWpError();
		saveWallpaperSetting({ type: 'default' });
	}

	/* apply this browser's cached choice immediately, then ask
	 * the router - the router's setting wins on every
	 * browser/device (unless the user already changed it here) */
	applyWallpaper(loadWallpaperSetting());
	loadRpc().then(function (api) {
		if (!api)
			return;   /* preview / old install: localStorage only */
		api.get().then(function (d) {
			if (!d || typeof d !== 'object' || d.error || wallpaperDirty)
				return;
			serverMode = true;
			if (d.file_mtime)
				serverFileMtime = d.file_mtime;
			var s = serverToLocalSetting(d);
			saveWallpaperSettingLocal(s);
			applyWallpaper(s);
		}).catch(function () { /* keep the local choice */ });
	});

	/* ---- personalization panel wiring ---- */
	var startPers = $('#start-personalize');
	if (startPers)
		startPers.addEventListener('click', openPersonalize);

	var closePers = $('#win-personalize-close');
	if (closePers)
		closePers.addEventListener('click', closePersonalize);

	var urlApply = $('#wp-url-apply');
	if (urlApply)
		urlApply.addEventListener('click', applyCustomUrl);

	var urlInput = $('#wp-url');
	if (urlInput)
		urlInput.addEventListener('keydown', function (ev) {
			if (ev.key === 'Enter') {
				ev.preventDefault();
				applyCustomUrl();
			}
		});

	var fileInput = $('#wp-file');
	if (fileInput)
		fileInput.addEventListener('change', function () {
			handleUpload(fileInput.files && fileInput.files[0]);
		});

	var restoreBtn = $('#wp-restore');
	if (restoreBtn)
		restoreBtn.addEventListener('click', restoreDefault);

	/* ---- desktop right-click menu ----
	 * Built fresh on every open: fixed items plus items taken from
	 * the menu tree (menu-win11.js exposes it as
	 * window.__win11MenuSections). Docker and Terminal only appear
	 * when the tree actually has those nodes, so they can never
	 * 404; Netdata has no LuCI page and always opens :19999 in a
	 * new tab. */
	var ctxMenu = $('#win-context-menu');

	function closeCtxMenu() {
		if (ctxMenu)
			ctxMenu.hidden = true;
	}

	function findSection(name) {
		var secs = window.__win11MenuSections || [];
		for (var i = 0; i < secs.length; i++)
			if (secs[i].name === name)
				return secs[i];
		return null;
	}

	function findChild(section, names) {
		if (!section)
			return null;
		for (var i = 0; i < section.children.length; i++)
			if (names.indexOf(section.children[i].name) !== -1)
				return section.children[i];
		return null;
	}

	function ctxItem(iconKey, label, onClick) {
		var b = document.createElement('button');
		b.type = 'button';
		b.innerHTML = iconForKey(iconKey) + '<span></span>';
		b.querySelector('span').textContent = label;
		b.addEventListener('click', function () {
			closeCtxMenu();
			onClick();
		});
		return b;
	}

	function buildCtxMenu() {
		if (!ctxMenu)
			return;
		ctxMenu.innerHTML = '';
		ctxMenu.appendChild(ctxItem('palette', '个性化', openPersonalize));
		var net = findSection('network');
		var iface = findChild(net, ['network', 'interfaces']);
		if (iface)
			ctxMenu.appendChild(ctxItem('network', '网络接口', function () { openMenuNode(iface); }));
		var fw = findChild(net, ['firewall']);
		if (fw)
			ctxMenu.appendChild(ctxItem('shield', '防火墙', function () { openMenuNode(fw); }));
		var docker = findSection('docker');
		if (docker)
			ctxMenu.appendChild(ctxItem('container', 'Docker', function () { openMenuNode(docker); }));
		/* Netdata opens in a window on the desktop (iframe of
		 * :19999), not a new browser tab */
		ctxMenu.appendChild(ctxItem('chart-line', 'Netdata', function () { openNetdata(); }));
		var sys = findSection('system');
		var ttyd = findChild(sys, ['ttyd']);
		if (ttyd)
			ctxMenu.appendChild(ctxItem('terminal', '终端', function () { openMenuNode(ttyd); }));
	}

	document.addEventListener('contextmenu', function (ev) {
		var desktop = $('#desktop');
		if (!desktop || !ctxMenu)
			return;
		/* only on the empty desktop area, never inside a window */
		if (!desktop.contains(ev.target))
			return;
		var winEl = $('#win-window');
		if (winEl && winEl.contains(ev.target))
			return;
		if (ev.target.closest && ev.target.closest('.win-app-window'))
			return;
		ev.preventDefault();
		buildCtxMenu();
		ctxMenu.hidden = false;
		ctxMenu.style.left = Math.min(ev.clientX, window.innerWidth - 180) + 'px';
		ctxMenu.style.top = Math.min(ev.clientY, window.innerHeight - 60) + 'px';
	});

	document.addEventListener('click', function (ev) {
		if (ctxMenu && !ctxMenu.hidden && !ctxMenu.contains(ev.target))
			closeCtxMenu();
	});

	if (!win)
		return;

	/* ---- multi-window manager ----
	 * The main window (#win-window, server-rendered) stays and is
	 * registered as window 'main'. Desktop / Start / submenu /
	 * taskbar clicks open NEW windows: an iframe with the LuCI
	 * page (+ ?embed=1, so the page renders without a second
	 * desktop shell). Up to 6 windows; opening a 7th focuses the
	 * oldest instead. Small screens keep the old single-window
	 * navigation (full page loads).
	 *
	 * Every window: drag by titlebar, resize by edges/corners,
	 * minimize (to the taskbar), maximize/restore, close (main
	 * window close = minimize). A taskbar button per window
	 * focuses / restores it; the active one is highlighted. */
	var MAX_WINDOWS = 6;
	var winList = [];
	var winSeq = 0;
	var topZ = 100;
	var desktopEl = $('#desktop');
	var taskWinBox = $('#taskbar-windows');

	function isSmallScreen() {
		return window.matchMedia && window.matchMedia('(max-width: 854px)').matches;
	}

	function desktopRect() {
		if (desktopEl) {
			var r = desktopEl.getBoundingClientRect();
			return { left: r.left, top: r.top, width: r.width, height: r.height };
		}
		return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight - 48 };
	}

	function clampGeom(g) {
		var r = desktopRect();
		g.width = Math.max(420, Math.min(g.width, r.width));
		g.height = Math.max(260, Math.min(g.height, r.height));
		g.left = Math.max(0, Math.min(g.left, r.width - 120));
		g.top = Math.max(0, Math.min(g.top, r.height - 40));
		return g;
	}

	function applyGeom(w) {
		var el = w.el, g = w.geom;
		el.style.left = g.left + 'px';
		el.style.top = g.top + 'px';
		el.style.width = g.width + 'px';
		el.style.height = g.height + 'px';
		el.style.right = 'auto';
		el.style.bottom = 'auto';
	}

	function clearGeom(w) {
		var el = w.el;
		el.style.left = '';
		el.style.top = '';
		el.style.width = '';
		el.style.height = '';
		el.style.right = '';
		el.style.bottom = '';
	}

	function topVisibleWindow() {
		var top = null, topZv = -1;
		winList.forEach(function (o) {
			if (!o.minimized && !o.closed) {
				var z = parseInt(o.el.style.zIndex || '0', 10);
				if (z > topZv) { topZv = z; top = o; }
			}
		});
		return top;
	}

	function focusWindow(w) {
		if (!w || w.closed)
			return;
		w.el.style.zIndex = String(++topZ);
		winList.forEach(function (o) {
			o.active = (o === w);
			if (o.btn) o.btn.classList.toggle('active', o.active && !o.minimized);
		});
	}

	function restoreWindow(w) {
		if (!w) return;
		w.minimized = false;
		w.el.classList.remove('minimized');
		focusWindow(w);
	}

	function minimizeWindow(w) {
		if (!w) return;
		w.minimized = true;
		w.el.classList.add('minimized');
		if (w.btn) w.btn.classList.remove('active');
		var top = topVisibleWindow();
		if (top) focusWindow(top);
	}

	function toggleMaximize(w) {
		if (!w) return;
		if (w.maximized) {
			w.maximized = false;
			w.el.classList.remove('maximized');
			if (w.geom) applyGeom(w);
		} else {
			/* remember the current geometry, then let the class
			 * take over (inline geometry would beat the class) */
			var r = w.el.getBoundingClientRect(), d = desktopRect();
			w.geom = clampGeom({ left: r.left - d.left, top: r.top - d.top, width: r.width, height: r.height });
			w.maximized = true;
			clearGeom(w);
			w.el.classList.add('maximized');
		}
		focusWindow(w);
	}

	function closeWindow(w) {
		if (!w) return;
		if (w.isMain) {
			minimizeWindow(w);
			return;
		}
		w.closed = true;
		if (w.el.parentNode) w.el.parentNode.removeChild(w.el);
		if (w.btn && w.btn.parentNode) w.btn.parentNode.removeChild(w.btn);
		winList = winList.filter(function (o) { return o !== w; });
		var top = topVisibleWindow();
		if (top) focusWindow(top);
	}

	function makeTaskbarBtn(w) {
		if (!taskWinBox) return;
		var b = document.createElement('button');
		b.type = 'button';
		b.className = 'task-win-btn';
		b.title = w.title;
		b.innerHTML = iconFor(w.icon) + '<span></span>';
		b.querySelector('span').textContent = w.title;
		b.addEventListener('click', function () {
			if (w.minimized) restoreWindow(w);
			else if (w.active) minimizeWindow(w);
			else focusWindow(w);
		});
		taskWinBox.appendChild(b);
		w.btn = b;
	}

	/* one drag/resize gesture. A shield covers the whole page so
	 * that no iframe (of this or any stacked window) can swallow
	 * mousemove / mouseup; a lost mouseup is detected too. */
	var endGesture = null;
	function startGesture(cursor, onMove) {
		if (endGesture) endGesture();
		var shield = document.createElement('div');
		shield.className = 'win-gesture-shield';
		shield.style.cursor = cursor;
		document.body.appendChild(shield);
		function move(e) {
			/* button released outside the browser window */
			if (e.buttons !== undefined && !(e.buttons & 1)) return end();
			onMove(e);
		}
		function end() {
			document.removeEventListener('mousemove', move);
			document.removeEventListener('mouseup', end);
			window.removeEventListener('blur', end);
			if (shield.parentNode) shield.parentNode.removeChild(shield);
			endGesture = null;
		}
		endGesture = end;
		document.addEventListener('mousemove', move);
		document.addEventListener('mouseup', end);
		window.addEventListener('blur', end);
	}

	function currentGeom(el) {
		var d = desktopRect(), r = el.getBoundingClientRect();
		return clampGeom({ left: r.left - d.left, top: r.top - d.top, width: r.width, height: r.height });
	}

	function between(v, lo, hi) { return Math.max(lo, Math.min(v, hi)); }

	/* move only the dragged edges; the opposite edges stay put */
	function resizeGeom(g0, dir, dx, dy) {
		var d = desktopRect();
		var l = g0.left, t = g0.top, r = l + g0.width, b = t + g0.height;
		if (dir.indexOf('e') !== -1) r = between(r + dx, l + 420, Math.max(l + 420, d.width));
		if (dir.indexOf('w') !== -1) l = between(l + dx, 0, Math.max(0, r - 420));
		if (dir.indexOf('s') !== -1) b = between(b + dy, t + 260, Math.max(t + 260, d.height));
		if (dir.indexOf('n') !== -1) t = between(t + dy, 0, Math.max(0, b - 260));
		return { left: l, top: t, width: r - l, height: b - t };
	}

	/* drag by titlebar + resize by edges/corners; shared by the
	 * main window and app windows */
	function enableDragResize(w) {
		var el = w.el;
		var bar = el.querySelector('.win-titlebar');
		if (bar) {
			bar.addEventListener('mousedown', function (ev) {
				if (ev.button !== 0)
					return;
				if (ev.target.closest && ev.target.closest('.win-btn'))
					return;
				focusWindow(w);
				var sx = ev.clientX, sy = ev.clientY, origin = null;
				startGesture('default', function (e) {
					var dx = e.clientX - sx, dy = e.clientY - sy;
					if (!origin) {
						/* a plain click changes nothing */
						if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
						if (w.maximized) {
							/* restore under the pointer, like Windows */
							var d = desktopRect();
							var ratio = (sx - d.left) / d.width;
							toggleMaximize(w);
							w.geom.left = sx - d.left - w.geom.width * ratio;
							w.geom.top = 0;
							clampGeom(w.geom);
						} else {
							w.geom = currentGeom(el);
						}
						origin = { left: w.geom.left, top: w.geom.top };
					}
					w.geom.left = origin.left + dx;
					w.geom.top = origin.top + dy;
					clampGeom(w.geom);
					applyGeom(w);
				});
				ev.preventDefault();
			});
			bar.addEventListener('dblclick', function (ev) {
				if (ev.target.closest && ev.target.closest('.win-btn'))
					return;
				toggleMaximize(w);
			});
		}
		/* resize handles, 8 directions */
		['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].forEach(function (dir) {
			var h = document.createElement('div');
			h.className = 'win-resize-handle win-resize-' + dir;
			h.setAttribute('data-dir', dir);
			h.addEventListener('mousedown', function (ev) {
				if (ev.button !== 0 || w.maximized)
					return;
				focusWindow(w);
				var g0 = currentGeom(el);
				w.geom = g0;
				applyGeom(w);
				var sx = ev.clientX, sy = ev.clientY;
				startGesture(getComputedStyle(h).cursor, function (e) {
					w.geom = resizeGeom(g0, dir, e.clientX - sx, e.clientY - sy);
					applyGeom(w);
				});
				ev.preventDefault();
				ev.stopPropagation();
			});
			el.appendChild(h);
		});
		/* clicks inside the window (titlebar/body) focus it;
		 * same-origin iframes also report mousedown from inside */
		el.addEventListener('mousedown', function () { focusWindow(w); });
	}

	function withEmbed(url) {
		if (!url) return url;
		if (/[?&]embed=1(&|$)/.test(url)) return url;
		return url + (url.indexOf('?') === -1 ? '?embed=1' : '&embed=1');
	}

	function showFrameError(w, msg) {
		if (!w.errorEl) return;
		var link = w.errorEl.querySelector('a');
		if (link) link.href = w.url;
		var txt = w.errorEl.querySelector('.win-app-error-text');
		if (txt) txt.textContent = msg;
		w.errorEl.hidden = false;
		if (w.loadingEl) w.loadingEl.hidden = true;
	}

	function openWindow(opts) {
		if (!opts || !opts.url)
			return null;
		/* small screens keep the old single-window navigation */
		if (isSmallScreen()) {
			if (opts.external)
				window.open(opts.url, '_blank', 'noopener');
			else
				window.location.href = opts.url;
			return null;
		}
		var key = opts.key || opts.url;
		for (var i = 0; i < winList.length; i++) {
			if (winList[i].key === key && !winList[i].closed) {
				restoreWindow(winList[i]);
				return winList[i];
			}
		}
		if (winList.length >= MAX_WINDOWS) {
			/* limit reached: focus the oldest window instead of
			 * opening infinitely */
			restoreWindow(winList[0]);
			return winList[0];
		}
		var n = winList.length;
		var d = desktopRect();
		var geom = clampGeom({
			left: 150 + n * 36,
			top: 54 + n * 30,
			width: Math.min(960, Math.floor(d.width * 0.72)),
			height: Math.min(640, Math.floor(d.height * 0.78))
		});
		var el = document.createElement('div');
		el.className = 'win-app-window';
		el.style.left = geom.left + 'px';
		el.style.top = geom.top + 'px';
		el.style.width = geom.width + 'px';
		el.style.height = geom.height + 'px';
		el.innerHTML =
			'<div class="win-titlebar">' +
			'<span class="win-title-icon">' + iconFor(opts.icon || 'package') + '</span>' +
			'<span class="win-title-text"></span>' +
			'<span class="win-title-controls">' +
			'<button type="button" class="win-btn win-min" title="最小化" aria-label="最小化">&#8211;</button>' +
			'<button type="button" class="win-btn win-max" title="最大化" aria-label="最大化">&#9634;</button>' +
			'<button type="button" class="win-btn win-close" title="关闭" aria-label="关闭">&#10005;</button>' +
			'</span></div>' +
			'<div class="win-app-body">' +
			'<div class="win-app-loading">正在加载…</div>' +
			'<div class="win-app-error" hidden><span class="win-app-error-text"></span> <a href="#" target="_blank" rel="noopener">在新标签页打开</a></div>' +
			'</div>';
		el.querySelector('.win-title-text').textContent = opts.title || 'LuCI';
		var w = {
			id: 'w' + (++winSeq), key: key, title: opts.title || 'LuCI',
			icon: opts.icon || 'package', url: opts.url, external: !!opts.external,
			el: el, geom: geom, minimized: false, maximized: false, closed: false, loaded: false
		};
		w.loadingEl = el.querySelector('.win-app-loading');
		w.errorEl = el.querySelector('.win-app-error');
		var iframe = document.createElement('iframe');
		iframe.setAttribute('title', w.title);
		iframe.src = opts.external ? opts.url : withEmbed(opts.url);
		el.querySelector('.win-app-body').appendChild(iframe);
		w.iframe = iframe;
		var loadTimer = setTimeout(function () {
			if (!w.loaded && !w.closed)
				showFrameError(w, '加载超时，可能是页面没有响应。');
		}, 8000);
		iframe.addEventListener('load', function () {
			clearTimeout(loadTimer);
			if (w.closed) return;
			/* same-origin frames report clicks from inside, so
			 * the window also comes forward when its page is
			 * clicked; cross-origin (Netdata) just throws here */
			try {
				var doc = iframe.contentDocument;
				if (doc) {
					/* in-iframe navigation (an edit link, a
					 * form redirect, a tab whose href lost
					 * ?embed=1) can load the full desktop
					 * nested inside this window - reload it
					 * embedded instead of showing a desktop
					 * inside a window */
					if (doc.getElementById('desktop')) {
						var loc = iframe.contentWindow.location.href;
						if (!/[?&]embed=1(&|$)/.test(loc)) {
							loadTimer = setTimeout(function () {
								if (!w.loaded && !w.closed)
									showFrameError(w, '加载超时，可能是页面没有响应。');
							}, 8000);
							iframe.src = withEmbed(loc);
							return;
						}
					}
					doc.addEventListener('mousedown', function () { focusWindow(w); });
				}
			} catch (e) {}
			w.loaded = true;
			if (w.loadingEl) w.loadingEl.hidden = true;
			if (w.errorEl) w.errorEl.hidden = true;
		});
		iframe.addEventListener('error', function () {
			clearTimeout(loadTimer);
			if (!w.loaded && !w.closed)
				showFrameError(w, '加载失败，可能是服务没有运行。');
		});
		if (opts.external) {
			/* reachability probe: a no-cors fetch resolves when
			 * the service answers and rejects when it is down
			 * (the iframe alone cannot tell a refused connection
			 * from a real page cross-origin) */
			var probeTimer = null;
			try {
				var probeCtrl = new AbortController();
				probeTimer = setTimeout(function () { probeCtrl.abort(); }, 8000);
				fetch(opts.url, { mode: 'no-cors', signal: probeCtrl.signal }).then(function () {
					clearTimeout(probeTimer);
				}).catch(function () {
					clearTimeout(probeTimer);
					if (!w.loaded && !w.closed)
						showFrameError(w, '连接失败，可能是 Netdata 没有运行。');
				});
			} catch (e) {
				/* AbortController/fetch unavailable: the load
				 * timeout above is the fallback */
			}
		}
		el.querySelector('.win-min').addEventListener('click', function () { minimizeWindow(w); });
		el.querySelector('.win-max').addEventListener('click', function () { toggleMaximize(w); });
		el.querySelector('.win-close').addEventListener('click', function () { closeWindow(w); });
		if (!desktopEl) return null;
		desktopEl.appendChild(el);
		winList.push(w);
		enableDragResize(w);
		makeTaskbarBtn(w);
		focusWindow(w);
		return w;
	}

	/* open a LuCI menu node (section or child) in a window */
	function openMenuNode(node) {
		if (!node || !node.url) return null;
		return openWindow({ key: node.url, title: node.title || node.name, icon: node.name, url: node.url });
	}

	function openNetdata() {
		return openWindow({
			key: 'netdata',
			title: 'Netdata',
			icon: 'chart-line',
			url: 'http://' + window.location.hostname + ':19999',
			external: true
		});
	}

	window.__win11OpenWindow = openWindow;
	window.__win11OpenNetdata = openNetdata;
	window.__win11OpenMenuNode = openMenuNode;
	window.__win11IsSmallScreen = isSmallScreen;

	/* ---- register the main window ---- */
	var mainTitle = document.querySelector('.win-title-text');
	var mainPage = (document.body.getAttribute('data-page') || '').split('-');
	var mainSection = (mainPage.length > 1) ? mainPage[1] : '';
	var mainWin = {
		id: 'main', key: 'main', title: (mainTitle && mainTitle.textContent.trim()) || 'LuCI',
		icon: mainSection || 'gauge', el: win, geom: null,
		minimized: false, maximized: false, closed: false, isMain: true, loaded: true
	};
	winList.push(mainWin);
	makeTaskbarBtn(mainWin);
	enableDragResize(mainWin);
	focusWindow(mainWin);

	/* main window buttons go through the manager now */
	window.__win11Restore = function () { restoreWindow(mainWin); };
	var minBtn = $('#win-min'), maxBtn = $('#win-max'), closeBtn = $('#win-close');
	if (minBtn) minBtn.addEventListener('click', function () { minimizeWindow(mainWin); });
	if (closeBtn) closeBtn.addEventListener('click', function () { minimizeWindow(mainWin); });
	if (maxBtn) maxBtn.addEventListener('click', function () { toggleMaximize(mainWin); });

	var showDesktop = $('#show-desktop');
	if (showDesktop) showDesktop.addEventListener('click', function () {
		winList.slice().forEach(function (w) { minimizeWindow(w); });
	});

	/* ---- start menu ---- */
	function closeStart() {
		if (!startMenu) return;
		startMenu.hidden = true;
		if (startBtn) startBtn.classList.remove('open');
	}

	function openStart() {
		if (!startMenu) return;
		startMenu.hidden = false;
		if (startBtn) startBtn.classList.add('open');
		var s = $('#start-search');
		if (s) s.focus();
	}

	window.__win11CloseStart = closeStart;

	if (startBtn) {
		startBtn.addEventListener('click', function (ev) {
			ev.stopPropagation();
			if (startMenu.hidden) openStart();
			else closeStart();
		});
	}

	/* Outside-click closes the Start menu - but NOT a click on the
	 * taskbar search box: its focus handler opens the menu in the
	 * same gesture (mousedown -> focus -> open, then mouseup ->
	 * click). Without this exclusion the click closed the menu at
	 * once, so it only showed while the mouse button was held. */
	document.addEventListener('click', function (ev) {
		if (startMenu && !startMenu.hidden &&
			!startMenu.contains(ev.target) && ev.target !== startBtn &&
			!startBtn.contains(ev.target) &&
			ev.target !== ts && !(ts && ts.contains(ev.target)))
			closeStart();
	});

	document.addEventListener('keydown', function (ev) {
		if (ev.key === 'Escape') {
			closeStart();
			closePersonalize();
			closeCtxMenu();
		}
	});

	/* ---- taskbar search opens the start menu ----
	 * Focus moves to the Start menu's own search box, which is
	 * where typing filters the apps (its value is mirrored back
	 * into this box, see below). */
	if (ts) {
		ts.addEventListener('focus', function () {
			if (startMenu.hidden) openStart();
			var s = $('#start-search');
			if (s) s.focus();
		});
	}

	/* ---- start menu search filter ---- */
	var ss = $('#start-search');
	if (ss) {
		ss.addEventListener('input', function () {
			var q = ss.value.trim().toLowerCase();
			var apps = document.querySelectorAll('#start-apps .start-app');
			var visible = 0;
			apps.forEach(function (app) {
				var hit = !q || (app.getAttribute('data-title') || '').toLowerCase().indexOf(q) !== -1;
				app.classList.toggle('no-match', !hit);
				if (hit) visible++;
			});
			var empty = document.querySelector('#start-apps .start-empty');
			if (empty) empty.remove();
			if (visible === 0) {
				var box = document.querySelector('#start-apps');
				if (box) {
					var div = document.createElement('div');
					div.className = 'start-empty';
					div.textContent = 'No apps found';
					box.appendChild(div);
				}
			}
			if (ts && ts.value !== ss.value) ts.value = ss.value;
		});
	}
})();

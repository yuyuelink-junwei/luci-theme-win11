'use strict';
'require baseclass';
'require ui';

/* Windows 11 desktop menu: desktop icons, Start menu apps,
 * taskbar pinned apps, submenu flyout and the in-window tab menu.
 *
 * Menu data flow follows luci-theme-argon (menu-argon.js):
 * ui.menu.load() gives the menu tree, renderModeMenu picks the
 * active top-level mode, renderMainMenu walks two levels.
 * The difference is the presentation: instead of Argon's sidebar,
 * sections live as desktop icons / Start apps, and a section with
 * sub-pages opens a Win11 submenu flyout instead of navigating
 * straight to the section URL (which LuCI would redirect to the
 * first child page - the v1 complaint). Only a click on a real
 * sub-page opens a window (v2.3: a new desktop window with the
 * page embedded, the main window stays). */

/* open a menu node in a desktop window when the window manager
 * is available and this is not a small screen; otherwise return
 * false and let the caller fall back to normal navigation (the
 * anchor's href / location.href) */
function openInWindow(opener, arg) {
	if (typeof window.__win11IsSmallScreen === 'function' && window.__win11IsSmallScreen())
		return false;
	if (typeof opener !== 'function')
		return false;
	opener(arg);
	return true;
}

/* Icons come from win11.js (loaded first, synchronously), so the
 * desktop, Start menu, submenu, taskbar and context menu all share
 * one icon set (window.__win11Icon). The fallback below is only
 * for the case that this module ever loads without win11.js. */
const iconFor = (typeof window !== 'undefined' && window.__win11Icon) || function (name) {
	return '<svg viewBox="0 0 24 24" fill="none" stroke="#0078d4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8 12 3 3 8v8l9 5 9-5Z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/></svg>';
};

/* outside-click handler for the submenu flyout (standalone
 * function so no 'this' binding is needed as a listener) */
function closeSubmenuOnOutsideClick(ev) {
	const panel = document.querySelector('#win-submenu');
	if (!panel || panel.hidden)
		return;
	if (panel.contains(ev.target))
		return;
	panel.hidden = true;
	document.removeEventListener('click', closeSubmenuOnOutsideClick);
}

/* in an embedded window (inside a desktop window's iframe),
 * tab links must keep ?embed=1, or the click would load the
 * full desktop nested inside the iframe (the iframe's own
 * load handler in win11.js also catches that, but the link
 * should be right in the first place) */
function withEmbed(url) {
	if (!url) return url;
	if (/[?&]embed=1(&|$)/.test(url)) return url;
	return url + (url.indexOf('?') === -1 ? '?embed=1' : '&embed=1');
}

return baseclass.extend({
	__init__() {
		ui.menu.load().then((tree) => this.render(tree));
		document.addEventListener('keydown', (ev) => {
			if (ev.key === 'Escape')
				this.closeSubmenu();
		});
		const closeBtn = document.querySelector('#win-submenu-close');
		if (closeBtn)
			closeBtn.addEventListener('click', () => this.closeSubmenu());
	},

	/* ---- main render: same mode/section walk as Argon's
	 * renderModeMenu + renderMainMenu (two levels) ---- */
	render(tree) {
		const children = ui.menu.getChildren(tree);
		let activeMode = null;

		children.forEach((child, index) => {
			const isActive = L.env.requestpath.length
				? child.name === L.env.requestpath[0]
				: index === 0;
			if (isActive)
				activeMode = child;
		});

		if (!activeMode)
			return;

		/* sections of the active mode, each with its sub-pages
		 * (level 2 of the tree, same depth Argon renders). */
		const sections = ui.menu.getChildren(activeMode).map((section) => ({
			name: section.name,
			title: section.title,
			url: L.url(activeMode.name, section.name),
			children: ui.menu.getChildren(section).map((child) => ({
				name: child.name,
				title: child.title,
				url: L.url(activeMode.name, section.name, child.name)
			}))
		}));

		/* exposed for win11.js: the desktop right-click menu reads
		 * this to decide which items exist (Docker / Terminal only
		 * show when their nodes are really in the tree) */
		window.__win11MenuSections = sections;

		if (sections.length === 0)
			return;

		this.renderDesktopIcons(sections);
		this.renderStartApps(sections);
		this.renderTaskbarApps(sections);

		/* tab menu for the current page, same logic as Argon */
		let node = tree, url = '';
		if (L.env.dispatchpath.length >= 3) {
			for (var i = 0; i < 3 && node; i++) {
				node = node.children[L.env.dispatchpath[i]];
				url = url + (url ? '/' : '') + L.env.dispatchpath[i];
			}
			if (node)
				this.renderTabMenu(node, url);
		}
	},

	renderTabMenu(tree, url, level) {
		const container = document.querySelector('#tabmenu');
		const ul = E('ul', { 'class': 'tabs' });
		const children = ui.menu.getChildren(tree);
		let activeNode = null;

		children.forEach(child => {
			const isActive = (L.env.dispatchpath[3 + (level || 0)] == child.name);
			const activeClass = isActive ? ' active' : '';
			const className = 'tabmenu-item-%s %s'.format(child.name, activeClass);
			/* embed mode: keep ?embed=1 on the tab link (see
			 * withEmbed above); the main window's tabs stay
			 * plain links */
			let href = L.url(url, child.name);
			if (document.body.classList.contains('win11-embed'))
				href = withEmbed(href);

			ul.appendChild(E('li', { 'class': className }, [
				E('a', { 'href': href }, [ _(child.title) ] )]));

			if (isActive)
				activeNode = child;
		});

		if (ul.children.length == 0)
			return E([]);

		/* Argon guards this too: a page without #tabmenu
		 * (login, raw views) must not throw here and kill
		 * the whole menu module */
		if (!container)
			return E([]);

		container.appendChild(ul);
		container.style.display = '';

		if (activeNode)
			this.renderTabMenu(activeNode, url + '/' + activeNode.name, (level || 0) + 1);

		return ul;
	},

	/* ---- submenu flyout (Argon's handleMenuExpand, Win11 style):
	 * a section with sub-pages opens a small window listing them;
	 * only a click on a sub-page navigates. ---- */
	openSubmenu(section) {
		const panel = document.querySelector('#win-submenu');
		const title = document.querySelector('#win-submenu-title');
		const list = document.querySelector('#win-submenu-list');
		if (!panel || !title || !list)
			return;

		/* close first, then refill (also re-opens the same section
		 * after it was closed by an outside click) */
		this.closeSubmenu();

		title.textContent = _(section.title);
		list.innerHTML = '';

		section.children.forEach(child => {
			const isActive = (L.env.dispatchpath[1] === section.name) &&
				(L.env.dispatchpath[2] === child.name);
			const item = E('a', {
				'class': 'win-submenu-item' + (isActive ? ' active' : ''),
				'href': child.url
			}, [
				E('span', { 'class': 'win-submenu-item-img' }, []),
				E('span', {}, [ _(child.title) ])
			]);
			item.querySelector('.win-submenu-item-img').innerHTML = iconFor(child.name);
			/* open the page in a new desktop window instead of
			 * navigating the main window away */
			item.addEventListener('click', (ev) => {
				if (openInWindow(window.__win11OpenMenuNode, child)) {
					ev.preventDefault();
					this.closeSubmenu();
				}
			});
			list.appendChild(item);
		});

		/* Netdata is not a LuCI menu node, but it belongs to the
		 * Status section: open it in a desktop window (iframe of
		 * :19999), never a new browser tab */
		if (section.name === 'status') {
			const nd = E('a', {
				'class': 'win-submenu-item',
				'href': 'http://' + window.location.hostname + ':19999'
			}, [
				E('span', { 'class': 'win-submenu-item-img' }, []),
				E('span', {}, [ _('Netdata') ])
			]);
			nd.querySelector('.win-submenu-item-img').innerHTML = iconFor('chart-line');
			nd.addEventListener('click', (ev) => {
				if (openInWindow(window.__win11OpenNetdata)) {
					ev.preventDefault();
					this.closeSubmenu();
				}
			});
			list.appendChild(nd);
		}

		panel.hidden = false;
		/* let the opening click finish first, otherwise the
		 * outside-click handler below would close it at once */
		setTimeout(() => {
			document.addEventListener('click', closeSubmenuOnOutsideClick);
		}, 0);
	},

	closeSubmenu() {
		const panel = document.querySelector('#win-submenu');
		if (!panel || panel.hidden)
			return;
		panel.hidden = true;
		document.removeEventListener('click', closeSubmenuOnOutsideClick);
	},

	renderDesktopIcons(sections) {
		const box = document.querySelector('#desktop-icons');
		if (!box)
			return;

		sections.forEach(section => {
			const hasChildren = section.children.length > 0;
			const icon = E('button', {
				'type': 'button',
				'class': 'desk-icon' + (hasChildren ? ' has-submenu' : ''),
				'title': _(section.title)
			}, [
				E('span', { 'class': 'desk-icon-img' }, []),
				E('span', {}, [ _(section.title) ])
			]);

			icon.querySelector('.desk-icon-img').innerHTML = iconFor(section.name);

			/* single click: section with sub-pages opens the submenu
			 * (like Argon's expand); a leaf section just selects,
			 * second click opens it - Windows desktop behaviour. */
			icon.addEventListener('click', () => {
				if (hasChildren) {
					box.querySelectorAll('.desk-icon').forEach(el => el.classList.remove('selected'));
					icon.classList.add('selected');
					this.openSubmenu(section);
				} else if (icon.classList.contains('selected')) {
					if (!openInWindow(window.__win11OpenMenuNode, section))
						window.location.href = section.url;
				} else {
					box.querySelectorAll('.desk-icon').forEach(el => el.classList.remove('selected'));
					icon.classList.add('selected');
				}
			});

			/* double click always opens the section itself */
			icon.addEventListener('dblclick', () => {
				if (!openInWindow(window.__win11OpenMenuNode, section))
					window.location.href = section.url;
			});

			box.appendChild(icon);
		});
	},

	renderStartApps(sections) {
		const box = document.querySelector('#start-apps');
		if (!box)
			return;

		sections.forEach(section => {
			const hasChildren = section.children.length > 0;
			const link = E('a', {
				'class': 'start-app' + (hasChildren ? ' has-submenu' : ''),
				'href': section.url,
				'data-title': section.title
			}, [
				E('span', { 'class': 'start-app-img' }, []),
				E('span', {}, [ _(section.title) ])
			]);

			link.querySelector('.start-app-img').innerHTML = iconFor(section.name);
			link.addEventListener('click', (ev) => {
				if (hasChildren) {
					/* like Argon's handleMenuExpand: stop the
					 * navigation, expand the submenu instead */
					ev.preventDefault();
					if (window.__win11CloseStart)
						window.__win11CloseStart();
					this.openSubmenu(section);
				} else if (openInWindow(window.__win11OpenMenuNode, section)) {
					ev.preventDefault();
					if (window.__win11CloseStart)
						window.__win11CloseStart();
				} else if (window.__win11CloseStart) {
					window.__win11CloseStart();
				}
			});

			box.appendChild(link);
		});
	},

	renderTaskbarApps(sections) {
		const box = document.querySelector('#taskbar-apps');
		if (!box)
			return;

		sections.forEach(section => {
			const hasChildren = section.children.length > 0;
			const isActive = (L.env.dispatchpath[1] == section.name);
			const link = E('a', {
				'class': 'task-app running' + (isActive ? ' active' : ''),
				'href': section.url,
				'title': _(section.title)
			}, []);

			link.innerHTML = iconFor(section.name);
			link.addEventListener('click', (ev) => {
				if (hasChildren) {
					ev.preventDefault();
					this.openSubmenu(section);
				} else if (openInWindow(window.__win11OpenMenuNode, section)) {
					ev.preventDefault();
				} else if (window.__win11Restore) {
					window.__win11Restore();
				}
			});

			box.appendChild(link);
		});
	}
});

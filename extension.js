// Vigil - keeps your laptop awake while AI agents work
// SPDX-License-Identifier: GPL-2.0-or-later

import Gio from 'gi://Gio';
import GObject from 'gi://GObject';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import {ExtensionState} from 'resource:///org/gnome/shell/misc/extensionUtils.js';
import {QuickToggle, SystemIndicator} from 'resource:///org/gnome/shell/ui/quickSettings.js';

import {WHO, holdAwake} from './inhibitor.js';

const BLOCKED = 'Suspend blocked';

const VigilToggle = GObject.registerClass(
class VigilToggle extends QuickToggle {
    _init(gicon, release) {
        super._init({title: 'Vigil', gicon, toggleMode: true, checked: !!release, subtitle: release ? BLOCKED : null});
        this._generation = 0;
        this._release = release ?? null;
        this.connect('notify::checked', () => this._sync());
        this.connect('destroy', () => {
            this._generation++;
            this._drop();
        });
    }

    _drop() {
        this._release?.();
        this._release = null;
    }

    // Hands the locks to the next toggle instead of releasing them.
    keep() {
        const release = this._release;
        this._release = null;
        return release;
    }

    async _sync() {
        // A newer click while a request is in flight makes this one stale.
        const generation = ++this._generation;
        this._drop();
        this.subtitle = this.checked ? BLOCKED : null;
        if (!this.checked)
            return;

        try {
            const release = await holdAwake('AI agents are working');
            if (generation === this._generation)
                this._release = release;
            else
                release();
        } catch (e) {
            if (generation !== this._generation)
                return;
            Main.notifyError(WHO, `Could not block suspend: ${e.message}`);
            this.checked = false;
        }
    }
});

const VigilIndicator = GObject.registerClass(
class VigilIndicator extends SystemIndicator {
    _init(gicon, release) {
        super._init();
        const icon = this._addIndicator();
        icon.gicon = gicon;

        const toggle = new VigilToggle(gicon, release);
        toggle.bind_property('checked', icon, 'visible', GObject.BindingFlags.SYNC_CREATE);
        this.quickSettingsItems.push(toggle);
    }
});

export default class VigilExtension extends Extension {
    enable() {
        const gicon = Gio.icon_new_for_string(`${this.path}/icons/vigil-symbolic.svg`);
        this._indicator = new VigilIndicator(gicon, this._kept);
        this._kept = null;
        Main.panel.statusArea.quickSettings.addExternalIndicator(this._indicator);
    }

    // ponytail: no saved state. The locks die with the shell, and every login starts off.
    disable() {
        // Still ACTIVE means GNOME is only rebasing extensions (screen lock): keep the locks.
        if (Main.extensionManager.lookup(this.uuid)?.state === ExtensionState.ACTIVE)
            this._kept = this._indicator.quickSettingsItems[0].keep();
        this._indicator.quickSettingsItems.forEach(item => item.destroy());
        this._indicator.destroy();
        this._indicator = null;
    }
}

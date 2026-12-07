// Vigil - keeps your laptop awake while AI agents work
// SPDX-License-Identifier: GPL-2.0-or-later

import Gio from 'gi://Gio';
import GObject from 'gi://GObject';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import {QuickToggle, SystemIndicator} from 'resource:///org/gnome/shell/ui/quickSettings.js';

import {WHO, holdAwake} from './inhibitor.js';

const VigilToggle = GObject.registerClass(
class VigilToggle extends QuickToggle {
    _init(gicon) {
        super._init({title: 'Vigil', gicon, toggleMode: true});
        this._generation = 0;
        this._release = null;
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

    async _sync() {
        // A newer click while a request is in flight makes this one stale.
        const generation = ++this._generation;
        this._drop();
        this.subtitle = this.checked ? 'Suspend blocked' : null;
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
    _init(gicon) {
        super._init();
        const icon = this._addIndicator();
        icon.gicon = gicon;

        const toggle = new VigilToggle(gicon);
        toggle.bind_property('checked', icon, 'visible', GObject.BindingFlags.SYNC_CREATE);
        this.quickSettingsItems.push(toggle);
    }
});

export default class VigilExtension extends Extension {
    enable() {
        const gicon = Gio.icon_new_for_string(`${this.path}/icons/vigil-symbolic.svg`);
        this._indicator = new VigilIndicator(gicon);
        Main.panel.statusArea.quickSettings.addExternalIndicator(this._indicator);
    }

    // ponytail: no saved state. The locks die with the shell, and every login starts off.
    disable() {
        this._indicator.quickSettingsItems.forEach(item => item.destroy());
        this._indicator.destroy();
        this._indicator = null;
    }
}

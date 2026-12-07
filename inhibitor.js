// Vigil - keeps your laptop awake while AI agents work
// SPDX-License-Identifier: GPL-2.0-or-later
//
// No GNOME Shell imports here: `make test` runs this under plain gjs.

import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

Gio._promisify(Gio.DBusConnection.prototype, 'call');
Gio._promisify(Gio.DBusConnection.prototype, 'call_with_unix_fd_list');

export const WHO = 'Vigil';

// GsmInhibitorFlag: suspending the session or computer.
const INHIBIT_SUSPEND = 4;

// logind acts on the lid switch itself, and by default it ignores "sleep" locks
// for it (LidSwitchIgnoreInhibited=yes). Only a handle-lid-switch lock stops it.
// The lock lives as long as the returned fd stays open, or this process lives.
async function inhibitLidSwitch(why) {
    const [reply, fds] = await Gio.DBus.system.call_with_unix_fd_list(
        'org.freedesktop.login1', '/org/freedesktop/login1',
        'org.freedesktop.login1.Manager', 'Inhibit',
        new GLib.Variant('(ssss)', ['handle-lid-switch', WHO, why, 'block']),
        new GLib.VariantType('(h)'), Gio.DBusCallFlags.NONE, -1, null, null);
    return fds.steal_fds()[reply.deep_unpack()[0]];
}

// GNOME Settings Daemon skips idle suspend while the session has a suspend inhibitor.
async function inhibitIdleSuspend(why) {
    const reply = await Gio.DBus.session.call(
        'org.gnome.SessionManager', '/org/gnome/SessionManager',
        'org.gnome.SessionManager', 'Inhibit',
        new GLib.Variant('(susu)', ['vigil', 0, why, INHIBIT_SUSPEND]),
        new GLib.VariantType('(u)'), Gio.DBusCallFlags.NONE, -1, null);
    return reply.deep_unpack()[0];
}

function uninhibitIdleSuspend(cookie) {
    // ponytail: nothing to undo if gnome-session is gone, so the error is dropped.
    Gio.DBus.session.call(
        'org.gnome.SessionManager', '/org/gnome/SessionManager',
        'org.gnome.SessionManager', 'Uninhibit',
        new GLib.Variant('(u)', [cookie]), null, Gio.DBusCallFlags.NONE, -1, null).catch(() => {});
}

// Blocks lid-close and idle suspend. Resolves to a function that releases both.
export async function holdAwake(why) {
    const fd = await inhibitLidSwitch(why);
    let cookie;
    try {
        cookie = await inhibitIdleSuspend(why);
    } catch (e) {
        GLib.close(fd);
        throw e;
    }
    return () => {
        GLib.close(fd);
        uninhibitIdleSuspend(cookie);
    };
}

// Run inside a logged-in GNOME session: gjs -m tests/inhibitor.test.js
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import System from 'system';

import {WHO, holdAwake} from '../inhibitor.js';

const pid = new Gio.Credentials().get_unix_pid();

function lidLocksHeldHere() {
    const reply = Gio.DBus.system.call_sync('org.freedesktop.login1', '/org/freedesktop/login1',
        'org.freedesktop.login1.Manager', 'ListInhibitors', null, null, Gio.DBusCallFlags.NONE, -1, null);
    return reply.deep_unpack()[0].filter(([what, who, , mode, , owner]) =>
        what === 'handle-lid-switch' && who === WHO && mode === 'block' && owner === pid).length;
}

const sleep = ms => new Promise(resolve => GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
    resolve();
    return GLib.SOURCE_REMOVE;
}));

function check(ok, what) {
    if (!ok)
        throw new Error(`failed: ${what}`);
    print(`ok: ${what}`);
}

const loop = new GLib.MainLoop(null, false);
let status = 0;
(async () => {
    try {
        check(lidLocksHeldHere() === 0, 'no lid lock before');
        const release = await holdAwake('make test');
        check(lidLocksHeldHere() === 1, 'lid lock taken');
        release();
        await sleep(300); // logind notices the closed fd on its own loop
        check(lidLocksHeldHere() === 0, 'lid lock released');
    } catch (e) {
        printerr(e);
        status = 1;
    }
    loop.quit();
})();
loop.run();
System.exit(status);

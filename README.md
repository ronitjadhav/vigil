<p align="center"><img src="docs/branding/mark.svg" width="96" alt=""></p>

# Vigil

Keeps your laptop awake while AI agents work. A GNOME Shell extension for GNOME 46 and later.

A vigil is a watch kept through the night. While Vigil is on, the laptop no longer suspends, either when it sits idle or when the lid closes. Long-running agents, builds and downloads keep going.

The screen still locks, so your session stays protected. Every login starts with Vigil off.

## Use

Vigil lives in Quick Settings and has no icon in the top bar while it is off.

1. Click the top-right corner of the top bar to open Quick Settings.
2. Click the **Vigil** tile.

The tile turns on and reads "Suspend blocked", and a small flame appears in the top bar. Click the tile again to turn it off.

<p align="center"><img src="docs/screenshot.png" width="420" alt="Quick Settings open, with the Vigil tile turned on and reading Suspend blocked, and a flame in the top bar"></p>

## How it works

While the toggle is on, the extension holds two locks and releases them when you turn it off:

| Lock | Held with | Stops |
|---|---|---|
| `handle-lid-switch` inhibitor, mode `block` | systemd-logind (`org.freedesktop.login1`) | suspend when the lid closes |
| suspend inhibitor | GNOME Session Manager (`org.gnome.SessionManager`) | automatic suspend when idle |

A plain `sleep` inhibitor is not enough: logind ignores those for the lid switch by default (`LidSwitchIgnoreInhibited=yes`). Both locks belong to GNOME Shell, so they go away if the shell exits, and no system setting is changed.

The extension also runs on the lock screen (session mode `unlock-dialog`). Without that, GNOME would disable it when the screen locks and the laptop would suspend. GNOME still disables and re-enables it on lock when an extension enabled before it does not run there. Vigil keeps its locks through that.

Check that the lid lock is held:

```sh
systemd-inhibit --list | grep Vigil
```

## Install

```sh
make install        # symlinks this checkout into ~/.local/share/gnome-shell/extensions
```

GNOME Shell only finds a new extension when it starts, so log out and back in. On X11 you can restart GNOME Shell instead: press Alt+F2, type `r`, press Enter. Then turn it on:

```sh
gnome-extensions enable vigil@ronitjadhav
```

Tested on GNOME 46, 50 and 51.

| Target | Does |
|---|---|
| `make test` | takes and releases the lid lock against the real logind (needs a logged-in session) |
| `make lint` | ESLint |
| `make pack` | builds the zip for `gnome-extensions install` |

## Artwork

The logo and the panel icon are in [docs/branding](docs/branding/README.md).

## Caution

With the lid closed the laptop stays fully on. Don't put it in a bag while the toggle is on: it gets hot and drains the battery.

## License

GPL-2.0-or-later

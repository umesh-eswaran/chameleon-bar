# Chameleon Bar

A GNOME Shell extension that dynamically tints the top panel to match the active window's header bar color, with automatic light/dark text contrast.

## Features

- **Dynamic Header Bar Sampling:** Samples five points across the focused window's header bar using `Shell.Screenshot.pick_color()` and computes the median RGB value to avoid icon and text artifacts.
- **Automatic Contrast Switching:** Calculates perceived luminance (`0.299R + 0.587G + 0.114B`) and automatically toggles between light and dark panel foreground styles.
- **Smart Window Filtering:** Optionally tints only when a window is maximized or touching the top panel, resetting cleanly for floating windows, fullscreen apps, secondary monitors, and the Overview.
- **Race-Condition Safe:** Uses async sequence cancellation and configurable animation delays to prevent sampling mid-transition during window maximize, move, or resize events.
- **Live Preferences UI:** Native GTK4 / Libadwaita preferences window backed by GSettings—changes apply immediately without restarting GNOME Shell.

## Supported GNOME Shell Versions

- GNOME 46, 47, 48, 49, 50

## Installation (From Source)

1. Clone the repository into your local GNOME Shell extensions directory:
   ```bash
   git clone [https://github.com/umesh-eswaran/chameleon-bar.git](https://github.com/umesh-eswaran/chameleon-bar.git) \
     ~/.local/share/gnome-shell/extensions/chameleon-bar@umesh-eswaran.github.io
   ```

2. Compile the GSettings schema:
   ```bash
   cd ~/.local/share/gnome-shell/extensions/chameleon-bar@umesh-eswaran.github.io
   glib-compile-schemas schemas/
   ```

3. Log out and log back in (required on Wayland for GNOME Shell to detect new extensions), then enable it:
   ```bash
   gnome-extensions enable chameleon-bar@umesh-eswaran.github.io
   ```

## Preferences

Open the preferences window via the **Extensions** app or from a terminal:

```bash
gnome-extensions prefs chameleon-bar@umesh-eswaran.github.io
```

| Setting | Key | Default | Range | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Only Tint for Maximized / Touching Windows** | `only-touching-top` | `true` | Boolean | Resets the top bar when the focused window is floating away from the panel. |
| **Focus Sample Delay (ms)** | `sample-delay-ms` | `200` | `50–1000` | Wait time after switching focus before sampling. |
| **Maximize / Resize Delay (ms)** | `animation-delay-ms` | `500` | `100–1500` | Wait time after moving, resizing, or maximizing a window so animations finish first. |
| **Header Bar Y-Offset (px)** | `sample-y-offset` | `24` | `6–60` | Distance below the window's top edge where colors are sampled. |
| **Luminance Threshold** | `luminance-threshold` | `145` | `80–220` | Cutoff (`0–255`) for switching panel text between light and dark. |

## Project Structure

```text
chameleon-bar@umesh-eswaran.github.io/
├── extension.js                                          # Core window tracking, color sampling, and panel styling
├── prefs.js                                              # GTK4 / Libadwaita preferences UI
├── metadata.json                                         # Extension metadata and schema registration
├── stylesheet.css                                        # Light/dark panel foreground styles
├── schemas/
│   ├── org.gnome.shell.extensions.chameleon-bar.gschema.xml
│   └── gschemas.compiled                                 # Generated via glib-compile-schemas
└── README.md
```

## Development & Testing

Test changes safely in a nested Wayland session using Mutter Development Kit:

```bash
dbus-run-session gnome-shell --devkit --wayland
```

Inside the nested session's terminal:
```bash
gnome-extensions enable chameleon-bar@umesh-eswaran.github.io
gnome-extensions prefs chameleon-bar@umesh-eswaran.github.io
```

Whenever you modify `schemas/org.gnome.shell.extensions.chameleon-bar.gschema.xml`, recompile the schema:
```bash
glib-compile-schemas schemas/
```

## Troubleshooting

- **Panel stays transparent or shows wallpaper:** Disable conflicting panel-transparency extensions (such as *Blur my Shell*'s panel blur) or increase **Maximize / Resize Delay (ms)** in Preferences if maximize animations are still running when sampling occurs.
- **`gnome-extensions prefs` says the extension doesn't have preferences:** Log out and log back in so GNOME Shell rescans the extension directory for `prefs.js`, and ensure `schemas/gschemas.compiled` exists.

## License

GPL-3.0-or-later
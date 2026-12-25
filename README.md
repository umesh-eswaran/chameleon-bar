# Chameleon Bar

A GNOME Shell extension that dynamically matches the top bar color to the active application's header bar.

## Features

- **Dynamic Top Bar Tinting:** Automatically adapts the GNOME top bar background color to blend seamlessly with the currently focused window.
- **Auto-Contrast Text & Icons:** Adjusts top bar text and icon contrast for readability against both light and dark toolbars.
- **Wayland Native:** Runs directly inside GNOME Shell / Mutter with no X11 dependencies or screen-sharing prompts.
- **Smart Reset:** Reverts to the default GNOME panel theme when no window is focused or when the Activities Overview is open.

## Installation (Manual)

1. Clone this repository into your local GNOME Shell extensions directory:
   ```bash
   git clone [https://github.com/umesh-eswaran/chameleon-bar.git](https://github.com/umesh-eswaran/chameleon-bar.git) \
     ~/.local/share/gnome-shell/extensions/chameleon-bar@umesh-eswaran.github.io

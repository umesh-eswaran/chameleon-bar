/* extension.js
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 2 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 *
 * SPDX-License-Identifier: GPL-2.0-or-later
 */
import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';

import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

Gio._promisify(Shell.Screenshot.prototype, 'pick_color');

const SAMPLE_X_FRACTIONS = [0.2, 0.35, 0.5, 0.65, 0.8];
const TOP_TOUCH_TOLERANCE = 16;

export default class ChameleonBarExtension extends Extension {
    enable() {
        this._enabled = true;
        this._sampleTimeoutId = null;
        this._sampleSeq = 0;

        this._settings = this.getSettings();
        this._settingsChangedId = this._settings.connect(
            'changed',
            () => this._onFocusChanged()
        );

        this._trackedWindow = null;
        this._positionChangedId = null;
        this._sizeChangedId = null;

        this._focusId = global.display.connect(
            'notify::focus-window',
            () => this._onFocusChanged()
        );

        this._workspaceChangedId = global.workspace_manager.connect(
            'active-workspace-changed',
            () => this._onFocusChanged()
        );

        this._overviewShowingId = Main.overview.connect(
            'showing',
            () => this._onOverviewShowing()
        );

        this._overviewHiddenId = Main.overview.connect(
            'hidden',
            () => this._onOverviewHidden()
        );

        this._onFocusChanged();
    }

    disable() {
        this._enabled = false;
        this._cancelPendingSample();
        this._untrackWindow();
        this._resetPanelStyle();

        if (this._settings && this._settingsChangedId) {
            this._settings.disconnect(this._settingsChangedId);
            this._settingsChangedId = null;
        }
        this._settings = null;

        if (this._focusId) {
            global.display.disconnect(this._focusId);
            this._focusId = null;
        }

        if (this._workspaceChangedId) {
            global.workspace_manager.disconnect(this._workspaceChangedId);
            this._workspaceChangedId = null;
        }

        if (this._overviewShowingId) {
            Main.overview.disconnect(this._overviewShowingId);
            this._overviewShowingId = null;
        }

        if (this._overviewHiddenId) {
            Main.overview.disconnect(this._overviewHiddenId);
            this._overviewHiddenId = null;
        }
    }

    _trackWindow(window) {
        if (this._trackedWindow === window) {
            return;
        }

        this._untrackWindow();

        if (!window) {
            return;
        }

        this._trackedWindow = window;
        this._positionChangedId = window.connect(
            'position-changed',
            () => this._scheduleSample(window, this._settings.get_int('animation-delay-ms'))
        );
        this._sizeChangedId = window.connect(
            'size-changed',
            () => this._scheduleSample(window, this._settings.get_int('animation-delay-ms'))
        );
    }

    _untrackWindow() {
        if (this._trackedWindow) {
            if (this._positionChangedId) {
                this._trackedWindow.disconnect(this._positionChangedId);
                this._positionChangedId = null;
            }

            if (this._sizeChangedId) {
                this._trackedWindow.disconnect(this._sizeChangedId);
                this._sizeChangedId = null;
            }

            this._trackedWindow = null;
        }
    }

    _onFocusChanged() {
        this._cancelPendingSample();

        if (Main.overview.visible) {
            this._untrackWindow();
            this._resetPanelStyle();
            return;
        }

        const window = global.display.focus_window;
        if (!window || window.get_window_type() !== Meta.WindowType.NORMAL) {
            this._untrackWindow();
            this._resetPanelStyle();
            return;
        }

        this._trackWindow(window);
        this._scheduleSample(window);
    }

    _scheduleSample(window, delay = null) {
        this._cancelPendingSample();

        if (Main.overview.visible || !this._shouldTintForWindow(window)) {
            this._resetPanelStyle();
            return;
        }

        const effectiveDelay = delay ?? this._settings.get_int('sample-delay-ms');

        this._sampleTimeoutId = GLib.timeout_add(
            GLib.PRIORITY_DEFAULT,
            effectiveDelay,
            () => {
                this._sampleTimeoutId = null;
                this._sampleWindowColor(window).catch(e => {
                    console.error(`[Chameleon Bar] Unexpected error: ${e.message}`);
                });
                return GLib.SOURCE_REMOVE;
            }
        );
    }

    _shouldTintForWindow(window) {
        if (!window || window.get_window_type() !== Meta.WindowType.NORMAL) {
            return false;
        }

        if (window.get_monitor() !== Main.layoutManager.primaryIndex) {
            return false;
        }

        if (window.is_fullscreen()) {
            return false;
        }

        if (!this._settings.get_boolean('only-touching-top')) {
            return true;
        }

        if (window.is_maximized()) {
            return true;
        }

        const monitor = Main.layoutManager.primaryMonitor;
        if (!monitor) {
            return false;
        }

        const rect = window.get_frame_rect();
        const panelBottom = monitor.y + Main.layoutManager.panelBox.height;
        return rect.y <= panelBottom + TOP_TOUCH_TOLERANCE;
    }

    _onOverviewShowing() {
        this._cancelPendingSample();
        this._resetPanelStyle();
    }

    _onOverviewHidden() {
        this._onFocusChanged();
    }

    _cancelPendingSample() {
        this._sampleSeq++;
        if (this._sampleTimeoutId) {
            GLib.Source.remove(this._sampleTimeoutId);
            this._sampleTimeoutId = null;
        }
    }

    async _sampleWindowColor(window) {
        const seq = this._sampleSeq;

        if (!this._shouldTintForWindow(window)) {
            this._resetPanelStyle();
            return;
        }

        const monitor = Main.layoutManager.primaryMonitor;
        const rect = window.get_frame_rect();
        if (!monitor || rect.width < 100 || rect.height < 40) {
            return;
        }

        const minX = monitor.x;
        const maxX = monitor.x + monitor.width - 1;
        const minY = monitor.y;
        const maxY = monitor.y + monitor.height - 1;

        const yOffset = this._settings.get_int('sample-y-offset');
        const y = Math.max(minY, Math.min(maxY, Math.round(rect.y + yOffset)));
        const screenshot = new Shell.Screenshot();
        const samples = [];

        try {
            for (const fraction of SAMPLE_X_FRACTIONS) {
                const rawX = Math.round(rect.x + rect.width * fraction);
                const x = Math.max(minX, Math.min(maxX, rawX));

                const result = await screenshot.pick_color(x, y);
                if (
                    !this._enabled ||
                    seq !== this._sampleSeq ||
                    Main.overview.visible ||
                    global.display.focus_window !== window
                ) {
                    return;
                }

                const color = Array.isArray(result) ? result[result.length - 1] : result;
                samples.push({
                    r: color.red,
                    g: color.green,
                    b: color.blue,
                });
            }
        } catch (e) {
            console.error(`[Chameleon Bar] Sampling failed: ${e.message}`);
            return;
        }

        const r = this._median(samples.map(s => s.r));
        const g = this._median(samples.map(s => s.g));
        const b = this._median(samples.map(s => s.b));
        this._applyPanelColor(r, g, b);
    }

    _applyPanelColor(r, g, b) {
        const threshold = this._settings.get_int('luminance-threshold');
        const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
        const isLight = luminance > threshold;

        Main.panel.add_style_class_name('chameleon-bar-active');
        Main.panel.set_style(
            `background-color: rgb(${r}, ${g}, ${b}) !important; ` +
            `background-image: none !important;`
        );

        if (isLight) {
            Main.panel.add_style_class_name('chameleon-bar-light');
            Main.panel.remove_style_class_name('chameleon-bar-dark');
        } else {
            Main.panel.add_style_class_name('chameleon-bar-dark');
            Main.panel.remove_style_class_name('chameleon-bar-light');
        }
    }

    _resetPanelStyle() {
        Main.panel.set_style(null);
        Main.panel.remove_style_class_name('chameleon-bar-active');
        Main.panel.remove_style_class_name('chameleon-bar-light');
        Main.panel.remove_style_class_name('chameleon-bar-dark');
    }

    _median(values) {
        const sorted = [...values].sort((a, b) => a - b);
        return sorted[Math.floor(sorted.length / 2)];
    }
}
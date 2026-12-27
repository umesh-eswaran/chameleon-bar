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
import Shell from 'gi://Shell';

import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

Gio._promisify(Shell.Screenshot.prototype, 'pick_color');

const SAMPLE_DELAY_MS = 200;
const SAMPLE_Y_OFFSET = 12;
const SAMPLE_X_FRACTIONS = [0.2, 0.35, 0.5, 0.65, 0.8];

export default class ChameleonBarExtension extends Extension {
    enable() {
        this._enabled = true;
        this._sampleTimeoutId = null;

        this._focusId = global.display.connect(
            'notify::focus-window',
            () => this._onFocusChanged()
        );

        this._overviewShowingId = Main.overview.connect(
            'showing',
            () => this._onOverviewShowing()
        );

        this._overviewHidingId = Main.overview.connect(
            'hiding',
            () => this._onOverviewHiding()
        );

        this._onFocusChanged();
    }

    disable() {
        this._enabled = false;
        this._cancelPendingSample();

        if (this._focusId) {
            global.display.disconnect(this._focusId);
            this._focusId = null;
        }

        if (this._overviewShowingId) {
            Main.overview.disconnect(this._overviewShowingId);
            this._overviewShowingId = null;
        }

        if (this._overviewHidingId) {
            Main.overview.disconnect(this._overviewHidingId);
            this._overviewHidingId = null;
        }
    }

    _onFocusChanged() {
        this._cancelPendingSample();

        const window = global.display.focus_window;
        if (!window) {
            console.log('[Chameleon Bar] No active window');
            return;
        }

        if (window.get_monitor() !== Main.layoutManager.primaryIndex) {
            return;
        }

        this._sampleTimeoutId = GLib.timeout_add(
            GLib.PRIORITY_DEFAULT,
            SAMPLE_DELAY_MS,
            () => {
                this._sampleTimeoutId = null;
                this._sampleWindowColor(window);
                return GLib.SOURCE_REMOVE;
            }
        );
    }

    _onOverviewShowing() {
        this._cancelPendingSample();
        console.log('[Chameleon Bar] Overview opened');
    }

    _onOverviewHiding() {
        console.log('[Chameleon Bar] Overview closed');
        this._onFocusChanged();
    }

    _cancelPendingSample() {
        if (this._sampleTimeoutId) {
            GLib.Source.remove(this._sampleTimeoutId);
            this._sampleTimeoutId = null;
        }
    }

    async _sampleWindowColor(window) {
        const rect = window.get_frame_rect();
        if (rect.width < 100 || rect.height < 40) {
            return;
        }

        const y = Math.round(rect.y + SAMPLE_Y_OFFSET);
        const screenshot = new Shell.Screenshot();
        const samples = [];

        try {
            for (const fraction of SAMPLE_X_FRACTIONS) {
                const x = Math.round(rect.x + rect.width * fraction);
                const result = await screenshot.pick_color(x, y);
                const color = Array.isArray(result) ? result[result.length - 1] : result;

                if (!this._enabled || global.display.focus_window !== window) {
                    return;
                }

                const r = typeof color.get_red_byte === 'function' ? color.get_red_byte() : color.red;
                const g = typeof color.get_green_byte === 'function' ? color.get_green_byte() : color.green;
                const b = typeof color.get_blue_byte === 'function' ? color.get_blue_byte() : color.blue;
                console.log('[Chameleon Bar] raw:', result, Object.getOwnPropertyNames(Object.getPrototypeOf(color)));
                samples.push({ r, g, b });
            }
        } catch (e) {
            console.error(`[Chameleon Bar] Sampling failed: ${e.message}`);
            return;
        }

        const r = this._median(samples.map(s => s.r));
        const g = this._median(samples.map(s => s.g));
        const b = this._median(samples.map(s => s.b));

        console.log(
            `[Chameleon Bar] ${window.get_wm_class()} -> rgb(${r}, ${g}, ${b})`
        );
    }

    _median(values) {
        const sorted = [...values].sort((a, b) => a - b);
        return sorted[Math.floor(sorted.length / 2)];
    }
}
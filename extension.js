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
import { Extension } from "resource:///org/gnome/shell/extensions/extension.js";
import * as Main from "resource:///org/gnome/shell/ui/main.js";

export default class PlainExampleExtension extends Extension {
  enable() {
    this._focusId = global.display.connect("notify::focus-window", () =>
      this._onFocusChanged(),
    );

    this._overviewShowingId = Main.overview.connect("showing", () =>
      this._onOverviewShowing(),
    );

    this._overviewHidingId = Main.overview.connect("hiding", () =>
      this._onOverviewHiding(),
    );
  }

  disable() {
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
    const window = global.display.focus_window;

    if (!window) {
      console.log("[Chameleon-bar] No window is focused");
      return;
    }

    const wmClass = window.get_wm_class();
    const title = window.get_title();
    const rect = window.get_frame_rect();
    const isPrimary = window.get_monitor() === Main.layoutManager.primaryIndex;
    console.log(
      `[Chameleon Bar] Focus -> ${wmClass} ("${title}") | ` +
        `x:${rect.x}, y:${rect.y}, w:${rect.width}, h:${rect.height} | ` +
        `primary:${isPrimary}`,
    );
  }

  _onOverviewShowing() {
    console.log("[Chameleon Bar] Overview opened");
  }

  _onOverviewHiding() {
    console.log("[Chameleon Bar] Overview closed");
    this._onFocusChanged();
  }
}

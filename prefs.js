import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import { ExtensionPreferences } from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class ChameleonBarPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        const page = new Adw.PreferencesPage({
            title: 'General',
            icon_name: 'preferences-system-symbolic',
        });
        window.add(page);

        // Behavior Group
        const behaviorGroup = new Adw.PreferencesGroup({
            title: 'Behavior',
            description: 'Control when the top bar adapts to the active window.',
        });
        page.add(behaviorGroup);

        const touchingRow = new Adw.SwitchRow({
            title: 'Only Tint for Maximized / Touching Windows',
            subtitle: 'Reset the top bar when the focused window is floating away from the panel.',
        });
        behaviorGroup.add(touchingRow);
        settings.bind(
            'only-touching-top',
            touchingRow,
            'active',
            Gio.SettingsBindFlags.DEFAULT
        );

        // Sampling & Timing Group
        const samplingGroup = new Adw.PreferencesGroup({
            title: 'Sampling & Timing',
            description: 'Tune color detection and animation delays.',
        });
        page.add(samplingGroup);

        const sampleDelayRow = new Adw.SpinRow({
            title: 'Focus Sample Delay (ms)',
            subtitle: 'Wait time after switching focus before sampling.',
            adjustment: new Gtk.Adjustment({
                lower: 50,
                upper: 1000,
                step_increment: 25,
            }),
        });
        samplingGroup.add(sampleDelayRow);
        settings.bind(
            'sample-delay-ms',
            sampleDelayRow,
            'value',
            Gio.SettingsBindFlags.DEFAULT
        );

        const animationDelayRow = new Adw.SpinRow({
            title: 'Maximize / Resize Delay (ms)',
            subtitle: 'Wait time after moving, resizing, or maximizing a window.',
            adjustment: new Gtk.Adjustment({
                lower: 100,
                upper: 1500,
                step_increment: 50,
            }),
        });
        samplingGroup.add(animationDelayRow);
        settings.bind(
            'animation-delay-ms',
            animationDelayRow,
            'value',
            Gio.SettingsBindFlags.DEFAULT
        );

        const yOffsetRow = new Adw.SpinRow({
            title: 'Header Bar Y-Offset (px)',
            subtitle: 'Distance below the window top edge where colors are sampled.',
            adjustment: new Gtk.Adjustment({
                lower: 6,
                upper: 60,
                step_increment: 2,
            }),
        });
        samplingGroup.add(yOffsetRow);
        settings.bind(
            'sample-y-offset',
            yOffsetRow,
            'value',
            Gio.SettingsBindFlags.DEFAULT
        );

        // Contrast Group
        const contrastGroup = new Adw.PreferencesGroup({
            title: 'Contrast',
            description: 'Adjust when panel text switches between light and dark.',
        });
        page.add(contrastGroup);

        const luminanceRow = new Adw.SpinRow({
            title: 'Luminance Threshold',
            subtitle: 'Higher values keep white text longer; lower values switch to dark text sooner.',
            adjustment: new Gtk.Adjustment({
                lower: 80,
                upper: 220,
                step_increment: 5,
            }),
        });
        contrastGroup.add(luminanceRow);
        settings.bind(
            'luminance-threshold',
            luminanceRow,
            'value',
            Gio.SettingsBindFlags.DEFAULT
        );
    }
}
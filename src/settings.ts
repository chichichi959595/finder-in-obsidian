import FinderPlugin from './main';
import { App, PluginSettingTab, Setting } from 'obsidian';
import { Language, setLanguage, t } from 'utils/i18n';

export interface FinderSettings {
    language: Language;
    hiddenFolders: string[];
}

export const DEFAULT_SETTINGS: FinderSettings = {
    language: 'zh-TW',
    hiddenFolders: [],
};

export class FinderSettingsTab extends PluginSettingTab {
    plugin: FinderPlugin;

    constructor(app: App, plugin: FinderPlugin) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display(): void {
        const { containerEl } = this;
        containerEl.empty();

        new Setting(containerEl).setName('語言 / Language').addDropdown((dropdown) => {
            dropdown
                .addOption('zh-TW', '繁體中文')
                .addOption('en', 'English')
                .setValue(this.plugin.settings.language)
                .onChange(async (value: Language) => {
                    this.plugin.settings.language = value;
                    setLanguage(value);
                    await this.plugin.saveSettings();
                    this.plugin.refreshLanguage();
                    this.display();
                });
        });

        new Setting(containerEl)
            .setName(t('Hidden Folders'))
            .setDesc(t('To hide a folder and the files in it, right-click the folder in the Finder tab and choose "Hide Folder".'));

        for (const path of this.plugin.settings.hiddenFolders) {
            new Setting(containerEl).setName(path).addButton((button) =>
                button.setButtonText(t('Unhide')).onClick(async () => {
                    await this.plugin.setHiddenFolders(this.plugin.settings.hiddenFolders.filter((p) => p !== path));
                    this.display();
                })
            );
        }
    }
}

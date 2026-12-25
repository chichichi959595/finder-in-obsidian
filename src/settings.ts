import FinderPlugin from './main';
import { App, PluginSettingTab, SettingDefinitionItem } from 'obsidian';
import { Language, setLanguage, t } from 'utils/i18n';
import { runAction } from 'utils/Utils';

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

    getSettingDefinitions(): SettingDefinitionItem[] {
        return [
            {
                name: '語言 / Language',
                control: { type: 'dropdown', key: 'language', options: { 'zh-TW': '繁體中文', en: 'English' } },
            },
            {
                type: 'list',
                id: 'hidden-folders',
                heading: t('Hidden Folders'),
                emptyState: t('To hide a folder and the files in it, right-click the folder in the Finder tab and choose "Hide Folder".'),
                items: this.plugin.settings.hiddenFolders.map((path) => ({ name: path })),
                // Only takes the folder off this list, which shows it again
                onDelete: (index) => runAction(this.unhideFolder(index)),
            },
        ];
    }

    async setControlValue(key: string, value: unknown): Promise<void> {
        await super.setControlValue(key, value);
        if (key !== 'language') return;
        setLanguage(this.plugin.settings.language);
        this.plugin.refreshLanguage();
        this.update();
    }

    private async unhideFolder(index: number) {
        await this.plugin.setHiddenFolders(this.plugin.settings.hiddenFolders.filter((_path, i) => i !== index));
        this.update();
    }
}

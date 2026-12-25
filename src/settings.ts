import FinderPlugin from './main';
import { App, PluginSettingTab, SettingDefinitionItem, SettingDefinitionRender, setIcon } from 'obsidian';
import { Language, setLanguage, t } from 'utils/i18n';
import { runAction } from 'utils/Utils';

const REPO_URL = 'https://github.com/chichichi959595/finder-in-obsidian';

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
            {
                type: 'group',
                id: 'github',
                heading: 'GitHub',
                items: [
                    this.linkItem(t('Like this plugin? Give it a star'), t('Star on GitHub'), 'star', REPO_URL),
                    this.linkItem(t('Found a bug or have an idea?'), t('Open an issue'), 'circle-dot', `${REPO_URL}/issues`),
                ],
            },
        ];
    }

    private linkItem(name: string, label: string, icon: string, url: string): SettingDefinitionRender {
        return {
            name,
            render: (setting) => {
                setting.addButton((button) => {
                    button.setButtonText(label).onClick(() => window.open(url));
                    // setIcon() of the button would replace its text
                    const iconEl = createSpan({ cls: 'finder-tab-link-icon' });
                    setIcon(iconEl, icon);
                    button.buttonEl.prepend(iconEl);
                });
            },
        };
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

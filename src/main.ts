import { Plugin, TAbstractFile, TFolder } from 'obsidian';
import { FinderView, FINDER_VIEW_TYPE } from './FinderView';
import { DEFAULT_SETTINGS, FinderSettings, FinderSettingsTab } from './settings';
import { setLanguage, t } from 'utils/i18n';
import { runAction } from 'utils/Utils';

export default class FinderPlugin extends Plugin {
    settings: FinderSettings;
    private ribbonIconEl: HTMLElement | undefined = undefined;

    async onload() {
        this.settings = { ...DEFAULT_SETTINGS, ...((await this.loadData()) as Partial<FinderSettings> | null) };
        setLanguage(this.settings.language);
        this.addSettingTab(new FinderSettingsTab(this.app, this));

        this.registerView(FINDER_VIEW_TYPE, (leaf) => new FinderView(leaf, this));
        this.addOpenActions();

        this.registerEvent(this.app.vault.on('rename', (file, oldPath) => this.updateHiddenFolders(file, oldPath, file.path)));
        this.registerEvent(this.app.vault.on('delete', (file) => this.updateHiddenFolders(file, file.path, null)));
    }

    // Called again when the language changes: a command added under the same id replaces the previous one
    private addOpenActions() {
        this.addCommand({ id: 'open', name: t('Open Finder Tab'), callback: this.openFinderTab });
        this.ribbonIconEl?.remove();
        this.ribbonIconEl = this.addRibbonIcon('folder-tree', t('Open Finder Tab'), this.openFinderTab);
    }

    openFinderTab = () => runAction(this.openTab());

    private async openTab() {
        const leaf = this.app.workspace.getLeaf('tab');
        await leaf.setViewState({ type: FINDER_VIEW_TYPE, active: true });
        await this.app.workspace.revealLeaf(leaf);
    }

    refreshFinderTabs() {
        this.app.workspace.getLeavesOfType(FINDER_VIEW_TYPE).forEach((leaf) => {
            // Tabs that were not shown yet since the start have no view
            if (leaf.view instanceof FinderView) leaf.view.render();
        });
    }

    refreshLanguage() {
        this.addOpenActions();
        this.refreshFinderTabs();
    }

    async saveSettings() {
        await this.saveData(this.settings);
    }

    async setHiddenFolders(folderPaths: string[]) {
        this.settings.hiddenFolders = folderPaths;
        await this.saveSettings();
        this.refreshFinderTabs();
    }

    // A hidden folder stays hidden when it (or a parent) is renamed, and is forgotten when deleted
    private updateHiddenFolders(folder: TAbstractFile, from: string, to: string | null) {
        if (!(folder instanceof TFolder)) return;
        const isAffected = (path: string) => path === from || path.startsWith(from + '/');
        const { hiddenFolders } = this.settings;
        if (!hiddenFolders.some(isAffected)) return;
        const newHiddenFolders =
            to === null
                ? hiddenFolders.filter((path) => !isAffected(path))
                : hiddenFolders.map((path) => (isAffected(path) ? to + path.slice(from.length) : path));
        runAction(this.setHiddenFolders(newHiddenFolders));
    }
}

import { App, TFile, TFolder } from 'obsidian';
import FinderPlugin from 'main';

// Hidden folders take their subfolders and files with them
export const isHiddenFolder = (path: string, plugin: FinderPlugin): boolean =>
    plugin.settings.hiddenFolders.some((hidden) => path === hidden || path.startsWith(hidden + '/'));

export const internalPluginLoaded = (pluginName: string, app: App) => {
    // @ts-ignore
    return app.internalPlugins.plugins[pluginName]?._loaded;
};

export const openFileInNewTab = (app: App, file: TFile) => app.workspace.getLeaf('tab').openFile(file, { active: true });
export const openFileToRight = (app: App, file: TFile) => app.workspace.getLeaf('split', 'vertical').openFile(file, { active: true });

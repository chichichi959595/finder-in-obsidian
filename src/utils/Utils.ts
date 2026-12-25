import { App, Notice, TFile } from 'obsidian';
import FinderPlugin from 'main';

// Hidden folders take their subfolders and files with them
export const isHiddenFolder = (path: string, plugin: FinderPlugin): boolean =>
    plugin.settings.hiddenFolders.some((hidden) => path === hidden || path.startsWith(hidden + '/'));

export const internalPluginLoaded = (pluginName: string, app: App): boolean => Boolean(app.internalPlugins?.plugins[pluginName]?._loaded);

export const getErrorMessage = (err: unknown): string => (err instanceof Error ? err.message : JSON.stringify(err));

// For actions nobody waits for: a failure is shown instead of getting lost
export const runAction = (action: Promise<unknown>) => {
    action.catch((err: unknown) => {
        console.error(err);
        new Notice(getErrorMessage(err));
    });
};

export const openFileInNewTab = (app: App, file: TFile) => runAction(app.workspace.getLeaf('tab').openFile(file, { active: true }));
export const openFileToRight = (app: App, file: TFile) => runAction(app.workspace.getLeaf('split', 'vertical').openFile(file, { active: true }));

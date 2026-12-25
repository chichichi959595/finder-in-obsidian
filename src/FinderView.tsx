import { ItemView, TAbstractFile, TFile, TFolder, ViewStateResult, WorkspaceLeaf, debounce } from 'obsidian';
import React from 'react';
import { Root, createRoot } from 'react-dom/client';
import FinderPlugin from './main';
import { Finder } from 'Finder';
import { openFileInNewTab } from 'utils/Utils';

// A constant, because Obsidian already asks for the type while the view is constructed
export const FINDER_VIEW_TYPE = 'finder-in-obsidian';

const SORT_COLUMNS = ['name', 'mtime', 'size', 'kind'] as const;
export type FinderSortColumn = typeof SORT_COLUMNS[number];

// Saved with the workspace, so every tab keeps its own open folders and sorting
export type FinderState = {
    openFolders: string[];
    sortBy: FinderSortColumn;
    sortDescending: boolean;
};

/** A tab in the main area with all folders and files in one tree, like the list view of the macOS Finder */
export class FinderView extends ItemView {
    // Keeps Obsidian from opening a note in place of this tab
    navigation = false;

    private plugin: FinderPlugin;
    private root: Root | null = null;
    private finderState: FinderState = { openFolders: [], sortBy: 'name', sortDescending: false };
    private selectedPath: string | null = null;

    constructor(leaf: WorkspaceLeaf, plugin: FinderPlugin) {
        super(leaf);
        this.plugin = plugin;
    }

    getViewType(): string {
        return FINDER_VIEW_TYPE;
    }

    getDisplayText(): string {
        return 'Finder';
    }

    getIcon(): string {
        return 'folder-tree';
    }

    getState(): Record<string, unknown> {
        return { ...super.getState(), ...this.finderState };
    }

    async setState(state: unknown, result: ViewStateResult): Promise<void> {
        await super.setState(state, result);
        // Comes from a file, so nothing in it is certain
        const saved = (state ?? {}) as Partial<FinderState>;
        this.finderState = {
            openFolders: Array.isArray(saved.openFolders) ? saved.openFolders : this.finderState.openFolders,
            sortBy: SORT_COLUMNS.includes(saved.sortBy) ? saved.sortBy : this.finderState.sortBy,
            sortDescending: typeof saved.sortDescending === 'boolean' ? saved.sortDescending : this.finderState.sortDescending,
        };
        this.render();
    }

    async onOpen(): Promise<void> {
        this.root = createRoot(this.contentEl);
        this.render();

        // Moving a folder fires one event per file in it
        const renderSoon = debounce(() => this.render(), 50);
        const { vault } = this.app;
        this.registerEvent(vault.on('create', renderSoon));
        this.registerEvent(vault.on('modify', renderSoon));
        this.registerEvent(
            vault.on('rename', (file, oldPath) => {
                this.replacePath(oldPath, file.path);
                renderSoon();
            })
        );
        this.registerEvent(
            vault.on('delete', (file) => {
                this.replacePath(file.path, null);
                renderSoon();
            })
        );
    }

    async onClose(): Promise<void> {
        this.root?.unmount();
        this.root = null;
    }

    // Open folders and the selection follow a renamed or moved item, and are forgotten when it is deleted
    private replacePath(from: string, to: string | null) {
        const replace = (path: string) => {
            if (path !== from && !path.startsWith(from + '/')) return path;
            return to === null ? null : to + path.slice(from.length);
        };
        if (this.selectedPath) this.selectedPath = replace(this.selectedPath);
        const openFolders = this.finderState.openFolders.map(replace).filter((path) => path !== null);
        if (openFolders.join('\n') !== this.finderState.openFolders.join('\n')) this.update({ openFolders });
    }

    private update = (changes: Partial<FinderState>) => {
        this.finderState = { ...this.finderState, ...changes };
        this.app.workspace.requestSaveLayout();
        this.render();
    };

    private select = (item: TAbstractFile | null) => {
        this.selectedPath = item ? item.path : null;
        this.render();
    };

    private setFolderOpen = (folder: TFolder, open: boolean) => {
        const others = this.finderState.openFolders.filter((path) => path !== folder.path);
        this.update({ openFolders: open ? [...others, folder.path] : others });
    };

    // Never replaces this tab: goes to the tab that already shows the file, or opens a new one
    private openFile = (file: TFile) => {
        let openLeaf: WorkspaceLeaf | null = null;
        this.app.workspace.iterateRootLeaves((leaf) => {
            if (leaf.getViewState().state?.file === file.path) openLeaf = leaf;
        });
        if (openLeaf) this.app.workspace.setActiveLeaf(openLeaf, { focus: true });
        else openFileInNewTab(this.app, file);
    };

    // Public, because the plugin redraws the tabs when the language changes
    render() {
        this.root?.render(
            <Finder
                plugin={this.plugin}
                state={this.finderState}
                selectedPath={this.selectedPath}
                onChange={this.update}
                onSelect={this.select}
                onSetFolderOpen={this.setFolderOpen}
                onOpenFile={this.openFile}
            />
        );
    }
}

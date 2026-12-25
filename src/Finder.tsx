import { t, getLanguage } from 'utils/i18n';
import React, { useEffect, useRef, useState } from 'react';
import { Menu, TAbstractFile, TFile, TFolder } from 'obsidian';
import FinderPlugin from 'main';
import { FinderSortColumn, FinderState } from 'FinderView';
import { VaultChangeModal } from 'modals';
import * as FileActions from 'fileActions';
import * as FolderActions from 'folderActions';
import * as Icons from 'utils/icons';
import * as Util from 'utils/Utils';

interface FinderProps {
    plugin: FinderPlugin;
    state: FinderState;
    selectedPath: string | null;
    onChange: (changes: Partial<FinderState>) => void;
    onSelect: (item: TAbstractFile | null) => void;
    onSetFolderOpen: (folder: TFolder, open: boolean) => void;
    onOpenFile: (file: TFile) => void;
}

type Row = { item: TAbstractFile; depth: number };

const getKind = (file: TFile) => (file.extension === 'md' ? t('Note') : t('{extension} file', { extension: file.extension.toUpperCase() }));

// Decimal units, like the Finder
const formatSize = (bytes: number) => {
    const units = ['B', 'KB', 'MB', 'GB'];
    let unit = 0;
    let size = bytes;
    while (size >= 1000 && unit < units.length - 1) {
        size /= 1000;
        unit++;
    }
    return `${unit < 2 ? Math.round(size) : size.toFixed(1)} ${units[unit]}`;
};

const compareNames = (a: TAbstractFile, b: TAbstractFile) => FileActions.fileNameCollator.compare(a.name, b.name);

const compareFiles: { [column in FinderSortColumn]: (a: TFile, b: TFile) => number } = {
    name: compareNames,
    mtime: (a, b) => a.stat.mtime - b.stat.mtime,
    size: (a, b) => a.stat.size - b.stat.size,
    kind: (a, b) => getKind(a).localeCompare(getKind(b)),
};

// The visible rows from top to bottom: only open folders are walked, so closed ones cost nothing
const getRows = (plugin: FinderPlugin, state: FinderState): Row[] => {
    const openFolders = new Set(state.openFolders);
    const direction = state.sortDescending ? -1 : 1;
    const rows: Row[] = [];
    const addChildren = (parent: TFolder, depth: number) => {
        const folders = parent.children.filter((child): child is TFolder => child instanceof TFolder && !Util.isHiddenFolder(child.path, plugin));
        const files = parent.children.filter((child): child is TFile => child instanceof TFile);
        // Folders come first, and have no other column to sort by than their name
        folders.sort((a, b) => (state.sortBy === 'name' ? direction : 1) * compareNames(a, b));
        files.sort((a, b) => direction * compareFiles[state.sortBy](a, b) || compareNames(a, b));
        for (const folder of folders) {
            rows.push({ item: folder, depth });
            if (openFolders.has(folder.path)) addChildren(folder, depth + 1);
        }
        for (const file of files) rows.push({ item: file, depth });
    };
    addChildren(plugin.app.vault.getRoot(), 0);
    return rows;
};

export function Finder(props: FinderProps) {
    const { plugin, state, selectedPath, onChange, onSelect, onSetFolderOpen, onOpenFile } = props;
    const finderRef = useRef<HTMLDivElement>(null);
    // The folder that would receive the dragged items
    const [dropPath, setDropPath] = useState<string | null>(null);

    const rows = getRows(plugin, state);
    const isOpen = (folder: TFolder) => state.openFolders.includes(folder.path);
    const dateFormat = new Intl.DateTimeFormat(getLanguage(), { dateStyle: 'medium', timeStyle: 'short' });

    // Keyboard selection stays in view. 'nearest' does not move anything for a row that is already visible
    useEffect(() => {
        finderRef.current?.querySelector('.finder-tab-row.is-selected')?.scrollIntoView({ block: 'nearest' });
    }, [selectedPath]);

    const columns: { id: FinderSortColumn; title: string }[] = [
        { id: 'name', title: t('Name') },
        { id: 'mtime', title: t('Date Modified') },
        { id: 'size', title: t('Size') },
        { id: 'kind', title: t('Kind') },
    ];

    const sortBy = (column: FinderSortColumn) => {
        if (column === state.sortBy) onChange({ sortDescending: !state.sortDescending });
        // Newest and biggest first
        else onChange({ sortBy: column, sortDescending: column === 'mtime' || column === 'size' });
    };

    const handleClick = (e: React.MouseEvent, item: TAbstractFile) => {
        finderRef.current?.focus({ preventScroll: true });
        onSelect(item);
        if (item instanceof TFolder) {
            // The second click of a double click would close the folder again
            if (e.detail < 2) onSetFolderOpen(item, !isOpen(item));
        } else if (item instanceof TFile && (e.metaKey || e.ctrlKey)) {
            onOpenFile(item);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || rows.length === 0) return;
        const index = rows.findIndex((row) => row.item.path === selectedPath);
        const item = rows[index]?.item;
        const selectRow = (newIndex: number) => onSelect(rows[Math.max(0, Math.min(rows.length - 1, newIndex))].item);

        if (e.key === 'ArrowDown') {
            selectRow(index + 1);
        } else if (e.key === 'ArrowUp') {
            selectRow(index === -1 ? rows.length - 1 : index - 1);
        } else if (e.key === 'ArrowRight' && item instanceof TFolder) {
            onSetFolderOpen(item, true);
        } else if (e.key === 'ArrowLeft' && item) {
            if (item instanceof TFolder && isOpen(item)) onSetFolderOpen(item, false);
            else if (item.parent && !item.parent.isRoot()) onSelect(item.parent);
        } else if (e.key === 'Enter' && item) {
            if (item instanceof TFolder) onSetFolderOpen(item, !isOpen(item));
            else if (item instanceof TFile) onOpenFile(item);
        } else {
            return;
        }
        e.preventDefault();
    };

    const handleContextMenu = (e: React.MouseEvent, item: TAbstractFile) => {
        e.preventDefault();
        e.stopPropagation();
        onSelect(item);
        if (item instanceof TFile) {
            FileActions.triggerContextMenu({ file: item, e, plugin });
        } else if (item instanceof TFolder) {
            const menu = new Menu();
            FolderActions.addFolderMenuItems({ menu, folder: item, plugin, onCreateInside: () => onSetFolderOpen(item, true) });
            plugin.app.workspace.trigger('file-menu', menu, item, 'file-explorer');
            menu.showAtPosition({ x: e.pageX, y: e.pageY });
        }
    };

    // Right click next to the rows
    const handleRootContextMenu = (e: React.MouseEvent) => {
        e.preventDefault();
        const root = plugin.app.vault.getRoot();
        const menu = new Menu();
        menu.addItem((menuItem) =>
            menuItem
                .setTitle(t('New File'))
                .setIcon('document')
                .onClick(() => new VaultChangeModal(plugin, root, 'create note').open())
        );
        menu.addItem((menuItem) =>
            menuItem
                .setTitle(t('New Folder'))
                .setIcon('folder')
                .onClick(() => new VaultChangeModal(plugin, root, 'create folder').open())
        );
        menu.addItem((menuItem) =>
            menuItem
                .setTitle(t('Collapse Folders'))
                .setIcon('chevrons-down-up')
                .onClick(() => onChange({ openFolders: [] }))
        );
        menu.showAtPosition({ x: e.pageX, y: e.pageY });
    };

    // Dropping on a file means dropping into the folder it is in
    const getDropProps = (folder: TFolder) => ({
        onDragOver: (e: React.DragEvent) => {
            e.preventDefault();
            e.stopPropagation();
            setDropPath(folder.path);
        },
        onDrop: async (e: React.DragEvent) => {
            e.preventDefault();
            e.stopPropagation();
            setDropPath(null);
            await FolderActions.moveDroppedItems({ e, targetFolder: folder, plugin });
        },
    });

    return (
        <div
            ref={finderRef}
            className={'finder-tab' + (dropPath === '/' ? ' is-drop-target' : '')}
            tabIndex={0}
            role="treegrid"
            onKeyDown={handleKeyDown}
            onContextMenu={handleRootContextMenu}
            onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setDropPath(null);
            }}
            onDragEnd={() => setDropPath(null)}
            {...getDropProps(plugin.app.vault.getRoot())}>
            <div className="finder-tab-header" role="row">
                {columns.map((column) => (
                    <div
                        key={column.id}
                        className={`finder-tab-cell finder-tab-${column.id}` + (state.sortBy === column.id ? ' is-sorted' : '')}
                        role="columnheader"
                        aria-sort={state.sortBy !== column.id ? 'none' : state.sortDescending ? 'descending' : 'ascending'}
                        onClick={() => sortBy(column.id)}>
                        {column.title}
                        {state.sortBy === column.id && (
                            <Icons.MdChevronRight className={'finder-tab-sort-arrow' + (state.sortDescending ? ' is-descending' : '')} size={14} />
                        )}
                    </div>
                ))}
            </div>
            {rows.map(({ item, depth }) => {
                const file = item instanceof TFile ? item : null;
                const folder = item instanceof TFolder ? item : null;
                const Icon = file ? FileActions.getFileIcon(file) : Icons.MdFolder;
                return (
                    <div
                        key={item.path}
                        className={
                            'finder-tab-row' +
                            (folder ? ' is-folder' : '') +
                            (item.path === selectedPath ? ' is-selected' : '') +
                            (item.path === dropPath ? ' is-drop-target' : '')
                        }
                        role="row"
                        aria-level={depth + 1}
                        aria-expanded={folder ? isOpen(folder) : undefined}
                        aria-selected={item.path === selectedPath}
                        data-path={item.path}
                        draggable
                        onDragStart={(e) =>
                            file
                                ? FileActions.fileDragStarted({ e, file, plugin })
                                : FolderActions.folderDragStarted({ e, folder, plugin })
                        }
                        {...getDropProps(folder || item.parent)}
                        onClick={(e) => handleClick(e, item)}
                        onDoubleClick={(e) => file && !e.metaKey && !e.ctrlKey && onOpenFile(file)}
                        onAuxClick={(e) => file && e.button === 1 && onOpenFile(file)}
                        onContextMenu={(e) => handleContextMenu(e, item)}>
                        <div className="finder-tab-cell finder-tab-name" role="gridcell" style={{ paddingLeft: 6 + depth * 18 }}>
                            <span className="finder-tab-arrow">
                                {folder && <Icons.MdChevronRight className={isOpen(folder) ? 'is-open' : ''} size={18} />}
                            </span>
                            <Icon className="finder-tab-icon" size={17} />
                            <span className="finder-tab-text">{file && file.extension === 'md' ? file.basename : item.name}</span>
                        </div>
                        <div className="finder-tab-cell finder-tab-mtime" role="gridcell">
                            {file ? dateFormat.format(file.stat.mtime) : '--'}
                        </div>
                        <div className="finder-tab-cell finder-tab-size" role="gridcell">
                            {file ? formatSize(file.stat.size) : '--'}
                        </div>
                        <div className="finder-tab-cell finder-tab-kind" role="gridcell">
                            {file ? getKind(file) : t('Folder')}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

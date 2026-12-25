import { t } from 'utils/i18n';
import React from 'react';
import { TFolder, Menu, Notice, normalizePath } from 'obsidian';
import FinderPlugin from 'main';
import * as Util from 'utils/Utils';
import { VaultChangeModal, MoveSuggestionModal, ConfirmationModal } from 'modals';

// --> Drop: moves the dragged files or folder into the target folder
export const moveDroppedItems = async (params: { e: React.DragEvent; targetFolder: TFolder; plugin: FinderPlugin }) => {
    const { e, targetFolder, plugin } = params;
    let data = e.dataTransfer.getData('application/json');
    if (data !== '') {
        try {
            let dataJson = JSON.parse(data);

            // File Drop
            if (dataJson['filePath']) {
                const file = plugin.app.vault.getAbstractFileByPath(dataJson['filePath']);
                if (file) {
                    const targetPath = normalizePath(targetFolder.isRoot() ? file.name : `${targetFolder.path}/${file.name}`);
                    if (file.path === targetPath) {
                        // Dropped into the folder where it already is
                    } else if (plugin.app.vault.getAbstractFileByPath(targetPath)) {
                        new Notice(t('File "{name}" already exists in the destination folder', { name: file.name }));
                    } else {
                        try {
                            await plugin.app.fileManager.renameFile(file, targetPath);
                        } catch (err) {
                            console.error('Failed to move file', err);
                            new Notice(t('Failed to move file "{name}": {error}', { name: file.name, error: err.message || err }));
                        }
                    }
                } else {
                    new Notice(t('Could not find file: {path}', { path: dataJson['filePath'] }));
                }
            }
            // Folder Drop
            else if (dataJson['folderPath']) {
                const folderPath = dataJson.folderPath;
                let folder = plugin.app.vault.getAbstractFileByPath(folderPath);
                if (folder && folder instanceof TFolder) {
                    const isSelfOrChild = targetFolder.path === folder.path || targetFolder.path.startsWith(folder.path + '/');
                    if (isSelfOrChild) {
                        new Notice(t('You can\'t move a folder under itself or its child'));
                    } else {
                        const targetPath = normalizePath(targetFolder.isRoot() ? folder.name : `${targetFolder.path}/${folder.name}`);
                        if (folder.path === targetPath) {
                            // Dropped into parent where it already is
                        } else if (plugin.app.vault.getAbstractFileByPath(targetPath)) {
                            new Notice(t('Folder "{name}" already exists in the destination folder', { name: folder.name }));
                        } else {
                            try {
                                await plugin.app.fileManager.renameFile(folder, targetPath);
                            } catch (err) {
                                console.error('Failed to move folder', err);
                                new Notice(t('Failed to move folder "{name}": {error}', { name: folder.name, error: err.message || err }));
                            }
                        }
                    }
                } else {
                    new Notice(t('Could not find the folder'));
                }
            }
        } catch (err) {
            console.error('Error parsing drag and drop data', err);
        }
    }
};

// --> Dragging for Folder
export const folderDragStarted = (params: { e: React.DragEvent; folder: TFolder; plugin: FinderPlugin }) => {
    const { e, folder, plugin } = params;
    e.stopPropagation();
    e.dataTransfer.setData('application/json', JSON.stringify({ folderPath: folder.path }));

    let dragManager = (plugin.app as any).dragManager;
    if (dragManager) {
        try {
            if (typeof dragManager.dragFolder === 'function') {
                const dragData = dragManager.dragFolder(e.nativeEvent, folder);
                dragManager.onDragStart(e.nativeEvent, dragData);
            }
        } catch (err) {
            console.warn('Obsidian dragManager error:', err);
        }
    }
};

// --> Context menu items of a folder
export const addFolderMenuItems = (params: {
    menu: Menu;
    folder: TFolder;
    plugin: FinderPlugin;
    // Before a note or folder is created in the folder
    onCreateInside?: () => void;
}) => {
    const { menu, folder, plugin, onCreateInside } = params;

    // CRUD Items
    menu.addItem((menuItem) => {
        menuItem
            .setTitle(t('New Folder'))
            .setIcon('folder')
            .onClick((ev: MouseEvent) => {
                onCreateInside?.();
                let vaultChangeModal = new VaultChangeModal(plugin, folder, 'create folder');
                vaultChangeModal.open();
            });
    });

    menu.addItem((menuItem) => {
        menuItem
            .setTitle(t('Delete'))
            .setIcon('trash')
            .onClick((ev: MouseEvent) => {
                let confirmationModal = new ConfirmationModal(
                    plugin,
                    t('Are you sure you want to delete folder "{name}" and all folders & files under it?', { name: folder.name }),
                    () => {
                        plugin.app.vault.trash(folder, false);
                    }
                );
                confirmationModal.open();
            });
    });

    menu.addItem((menuItem) => {
        menuItem
            .setTitle(t('Rename'))
            .setIcon('pencil')
            .onClick((ev: MouseEvent) => {
                let vaultChangeModal = new VaultChangeModal(plugin, folder, 'rename');
                vaultChangeModal.open();
            });
    });

    menu.addItem((menuItem) => {
        menuItem
            .setTitle(t('New File'))
            .setIcon('document')
            .onClick((ev: MouseEvent) => {
                onCreateInside?.();
                new VaultChangeModal(plugin, folder, 'create note').open();
            });
    });

    menu.addItem((menuItem) => {
        menuItem
            .setTitle(t('Hide Folder'))
            .setIcon('eye-off')
            .onClick(() => plugin.setHiddenFolders([...plugin.settings.hiddenFolders, folder.path]));
    });

    // Move Item
    if (!Util.internalPluginLoaded('file-explorer', plugin.app)) {
        menu.addItem((menuItem) => {
            menuItem
                .setTitle(t('Move folder to...'))
                .setIcon('paper-plane')
                .onClick((ev: MouseEvent) => {
                    let folderMoveModal = new MoveSuggestionModal(plugin.app, folder);
                    folderMoveModal.open();
                });
        });
    }
};

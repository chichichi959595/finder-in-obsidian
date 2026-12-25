import { t } from 'utils/i18n';
import React from 'react';
import FinderPlugin from 'main';
import { VaultChangeModal, MoveSuggestionModal, ConfirmationModal } from 'modals';
import * as Util from 'utils/Utils';
import { TFile, Menu, normalizePath } from 'obsidian';
import * as Icons from 'utils/icons';

// Numbers in names are compared by value. Built once, because that is much faster than localeCompare
export const fileNameCollator = new Intl.Collator('en', { numeric: true });

export const getFileIcon = (file: TFile) =>
    file.extension === 'pdf'
        ? Icons.AiFillFilePdf
        : ['png', 'jpg', 'jpeg', 'svg'].includes(file.extension)
        ? Icons.AiFillFileImage
        : ['doc', 'docx'].includes(file.extension)
        ? Icons.AiFillFileWord
        : Icons.BiFile;

// --> Dragging for File
export const fileDragStarted = (params: { e: React.DragEvent; file: TFile; plugin: FinderPlugin }) => {
    const { e, file, plugin } = params;
    e.dataTransfer.setData('application/json', JSON.stringify({ filePath: file.path }));

    // Obsidian's own drag, for dropping into a note or another pane
    const { dragManager } = plugin.app;
    if (!dragManager) return;
    try {
        dragManager.onDragStart(e.nativeEvent, dragManager.dragFile(e.nativeEvent, file));
    } catch (err) {
        console.warn('Obsidian dragManager error:', err);
    }
};

// Handle Right Click Event on File - Custom Menu
export const triggerContextMenu = (params: { file: TFile; e: React.MouseEvent; plugin: FinderPlugin }) => {
    const { file, e, plugin } = params;
    const fileMenu = new Menu();

    // Rename Item
    fileMenu.addItem((menuItem) => {
        menuItem.setTitle(t('Rename'));
        menuItem.setIcon('pencil');
        menuItem.onClick((ev: MouseEvent) => {
            let vaultChangeModal = new VaultChangeModal(plugin, file, 'rename');
            vaultChangeModal.open();
        });
    });

    // Delete Item
    fileMenu.addItem((menuItem) => {
        menuItem.setTitle(t('Delete'));
        menuItem.setIcon('trash');
        menuItem.onClick((ev: MouseEvent) => {
            let confirmationModal = new ConfirmationModal(
                plugin,
                t('Are you sure you want to delete the file "{name}"?', { name: file.extension === 'md' ? file.basename : file.name }),
                function () {
                    Util.runAction(plugin.app.fileManager.trashFile(file));
                }
            );
            confirmationModal.open();
        });
    });

    // Open in a New Pane
    fileMenu.addItem((menuItem) => {
        menuItem.setIcon('go-to-file');
        menuItem.setTitle(t('Open in a new tab'));
        menuItem.onClick((ev: MouseEvent) => {
            Util.openFileInNewTab(plugin.app, file);
        });
    });

    // Open in a New Pane
    fileMenu.addItem((menuItem) => {
        menuItem.setIcon('go-to-file');
        menuItem.setTitle(t('Open to right'));
        menuItem.onClick((ev: MouseEvent) => {
            Util.openFileToRight(plugin.app, file);
        });
    });

    // Make a Copy Item
    fileMenu.addItem((menuItem) => {
        menuItem.setTitle(t('Make a copy'));
        menuItem.setIcon('documents');
        menuItem.onClick((ev: MouseEvent) => {
            const folder = file.parent.isRoot() ? '' : `${file.parent.path}/`;
            Util.runAction(plugin.app.vault.copy(file, normalizePath(`${folder}${file.basename} 1.${file.extension}`)));
        });
    });

    // Move Item
    if (!Util.internalPluginLoaded('file-explorer', plugin.app)) {
        fileMenu.addItem((menuItem) => {
            menuItem.setTitle(t('Move file to...'));
            menuItem.setIcon('paper-plane');
            menuItem.onClick((ev: MouseEvent) => {
                let fileMoveSuggester = new MoveSuggestionModal(plugin.app, file);
                fileMoveSuggester.open();
            });
        });
    }

    // Trigger
    plugin.app.workspace.trigger('file-menu', fileMenu, file, 'file-explorer');
    fileMenu.showAtPosition({ x: e.pageX, y: e.pageY });
};

import { t } from 'utils/i18n';
import { Modal, App, TFile, TFolder, TAbstractFile, FuzzySuggestModal, normalizePath, Notice, Vault } from 'obsidian';
import FinderPlugin from 'main';
import { getErrorMessage, openFileInNewTab, runAction } from 'utils/Utils';

type Action = 'rename' | 'create folder' | 'create note';

const addButtons = (modal: Modal, confirmText: string, onConfirm: () => void) => {
    modal.contentEl.createEl('button', { text: confirmText }).addEventListener('click', onConfirm);
    modal.contentEl.createEl('button', { text: t('Cancel'), cls: 'finder-tab-modal-cancel' }).addEventListener('click', () => modal.close());
};

export class ConfirmationModal extends Modal {
    private confirmationNote: string;
    private onConfirm: () => void;

    constructor(plugin: FinderPlugin, confirmationNote: string, onConfirm: () => void) {
        super(plugin.app);
        this.confirmationNote = confirmationNote;
        this.onConfirm = onConfirm;
    }

    onOpen(): void {
        this.contentEl.createDiv({ text: this.confirmationNote, cls: 'modal-title' });
        addButtons(this, t('Confirm'), () => {
            this.onConfirm();
            this.close();
        });
    }

    onClose(): void {
        this.contentEl.empty();
    }
}

export class VaultChangeModal extends Modal {
    private file: TAbstractFile;
    private action: Action;

    // The file to rename, or the folder to create something in
    constructor(plugin: FinderPlugin, file: TAbstractFile, action: Action) {
        super(plugin.app);
        this.file = file;
        this.action = action;
    }

    onOpen(): void {
        const { contentEl, file, action } = this;
        const texts = {
            rename: { title: t('Rename: Provide a New Name'), button: t('Change Name') },
            'create folder': { title: t('Create Folder: Provide Name'), button: t('Create Folder') },
            'create note': { title: t('Create Note: Provide Name'), button: t('Create Note') },
        }[action];

        contentEl.createDiv({ text: texts.title, cls: 'modal-title' });
        const inputEl = contentEl.createEl('input', { type: 'text', cls: 'finder-tab-modal-input' });
        if (action === 'rename') {
            inputEl.value = file instanceof TFile && file.extension === 'md' ? file.basename : file.name;
        } else {
            inputEl.value = t('Untitled');
            inputEl.select();
        }
        inputEl.focus();

        const submit = () => runAction(this.submit(inputEl.value));
        addButtons(this, texts.button, submit);
        inputEl.addEventListener('keydown', (e) => {
            // Enter also confirms a word in an input method, e.g. Zhuyin
            if (e.key === 'Enter' && !e.isComposing) submit();
        });
    }

    onClose(): void {
        this.contentEl.empty();
    }

    private async submit(name: string) {
        const { file, action } = this;
        const { vault, fileManager } = this.app;
        const getPathIn = (folder: TAbstractFile | null, childName: string) =>
            normalizePath(folder instanceof TFolder && !folder.isRoot() ? `${folder.path}/${childName}` : childName);

        if (action === 'rename') {
            // The input leaves out the extension of notes
            const newName = file instanceof TFile && file.extension === 'md' ? `${name}.md` : name;
            await fileManager.renameFile(file, getPathIn(file.parent, newName));
        } else if (action === 'create folder') {
            const path = getPathIn(file, name);
            if (vault.getAbstractFileByPath(path)) {
                new Notice(t('Folder "{name}" already exists', { name }));
                return;
            }
            await vault.createFolder(path);
        } else {
            // A taken name gets a number, like Obsidian does
            let path = getPathIn(file, `${name}.md`);
            for (let i = 1; vault.getAbstractFileByPath(path); i++) path = getPathIn(file, `${name} ${i}.md`);
            openFileInNewTab(this.app, await vault.create(path, ''));
        }
        this.close();
    }
}

export class MoveSuggestionModal extends FuzzySuggestModal<TFolder> {
    private itemToMove: TAbstractFile;

    constructor(app: App, itemToMove: TAbstractFile) {
        super(app);
        this.itemToMove = itemToMove;
    }

    getItemText(folder: TFolder): string {
        return folder.path;
    }

    getItems(): TFolder[] {
        const folders: TFolder[] = [];
        Vault.recurseChildren(this.app.vault.getRoot(), (item) => {
            if (item instanceof TFolder) folders.push(item);
        });
        return folders;
    }

    onChooseItem(folder: TFolder): void {
        runAction(this.moveTo(folder));
    }

    private async moveTo(folder: TFolder) {
        const item = this.itemToMove;
        if (item instanceof TFolder && (folder.path === item.path || folder.path.startsWith(item.path + '/'))) {
            new Notice(t('Cannot move folder "{name}" under itself or its child', { name: item.name }));
            return;
        }
        const newPath = normalizePath(folder.isRoot() ? item.name : `${folder.path}/${item.name}`);
        if (item.path === newPath) return;
        if (this.app.vault.getAbstractFileByPath(newPath)) {
            new Notice(t('"{name}" already exists in the destination folder', { name: item.name }));
            return;
        }
        try {
            await this.app.fileManager.renameFile(item, newPath);
        } catch (err) {
            console.error('Failed to move', err);
            new Notice(t('Failed to move "{name}": {error}', { name: item.name, error: getErrorMessage(err) }));
        }
    }
}

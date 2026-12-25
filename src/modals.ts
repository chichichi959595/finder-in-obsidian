import { t } from 'utils/i18n';
import { Modal, App, TFile, TFolder, TAbstractFile, FuzzySuggestModal, normalizePath, Notice } from 'obsidian';
import FinderPlugin from 'main';

type Action = 'rename' | 'create folder' | 'create note';

export class ConfirmationModal extends Modal {
    // Constructor Variables
    confirmationNote: string;
    callBackAfterConfirmation: Function;
    plugin: FinderPlugin;

    // Local Global Variables
    confirmButton: HTMLButtonElement;
    onConfirmClickAction: (e: MouseEvent) => void;

    constructor(plugin: FinderPlugin, confirmationNote: string, callBackAfterConfirmation: Function) {
        super(plugin.app);
        this.confirmationNote = confirmationNote;
        this.callBackAfterConfirmation = callBackAfterConfirmation;
        this.plugin = plugin;
    }

    onOpen(): void {
        let { contentEl } = this;
        let confirmationModal = this;

        const headerEl = contentEl.createEl('div', { text: this.confirmationNote });
        headerEl.addClass('modal-title');

        this.confirmButton = contentEl.createEl('button', { text: t('Confirm') });
        const cancelButton = contentEl.createEl('button', { text: t('Cancel') });

        cancelButton.style.cssText = 'float: right;';
        cancelButton.addEventListener('click', () => {
            confirmationModal.close();
        });

        // Create Button Action and Assign to the Global Variable of the class
        this.onConfirmClickAction = (e: MouseEvent) => {
            this.callBackAfterConfirmation();
            this.close();
        };

        // Assign the event listener
        this.confirmButton.addEventListener('click', this.onConfirmClickAction);
    }

    onClose(): void {
        let { contentEl } = this;
        contentEl.empty();
        this.confirmButton.removeEventListener('click', this.onConfirmClickAction);
    }
}

export class VaultChangeModal extends Modal {
    file: TAbstractFile;
    action: Action;
    plugin: FinderPlugin;

    constructor(plugin: FinderPlugin, file: TAbstractFile, action: Action) {
        super(plugin.app);
        this.file = file;
        this.action = action;
        this.plugin = plugin;
    }

    onOpen() {
        let { contentEl } = this;
        let myModal = this;

        // Header
        let headerText: string;

        if (this.action === 'rename') {
            headerText = t('Rename: Provide a New Name');
        } else if (this.action === 'create folder') {
            headerText = t('Create Folder: Provide Name');
        } else if (this.action === 'create note') {
            headerText = t('Create Note: Provide Name');
        }

        const headerEl = contentEl.createEl('div', { text: headerText });
        headerEl.addClass('modal-title');

        // Input El
        const inputEl = contentEl.createEl('input');

        inputEl.style.cssText = 'width: 100%; height: 2.5em; margin-bottom: 15px;';
        if (this.action === 'rename') {
            inputEl.value = this.file instanceof TFile && this.file.extension === 'md' ? this.file.basename : this.file.name;
        } else if (this.action === 'create note' || this.action === 'create folder') {
            inputEl.value = t('Untitled');
            inputEl.select();
        }

        inputEl.focus();

        // Buttons
        let changeButtonText: string;

        if (this.action === 'rename') {
            changeButtonText = t('Change Name');
        } else if (this.action === 'create folder') {
            changeButtonText = t('Create Folder');
        } else if (this.action === 'create note') {
            changeButtonText = t('Create Note');
        }

        const changeButton = contentEl.createEl('button', { text: changeButtonText });

        const cancelButton = contentEl.createEl('button', { text: t('Cancel') });
        cancelButton.style.cssText = 'float: right;';
        cancelButton.addEventListener('click', () => {
            myModal.close();
        });

        const onClickAction = async () => {
            let newName = inputEl.value;
            if (this.action === 'rename') {
                // The input leaves out the extension of notes
                if (this.file instanceof TFile && this.file.extension === 'md') newName += '.md';
                const { parent } = this.file;
                const parentPath = parent && !parent.isRoot() ? `${parent.path}/` : '';
                await this.app.fileManager.renameFile(this.file, normalizePath(`${parentPath}${newName}`));
            } else if (this.action === 'create folder') {
                const targetFolder = this.file.path === '/' || this.file.path === '' ? '' : `${this.file.path}/`;
                const newFolderPath = normalizePath(`${targetFolder}${newName}`);
                if (this.app.vault.getAbstractFileByPath(newFolderPath)) {
                    new Notice(t('Folder "{name}" already exists', { name: newName }));
                    return;
                }
                await this.app.vault.createFolder(newFolderPath);
            } else if (this.action === 'create note') {
                // Not part of the public API: picks a free name and applies the settings for new notes
                const note = await (this.app.fileManager as any).createNewMarkdownFile(this.file, newName);
                await this.app.workspace.getLeaf('tab').openFile(note, { active: true });
            }
            myModal.close();
        };

        // Event Listener
        changeButton.addEventListener('click', onClickAction);
        inputEl.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') onClickAction();
        });
    }

    onClose() {
        let { contentEl } = this;
        contentEl.empty();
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
        return getAllFoldersInVault(this.app);
    }

    async onChooseItem(folder: TFolder) {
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
            new Notice(t('Failed to move "{name}": {error}', { name: item.name, error: err.message || err }));
        }
    }
}

function getAllFoldersInVault(app: App): TFolder[] {
    let folders: TFolder[] = [];
    let rootFolder = app.vault.getRoot();
    folders.push(rootFolder);
    function recursiveFx(folder: TFolder) {
        for (let child of folder.children) {
            if (child instanceof TFolder) {
                let childFolder: TFolder = child as TFolder;
                folders.push(childFolder);
                if (childFolder.children) recursiveFx(childFolder);
            }
        }
    }
    recursiveFx(rootFolder);
    return folders;
}

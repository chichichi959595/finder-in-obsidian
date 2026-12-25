// The English text is the key, so only the other languages need a table
const zhTW = {
    'Hide Folder': '隱藏資料夾',
    'Hidden Folders': '隱藏的資料夾',
    'To hide a folder and the files in it, right-click the folder in the Finder tab and choose "Hide Folder".': '要隱藏資料夾和裡面的檔案，在 Finder 分頁對它按右鍵，選「隱藏資料夾」。',
    'Like this plugin? Give it a star': '喜歡這個外掛嗎？給它一顆星星',
    'Star on GitHub': '到 GitHub 給星星',
    'Found a bug or have an idea?': '遇到問題或有想法？',
    'Open an issue': '回報 issue',
    'Delete': '刪除',
    'Rename': '重新命名',
    'Open in a new tab': '在新分頁開啟',
    'Open to right': '在右側開啟',
    'Make a copy': '建立副本',
    'Move file to...': '移動檔案到…',
    'Are you sure you want to delete the file "{name}"?': '確定要刪除檔案「{name}」嗎？',
    'New Folder': '新增資料夾',
    'Create Folder': '新增資料夾',
    'Collapse Folders': '全部收合',
    'New File': '新增筆記',
    'Move folder to...': '移動資料夾到…',
    'Are you sure you want to delete folder "{name}" and all folders & files under it?': '確定要刪除資料夾「{name}」以及裡面所有的資料夾和檔案嗎？',
    'File "{name}" already exists in the destination folder': '目的資料夾已經有檔案「{name}」',
    'Failed to move file "{name}": {error}': '無法移動檔案「{name}」：{error}',
    'Could not find file: {path}': '找不到檔案：{path}',
    'You can\'t move a folder under itself or its child': '不能把資料夾移到自己或子資料夾裡',
    'Folder "{name}" already exists in the destination folder': '目的資料夾已經有資料夾「{name}」',
    'Failed to move folder "{name}": {error}': '無法移動資料夾「{name}」：{error}',
    'Could not find the folder': '找不到資料夾',
    'Confirm': '確定',
    'Cancel': '取消',
    'Rename: Provide a New Name': '重新命名：輸入新名稱',
    'Create Folder: Provide Name': '新增資料夾：輸入名稱',
    'Create Note: Provide Name': '新增筆記：輸入名稱',
    'Change Name': '重新命名',
    'Create Note': '新增筆記',
    'Untitled': '未命名',
    'Folder "{name}" already exists': '資料夾「{name}」已經存在',
    'Cannot move folder "{name}" under itself or its child': '不能把資料夾「{name}」移到自己或子資料夾裡',
    '"{name}" already exists in the destination folder': '目的資料夾已經有「{name}」',
    'Failed to move "{name}": {error}': '無法移動「{name}」：{error}',
    'Open Finder Tab': '新增 Finder 分頁',
    'Name': '名稱',
    'Date Modified': '修改日期',
    'Size': '大小',
    'Kind': '種類',
    'Folder': '資料夾',
    'Note': '筆記',
    '{extension} file': '{extension} 檔案',
};

export type Language = 'zh-TW' | 'en';
export type TextKey = keyof typeof zhTW;

let language: Language = 'zh-TW';

export const setLanguage = (value: Language) => {
    language = value;
};

export const getLanguage = () => language;

export const t = (key: TextKey, params: { [name: string]: string | number } = {}): string => {
    const text: string = language === 'zh-TW' ? zhTW[key] : key;
    return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
};

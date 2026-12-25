import 'obsidian';

// Parts of Obsidian that are not in its public API. Optional, because they can change in any version
declare module 'obsidian' {
    interface App {
        dragManager?: {
            onDragStart(event: DragEvent, dragData: unknown): void;
            dragFile(event: DragEvent, file: TFile): unknown;
            dragFolder(event: DragEvent, folder: TFolder): unknown;
        };
        internalPlugins?: {
            plugins: Record<string, { _loaded?: boolean } | undefined>;
        };
    }
}

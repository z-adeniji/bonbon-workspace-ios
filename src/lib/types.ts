interface ContentBlock {
    id: string;
    type: string;
    properties: {
        title?: string;
        text?: string;
        level?: number;
        checked?: boolean;
        imageUrl?: string;
        tableData?: {
            headers: string[];
            rows: string[][];
            hasHeaders?: boolean;
        };
    };
    content: string[];
    parent?: string;
}

interface BlockType {
    id: string;
    name: string;
    description: string;
    icon: string;
}

interface BlockCategory {
    category: string;
    blocks: BlockType[];
}

interface NoteData {
    id: string;
    title: string;
    content: string;
    createdDate: string;
    modifiedDate: string;
    isStarred: boolean;
    isArchived: boolean;
    imageName: string;
}

interface WorkspaceData {
        id?: string;
        title: string;
        contentBlocks: ContentBlock[];
        createdDate?: string;
        modifiedDate?: string;
        isStarred?: boolean;
        isArchived?: boolean;
        imageName?: string;
        font: string;
        isPageFullscreen: boolean
    }
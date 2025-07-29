<script lang="ts">
    import { onMount } from 'svelte';
    import { fade } from 'svelte/transition';
    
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

    interface ContentBlock {
        id: string;
        type: string;
        properties: {
            title?: string;
            text?: string;
            level?: number;
            checked?: boolean;
            imageUrl?: string;
        };
        content: string[];
        parent?: string;
    }

    let { 
        contentBlocks = $bindable(), 
        componentBlockRefs = $bindable(), 
        contentBlock, 
        onSave = () => {},
        isOpen = $bindable()
    }: { 
        contentBlocks: ContentBlock[];
        componentBlockRefs: { [key: string]: any };
        contentBlock: ContentBlock; 
        onSave?: () => void; 
        isOpen: boolean
    } = $props();
    
    let searchTerm = $state('');
    let dropdownRef: HTMLElement | undefined = $state();
    let searchRef: HTMLInputElement | undefined = $state();
    
    const blockTypes: BlockCategory[] = [
        {
            category: 'Basic',
            blocks: [
                { id: 'heading1', name: 'Heading 1', description: 'Large section heading', icon: '#' },
                { id: 'heading2', name: 'Heading 2', description: 'Medium section heading', icon: '##' },
                { id: 'heading3', name: 'Heading 3', description: 'Small section heading', icon: '###' },
                { id: 'paragraph', name: 'Paragraph', description: 'Plain text paragraph', icon: '📝' },
            ]
        },
        {
            category: 'Lists',
            blocks: [
                { id: 'bulletedList', name: 'Bulleted List', description: 'Create a simple bulleted list', icon: '•' },
                { id: 'numberedList', name: 'Numbered List', description: 'Create a numbered list', icon: '1.' },
                { id: 'todoList', name: 'To-do List', description: 'Track tasks with checkboxes', icon: '☐' },
            ]
        },
        {
            category: 'Media',
            blocks: [
                { id: 'image', name: 'Image', description: 'Upload or embed an image', icon: '🖼️' },
                { id: 'table', name: 'Table', description: 'Create a table', icon: '📊' },
            ]
        },
        {
            category: 'Advanced',
            blocks: [
                { id: 'quote', name: 'Quote', description: 'Capture a quote or callout', icon: '💬' },
                { id: 'code', name: 'Code', description: 'Capture a code snippet', icon: '💻' },
                { id: 'divider', name: 'Divider', description: 'Visually divide blocks', icon: '━' },
                { id: 'note', name: 'Note', description: 'Link notes to workspace', icon: '🗒️' },
            ]
        }
    ];
    
    const filteredBlocks = $derived(blockTypes.map(category => ({
        ...category,
        blocks: category.blocks.filter(block => 
            block.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            block.description.toLowerCase().includes(searchTerm.toLowerCase())
        )
    })).filter(category => category.blocks.length > 0));

    function generateUUID(): string {
        if (crypto && crypto.randomUUID) {
            return crypto.randomUUID();
        }
        
        // Fallback implementation
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
            const r = Math.random() * 16 | 0;
            const v = c == 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    function createNewBlock(type: string): ContentBlock {
        let blockType: string = "";

        if (type.includes("heading")) {
            blockType = "heading"
        } else blockType = type;

        const newBlock = {
            id: generateUUID(),
            type: blockType,
            properties: {
                title: '',
                text: '',
                level: 0,
                checked: false,
                imageUrl: ''
            },
            content: [],
            parent: undefined
        };

        switch (type) {
            case 'heading1':
                newBlock.properties.level = 1;
                break;
            case 'heading2':
                newBlock.properties.level = 2;
                break;
            case 'heading3':
                newBlock.properties.level = 3;
                break;
            case 'numberedList':
                console.log("current block:", $state.snapshot(contentBlock))
                //checking if previous content block was a numbered list
                if (contentBlock.type == "numberedList") {
                    if (contentBlock.properties.level) newBlock.properties.level = contentBlock.properties.level + 1
                } else newBlock.properties.level = 1
                break;
            default:
                break;
        }

        return newBlock;
    }
    
    function handleBlockSelect(blockId: string) {
        console.log(" ")
        console.log("handleBlockSelect called")
        const newBlock = createNewBlock(blockId);

        let currentIndex = contentBlocks.findIndex(block => block.id === contentBlock.id);
        const newContentBlocks = [...contentBlocks];
        
        newContentBlocks.splice(currentIndex + 1, 0, newBlock);

        //fix numbered lists
        currentIndex += 2
        let listNum = 1
        while (newContentBlocks[currentIndex] !== undefined && newContentBlocks[currentIndex].type == "numberedList" ) {
            const currentBlock = newContentBlocks[currentIndex]

            currentBlock.properties.level = listNum
            if (listNum) listNum += 1
            console.log("listNum:", listNum)
            currentIndex += 1
        }

        contentBlocks = newContentBlocks;

        onSave();

        setTimeout(() => {
            const newComponent = componentBlockRefs[newBlock.id];
            console.log("newComponent:", newComponent)
            if (newComponent && typeof newComponent.focus === 'function') {
                newComponent.focus();
            }
        }, 10);

        isOpen = false;
        searchTerm = '';
    }
    
    function handleKeydown(event: KeyboardEvent) {
        if (event.key === 'Escape') {
            isOpen = false;
            searchTerm = '';
        }
    }
    
    function handleClickOutside(event: MouseEvent) {
        if (dropdownRef && !dropdownRef.contains(event.target as Node)) {
            isOpen = false;
            searchTerm = '';
        }
    }
    
    $effect(() => {
        if (isOpen && searchRef) {
            searchRef.focus();
        }
    });
    
    onMount(() => {
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    });
</script>

<div class="relative inline-block h-full">
    <button
        onclick={() => isOpen = !isOpen}
        class="w-10 h-full flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-md transition-all duration-200"
    >
        +
    </button>

    <!-- Dropdown Menu -->
    {#if isOpen}
        <div
            bind:this={dropdownRef}
            transition:fade={{ duration: 150 }}
            class="absolute left-0 top-full mt-2 w-80 bg-white rounded-lg shadow-xl border border-gray-200 z-50 max-h-96 overflow-hidden"
        >
            <!-- Search Input -->
            <div class="p-3 border-b border-gray-100">
                <input
                    bind:this={searchRef}
                    bind:value={searchTerm}
                    onkeydown={handleKeydown}
                    type="text"
                    placeholder="Search for blocks..."
                    class="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
            </div>

            <!-- Block Categories -->
            <div class="max-h-72 overflow-y-auto">
                {#if filteredBlocks.length === 0}
                    <div class="p-4 text-center text-gray-500 text-sm">
                        No blocks found matching "{searchTerm}"
                    </div>
                {:else}
                    {#each filteredBlocks as category}
                        <div class="py-2">
                            <div class="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                {category.category}
                            </div>
                            {#each category.blocks as block}
                                <button
                                    onclick={() => handleBlockSelect(block.id)}
                                    class="w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors duration-150 flex items-center gap-3"
                                >
                                    <div class="flex-shrink-0 w-8 h-8 bg-gray-100 rounded-md flex items-center justify-center text-sm">
                                        {block.icon}
                                    </div>
                                    <div class="flex-1 min-w-0">
                                        <div class="text-sm font-medium text-gray-900">
                                            {block.name}
                                        </div>
                                        <div class="text-xs text-gray-500 truncate">
                                            {block.description}
                                        </div>
                                    </div>
                                </button>
                            {/each}
                        </div>
                    {/each}
                {/if}
            </div>
        </div>
    {/if}
</div>
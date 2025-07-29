<script lang="ts">
    import BlockSelector from './BlockSelector.svelte';
    import { onMount, onDestroy } from 'svelte';
    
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
        //2d array?
        content: string[];
        parent?: string;
    }

    let { 
        contentBlocks = $bindable(), 
        componentBlockRefs = $bindable(), 
        contentBlock = $bindable(),  
        onSave = () => {} 
    }: { 
        contentBlocks: ContentBlock[];
        componentBlockRefs: { [key: string]: any };
        contentBlock: ContentBlock; 
        onSave?: () => void; 
    } = $props();

    let paragraphElement: HTMLElement | undefined = $state();
    let showBlockSelector = $state(false);
    let componentRef: any = $state();
    let isBlockSelectorOpen = $state(false)

    onMount(() => {
        componentBlockRefs[contentBlock.id] = {
            focus: focus
        };
        console.log(`Registered component ${contentBlock.id} with focus method`);
    });

    onDestroy(() => {
        delete componentBlockRefs[contentBlock.id];
        console.log(`Unregistered component ${contentBlock.id}`);
    });

    export function focus() {
        if (paragraphElement) {
            paragraphElement.focus();
            const range = document.createRange();
            const selection = window.getSelection();
            if (selection) {
                range.selectNodeContents(paragraphElement);
                range.collapse(false);
                selection.removeAllRanges();
                selection.addRange(range);
            }
        }
    }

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

    function focusOnTile() {
        const titleElement = document.getElementById("title");
        if (titleElement) {
            titleElement.focus();
            const range = document.createRange();
            const selection = window.getSelection();
            if (selection) {
                range.selectNodeContents(titleElement);
                range.collapse(false);
                selection.removeAllRanges();
                selection.addRange(range);
            }
        }
    }

    function handleKeydown(event: KeyboardEvent) {
        const currentIndex = contentBlocks.findIndex(block => block.id === contentBlock.id);

        if (event.key === 'Enter') {
            event.preventDefault();
            
            const newBlock = {
                id: generateUUID(),
                type: "paragraph",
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
            
            const newContentBlocks = [...contentBlocks];
            newContentBlocks.splice(currentIndex + 1, 0, newBlock);
            contentBlocks = newContentBlocks;

            onSave();

            setTimeout(() => {
                const paragraphComponent = componentBlockRefs[newBlock.id];
                if (paragraphComponent && typeof paragraphComponent.focus === 'function') {
                    paragraphComponent.focus();
                }
            }, 10);
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();

            if (currentIndex > 0) {
                const previousID = contentBlocks[currentIndex - 1].id;
                const paragraphComponent = componentBlockRefs[previousID];
                
                if (paragraphComponent && typeof paragraphComponent.focus === 'function') {
                    paragraphComponent.focus();
                }
            } else {
                focusOnTile()
            }
        } else if (event.key === 'ArrowDown') {
            event.preventDefault();

            if (currentIndex < contentBlocks.length - 1) {
                const nextID = contentBlocks[currentIndex + 1].id;
                const paragraphComponent = componentBlockRefs[nextID];
                
                if (paragraphComponent && typeof paragraphComponent.focus === 'function') {
                    paragraphComponent.focus();
                }
            }
        } else if (event.key === 'Backspace') {
            if (contentBlock.properties.text == "") {
                if (currentIndex > 0) {
                    const previousBlockId = contentBlocks[currentIndex - 1].id;
                    
                    const newContentBlocks = [...contentBlocks];
                    newContentBlocks.splice(currentIndex, 1);
                    contentBlocks = newContentBlocks;
                    
                    onSave();
                    
                    setTimeout(() => {
                        const previousContentComponent = componentBlockRefs[previousBlockId];
                        if (previousContentComponent && typeof previousContentComponent.focus === 'function') {
                            previousContentComponent.focus();
                        }
                    }, 10);
                } else if (currentIndex == 0) {         
                    const newContentBlocks = [...contentBlocks];
                    newContentBlocks.splice(currentIndex, 1);
                    contentBlocks = newContentBlocks;
                    
                    onSave();
                    
                    setTimeout(() => {
                        focusOnTile()
                    }, 10);
                }
            }
        }
    }
</script>

<div
    class="w-full transition rounded-md group relative"
    class:bg-gray-50={showBlockSelector}
    id={contentBlock.id} 
    onkeydown={handleKeydown}
    onmouseenter={() => showBlockSelector = true}
    onmouseleave={() => {
        isBlockSelectorOpen ? showBlockSelector = true : showBlockSelector = false
    }}
>
    <div class="absolute left-0 top-0 w-12 h-full flex items-center justify-center -ml-12">
        <div class="h-full transition-opacity duration-200" class:opacity-100={showBlockSelector} class:opacity-0={!showBlockSelector}>
            <BlockSelector
                bind:contentBlocks = {contentBlocks}
                bind:componentBlockRefs = {componentBlockRefs}
                {contentBlock}
                onSave={onSave}
                bind:isOpen = {isBlockSelectorOpen}
            />
        </div>
    </div>
    
    <div class="w-full">
        <p 
            bind:this={paragraphElement} 
            contenteditable
            class="outline-none py-2 px-1 min-h-[1.5rem] rounded w-full pl-5"
            bind:textContent={contentBlock.properties.text}
            oninput={onSave}
        >
            {contentBlock.properties?.text || ''}
        </p>
    </div>
</div>
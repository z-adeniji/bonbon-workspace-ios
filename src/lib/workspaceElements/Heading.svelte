<script lang="ts">
    import BlockSelector from './BlockSelector.svelte';
    import { onMount, onDestroy } from 'svelte';

    let { 
        contentBlocks = $bindable(), 
        componentBlockRefs = $bindable(), 
        contentBlock = $bindable(), 
        saveWorkspace = () => {} 
    }: { 
        contentBlocks: ContentBlock[];
        componentBlockRefs: { [key: string]: any };
        contentBlock: ContentBlock; 
        saveWorkspace?: () => void; 
    } = $props();

    let headingElement: HTMLElement | undefined = $state();
    let showBlockSelector = $state(false);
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
        if (headingElement) {
            headingElement.focus();
            const range = document.createRange();
            const selection = window.getSelection();
            if (selection) {
                range.selectNodeContents(headingElement);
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
            
            if (contentBlock.properties.text == "" || contentBlock.properties.text == "<br>") {
                contentBlock.type = "paragraph"
                saveWorkspace();

                setTimeout(() => {
                    const newParagraphElement = componentBlockRefs[contentBlock.id];
                    if (newParagraphElement && typeof newParagraphElement.focus === 'function') {
                        newParagraphElement.focus();
                    }
                }, 10);
            } else {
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

                saveWorkspace();

                setTimeout(() => {
                    const headingComponent = componentBlockRefs[newBlock.id];
                    if (headingComponent && typeof headingComponent.focus === 'function') {
                        headingComponent.focus();
                    }
                }, 10);
            }
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();

            if (currentIndex > 0) {
                const previousID = contentBlocks[currentIndex - 1].id;
                const headingComponent = componentBlockRefs[previousID];
                
                if (headingComponent && typeof headingComponent.focus === 'function') {
                    headingComponent.focus();
                }
            } else {
                focusOnTile()
            }
        } else if (event.key === 'ArrowDown') {
            event.preventDefault();

            if (currentIndex < contentBlocks.length - 1) {
                const nextID = contentBlocks[currentIndex + 1].id;
                const headingComponent = componentBlockRefs[nextID];
                
                if (headingComponent && typeof headingComponent.focus === 'function') {
                    headingComponent.focus();
                }
            }
        } else if (event.key === 'Backspace') {
            if (contentBlock.properties.text == "" || contentBlock.properties.text == "<br>") {
                if (currentIndex > 0) {
                    const previousBlockId = contentBlocks[currentIndex - 1].id;
                    
                    const newContentBlocks = [...contentBlocks];
                    newContentBlocks.splice(currentIndex, 1);
                    contentBlocks = newContentBlocks;
                    
                    saveWorkspace();
                    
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
                    
                    saveWorkspace();
                    
                    setTimeout(() => {
                        focusOnTile()
                    }, 10);
                }
            }
        }
    }
</script>

<div 
    class={`w-full transition rounded-md group relative ${showBlockSelector ? 'dark:bg-[#202020] bg-gray-50' : ''}`}
    id={contentBlock.id} 
    onkeydown={handleKeydown}
    onmouseenter={() => showBlockSelector = true}
    onmouseleave={() => showBlockSelector = false}
>
    <div class="absolute left-0 top-0 w-12 h-full flex items-center justify-center -ml-12">
        <div class="h-full transition-opacity duration-200" class:opacity-100={showBlockSelector} class:opacity-0={!showBlockSelector}>
            <BlockSelector
                bind:contentBlocks = {contentBlocks}
                bind:componentBlockRefs = {componentBlockRefs}
                {contentBlock}
                saveWorkspace={saveWorkspace}
                bind:isOpen = {isBlockSelectorOpen}
            />
        </div>
    </div>
    
    <!-- Content - full width like list-inside content -->
    <div class="flex-1 min-w-0">
        {#if contentBlock.properties.level == 1}
            <h1 
                bind:this={headingElement} 
                contenteditable="plaintext-only"
                class="outline-none pt-2 px-1 min-h-[1.5rem] rounded pl-5"
                bind:textContent={contentBlock.properties.text}
                oninput={saveWorkspace}
            >
                {contentBlock.properties?.text || ''}
            </h1>
        {:else if contentBlock.properties.level == 2}
            <h2 
                bind:this={headingElement} 
                contenteditable="plaintext-only"
                class="outline-none pt-2 px-1 min-h-[1.5rem] rounded pl-5"
                bind:textContent={contentBlock.properties.text}
                oninput={saveWorkspace}
            >
                {contentBlock.properties?.text || ''}
            </h2>
        {:else if contentBlock.properties.level == 3}
            <h3
                bind:this={headingElement} 
                contenteditable="plaintext-only"
                class="outline-none pt-2 px-1 min-h-[1.5rem] rounded pl-5"
                bind:textContent={contentBlock.properties.text}
                oninput={saveWorkspace}
            >
                {contentBlock.properties?.text || ''}
            </h3>
        {/if}
    </div>
</div>
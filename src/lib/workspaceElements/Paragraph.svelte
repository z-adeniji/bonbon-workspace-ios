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

    let paragraphElement: HTMLElement | undefined = $state();
    let showBlockSelector = $state(false);
    let isBlockSelectorOpen = $state(false)

    //bold italic underline stuff
    let bold = $state(false)
    let italic = $state(false)
    let underline = $state(false)

    // Store cursor position for WebKit fix
    let savedRange: Range | null = null;

    function saveCursorPosition() {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
            savedRange = selection.getRangeAt(0).cloneRange();
        }
    }

    function restoreCursorPosition() {
        if (savedRange && paragraphElement) {
            const selection = window.getSelection();
            if (selection) {
                try {
                    selection.removeAllRanges();
                    selection.addRange(savedRange);
                } catch (e) {
                    // Fallback: move cursor to end
                    const range = document.createRange();
                    range.selectNodeContents(paragraphElement);
                    range.collapse(false);
                    selection.removeAllRanges();
                    selection.addRange(range);
                }
            }
        }
    }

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

    function applyFormatting(formatType: 'bold' | 'italic' | 'underline', isActive: boolean) {
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;
        
        // Save cursor position before making changes
        saveCursorPosition();
        
        const range = selection.getRangeAt(0);
        const styleProperty = formatType === 'bold' ? 'fontWeight' : 
                            formatType === 'italic' ? 'fontStyle' : 'textDecoration';
        const styleValue = formatType === 'bold' ? 'bold' : 
                          formatType === 'italic' ? 'italic' : 'underline';

        if (isActive) {
            // Applying formatting
            if (range.collapsed) {
                const span = document.createElement('span');
                span.style[styleProperty] = styleValue;
                span.appendChild(document.createTextNode('\u200B'));
                range.insertNode(span);
                
                // Update saved range to point to the new position
                savedRange = document.createRange();
                savedRange.setStart(span.firstChild!, 1);
                savedRange.collapse(true);
            } else {
                const selectedText = range.extractContents();
                const span = document.createElement('span');
                span.style[styleProperty] = styleValue;
                span.appendChild(selectedText);
                range.insertNode(span);
                
                // Clear selection after applying formatting
                selection.removeAllRanges();
            }
        } else {
            // Removing formatting
            if (range.collapsed) {
                let currentNode: Node | null = range.startContainer;
                let formatSpan = null;
                
                while (currentNode && currentNode !== paragraphElement) {
                    if (currentNode.nodeName === 'SPAN' && 
                        (currentNode as HTMLElement).style[styleProperty] === styleValue) {
                        formatSpan = currentNode as HTMLElement;
                        break;
                    }
                    currentNode = currentNode.parentNode;
                }
                
                if (formatSpan) {
                    const textNode = document.createTextNode('\u200B');
                    formatSpan.parentNode?.insertBefore(textNode, formatSpan.nextSibling);
                    
                    // Update saved range to point to the new position
                    savedRange = document.createRange();
                    savedRange.setStart(textNode, 1);
                    savedRange.collapse(true);
                }
            } else {
                const selectedText = range.extractContents();
                const span = document.createElement('span');
                span.appendChild(selectedText);
                range.insertNode(span);
                selection.removeAllRanges();
            }
        }

        // Update content and restore cursor position
        if (paragraphElement) {
            contentBlock.properties.text = paragraphElement.innerHTML;
            
            // Use requestAnimationFrame instead of setTimeout for better timing
            requestAnimationFrame(() => {
                restoreCursorPosition();
                saveWorkspace();
            });
        }
    }

    function handleKeydown(event: KeyboardEvent) {
        const currentIndex = contentBlocks.findIndex(block => block.id === contentBlock.id);

        if ((event.metaKey || event.ctrlKey) && event.key === 'b') {
            event.preventDefault();
            bold = !bold;
            applyFormatting('bold', bold);
            return;
        } else if ((event.metaKey || event.ctrlKey) && event.key === 'i') {
            event.preventDefault();
            italic = !italic;
            applyFormatting('italic', italic);
            return;
        } else if ((event.metaKey || event.ctrlKey) && event.key === 'u') {
            event.preventDefault();
            underline = !underline;
            applyFormatting('underline', underline);
            return;
        }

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

            saveWorkspace();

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

        saveWorkspace()
    }

    // Handle input events to save workspace without affecting cursor
    function handleInput() {
        if (paragraphElement) {
            contentBlock.properties.text = paragraphElement.innerHTML;
            saveWorkspace();
        }
    }
</script>

<div
    class={`w-full transition rounded-md group relative ${showBlockSelector ? 'dark:bg-[#202020] bg-gray-50' : ''}`}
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
                saveWorkspace={saveWorkspace}
                bind:isOpen = {isBlockSelectorOpen}
            />
        </div>
    </div>
    
    <div class="w-full">
        <p 
            bind:this={paragraphElement} 
            contenteditable
            class="outline-none py-2 px-1 min-h-[1.5rem] rounded w-full pl-5"
            bind:innerHTML={contentBlock.properties.text}
            oninput={handleInput}
        >
        </p>
    </div>
</div>
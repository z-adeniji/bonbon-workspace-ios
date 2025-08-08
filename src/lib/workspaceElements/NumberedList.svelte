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

    let numberedListElement: HTMLElement | undefined = $state();
    let showBlockSelector = $state(false);
    let isBlockSelectorOpen = $state(false)
    let saveTimeout: number;

    let bold = $state(false)
    let italic = $state(false)
    let underline = $state(false)

    let savedRange: Range | null = null;

    function saveCursorPosition() {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
            savedRange = selection.getRangeAt(0).cloneRange();
        }
    }

    function restoreCursorPosition() {
        if (savedRange && numberedListElement) {
            const selection = window.getSelection();
            if (selection) {
                try {
                    selection.removeAllRanges();
                    selection.addRange(savedRange);
                } catch (e) {
                    const range = document.createRange();
                    const textLength = numberedListElement.textContent?.length || 0;
                    const targetOffset = Math.min(savedRange.startOffset, textLength);
                    
                    if (numberedListElement.firstChild) {
                        range.setStart(numberedListElement.firstChild, targetOffset);
                        range.collapse(true);
                    } else {
                        range.selectNodeContents(numberedListElement);
                        range.collapse(false);
                    }
                    selection.removeAllRanges();
                    selection.addRange(range);
                }
            }
        }
    }

    export function focus() {
        if (numberedListElement) {
            numberedListElement.focus();
            const range = document.createRange();
            const selection = window.getSelection();
            if (selection) {
                range.selectNodeContents(numberedListElement);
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
                const lastBlock = contentBlocks[contentBlocks.length - 1];
                let level: number = 0;
                if (lastBlock.properties.level) level = lastBlock.properties.level + 1

                const newBlock = {
                    id: generateUUID(),
                    type: "numberedList",
                    properties: {
                        title: '',
                        text: '',
                        level: level,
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
                    const numberedListComponent = componentBlockRefs[newBlock.id];
                    if (numberedListComponent && typeof numberedListComponent.focus === 'function') {
                        numberedListComponent.focus();
                    }
                }, 10);
            }
            
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();

            if (currentIndex > 0) {
                const previousID = contentBlocks[currentIndex - 1].id;
                const numberedListComponent = componentBlockRefs[previousID];
                
                if (numberedListComponent && typeof numberedListComponent.focus === 'function') {
                    numberedListComponent.focus();
                }
            } else {
                focusOnTile()
            }
        } else if (event.key === 'ArrowDown') {
            event.preventDefault();

            if (currentIndex < contentBlocks.length - 1) {
                const nextID = contentBlocks[currentIndex + 1].id;
                const numberedListComponent = componentBlockRefs[nextID];
                
                if (numberedListComponent && typeof numberedListComponent.focus === 'function') {
                    numberedListComponent.focus();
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

        saveWorkspace()
    }

    function applyFormatting(formatType: 'bold' | 'italic' | 'underline', isActive: boolean) {
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;
        
        saveCursorPosition();
        
        const range = selection.getRangeAt(0);
        const styleProperty = formatType === 'bold' ? 'fontWeight' : 
                            formatType === 'italic' ? 'fontStyle' : 'textDecoration';
        const styleValue = formatType === 'bold' ? 'bold' : 
                        formatType === 'italic' ? 'italic' : 'underline';

        if (range.collapsed) {
            if (isActive) {
                let currentSpan = getCurrentFormattingSpan(range.startContainer, styleProperty, styleValue);
                
                if (!currentSpan) {
                    const span = document.createElement('span');
                    
                    if (formatType === 'bold') {
                        span.style.fontWeight = 'bold';
                    } else if (formatType === 'italic') {
                        span.style.fontStyle = 'italic';
                    } else if (formatType === 'underline') {
                        span.style.textDecoration = 'underline';
                    }
                    
                    span.appendChild(document.createTextNode('\u200B'));
                    range.insertNode(span);
                    
                    savedRange = document.createRange();
                    savedRange.setStart(span.firstChild!, 1);
                    savedRange.collapse(true);
                }
            } else {
                let currentSpan = getCurrentFormattingSpan(range.startContainer, styleProperty, styleValue);
                
                if (currentSpan) {
                    const textNode = document.createTextNode('\u200B');
                    
                    if (currentSpan.nextSibling) {
                        currentSpan.parentNode?.insertBefore(textNode, currentSpan.nextSibling);
                    } else {
                        currentSpan.parentNode?.appendChild(textNode);
                    }
                    
                    savedRange = document.createRange();
                    savedRange.setStart(textNode, 1);
                    savedRange.collapse(true);
                    
                    console.log('Exited formatting span, positioned cursor outside');
                }
            }
        } else {
            const selectedText = range.extractContents();
            
            if (isActive) {
                const span = document.createElement('span');
                
                if (formatType === 'bold') {
                    span.style.fontWeight = 'bold';
                } else if (formatType === 'italic') {
                    span.style.fontStyle = 'italic';
                } else if (formatType === 'underline') {
                    span.style.textDecoration = 'underline';
                }
                
                span.appendChild(selectedText);
                range.insertNode(span);
            } else {
                range.insertNode(selectedText);
            }
            
            selection.removeAllRanges();
        }

        if (numberedListElement) {
            contentBlock.properties.text = numberedListElement.innerHTML;
            
            setTimeout(() => {
                restoreCursorPosition();
                
                setTimeout(() => {
                    updateFormattingState();
                    saveWorkspace();
                }, 5);
            }, 5);
        }
    }

    function handleSelectionChange() {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            let container: Node | null = range.commonAncestorContainer;
            
            while (container && container !== numberedListElement) {
                container = container.parentNode;
            }
            
            if (container === numberedListElement) {
                updateFormattingState();
            }
        }
    }

    function getCurrentFormattingSpan(node: Node, styleProperty: string, styleValue: string): HTMLElement | null {
        let currentNode: Node | null = node;
        
        while (currentNode && currentNode !== numberedListElement) {
            if (currentNode.nodeType === Node.ELEMENT_NODE) {
                const element = currentNode as HTMLElement;
                if (element.nodeName === 'SPAN') {
                    const computedValue = styleProperty === 'fontWeight' ? element.style.fontWeight :
                                        styleProperty === 'fontStyle' ? element.style.fontStyle :
                                        styleProperty === 'textDecoration' ? element.style.textDecoration : '';
                    
                    if (computedValue === styleValue) {
                        return element;
                    }
                }
            }
            currentNode = currentNode.parentNode;
        }
        
        return null;
    }

    function updateFormattingState() {
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) return;
        
        const range = selection.getRangeAt(0);
        const startContainer = range.startContainer;
        
        bold = !!getCurrentFormattingSpan(startContainer, 'fontWeight', 'bold');
        italic = !!getCurrentFormattingSpan(startContainer, 'fontStyle', 'italic');
        underline = !!getCurrentFormattingSpan(startContainer, 'textDecoration', 'underline');
    }

    function handleInput() {
        saveCursorPosition();
        updateFormattingState();
        
        if (numberedListElement) {
            contentBlock.properties.text = numberedListElement.innerHTML;
            
            clearTimeout(saveTimeout);
            saveTimeout = setTimeout(() => {
                saveWorkspace();
            }, 100);
        }
    }

    onMount(() => {
        if (numberedListElement && contentBlock.properties.text) {
            numberedListElement.innerHTML = contentBlock.properties.text;
        }
        componentBlockRefs[contentBlock.id] = {
            focus: focus
        };
        
        document.addEventListener('selectionchange', handleSelectionChange);
        
        console.log(`Registered component ${contentBlock.id} with focus method`);
    });

    onDestroy(() => {
        delete componentBlockRefs[contentBlock.id];
        document.removeEventListener('selectionchange', handleSelectionChange);
        console.log(`Unregistered component ${contentBlock.id}`);
    });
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
    
    <div class="flex flex-row items-center w-full">
        <div class="px-5">
            {contentBlock.properties.level}.
        </div>
        <div class="flex-1">
            <p 
                bind:this={numberedListElement} 
                contenteditable="plaintext-only"
                spellcheck="false"
                class="outline-none py-2 px-1 min-h-[1.5rem] rounded w-full pl-5"
                oninput={handleInput}
            >
            </p>
        </div>
    </div>
</div>
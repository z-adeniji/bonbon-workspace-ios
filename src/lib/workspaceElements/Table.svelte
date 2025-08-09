<script lang="ts">
	import { fade } from 'svelte/transition';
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

    let tableElement: HTMLTableElement | undefined = $state();
    let showBlockSelector = $state(false);
    let isBlockSelectorOpen = $state(false)
    let showAddRows = $state(false)
    let showAddColumns = $state(false)
    let saveTimeout: number;
    let currentCell: HTMLElement | null = null;

    // Formatting state for current cell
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
        if (savedRange && currentCell) {
            const selection = window.getSelection();
            if (selection) {
                try {
                    selection.removeAllRanges();
                    selection.addRange(savedRange);
                } catch (e) {
                    const range = document.createRange();
                    const textLength = currentCell.textContent?.length || 0;
                    const targetOffset = Math.min(savedRange.startOffset, textLength);
                    
                    if (currentCell.firstChild) {
                        range.setStart(currentCell.firstChild, targetOffset);
                        range.collapse(true);
                    } else {
                        range.selectNodeContents(currentCell);
                        range.collapse(false);
                    }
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
        
        // Add selection change listener for table cells
        document.addEventListener('selectionchange', handleSelectionChange);
        
        console.log(`Registered component ${contentBlock.id} with focus method`);
        console.log("table:", contentBlock.properties.tableData)
    });

    onDestroy(() => {
        delete componentBlockRefs[contentBlock.id];
        document.removeEventListener('selectionchange', handleSelectionChange);
        console.log(`Unregistered component ${contentBlock.id}`);
    });

    export function focus() {
        // Focus on the first cell of the table
        if (tableElement) {
            const firstCell = tableElement.querySelector('td') as HTMLElement;
            if (firstCell) {
                firstCell.focus();
                const range = document.createRange();
                const selection = window.getSelection();
                if (selection) {
                    range.selectNodeContents(firstCell);
                    range.collapse(false);
                    selection.removeAllRanges();
                    selection.addRange(range);
                }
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

    function focusOnTitle() {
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

    function focusCell(rowIndex: number, colIndex: number) {
        if (tableElement) {
            const cell = tableElement.querySelector(`td[data-row="${rowIndex}"][data-col="${colIndex}"]`) as HTMLElement;
            if (cell) {
                cell.focus();
                const range = document.createRange();
                const selection = window.getSelection();
                if (selection) {
                    range.selectNodeContents(cell);
                    range.collapse(false);
                    selection.removeAllRanges();
                    selection.addRange(range);
                }
            }
        }
    }

    function getCellPosition(cell: HTMLElement): {row: number, col: number} | null {
        const row = parseInt(cell.dataset.row || '0');
        const col = parseInt(cell.dataset.col || '0');
        return {row, col};
    }

    function handleCellKeydown(event: KeyboardEvent, rowIndex: number, colIndex: number) {
        const currentIndex = contentBlocks.findIndex(block => block.id === contentBlock.id);

        // Handle formatting shortcuts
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

        // Handle navigation
        if (event.key === 'Tab') {
            event.preventDefault();
            const maxCols = contentBlock.properties.tableData?.rows[0]?.length || 0;
            const maxRows = contentBlock.properties.tableData?.rows.length || 0;
            
            if (event.shiftKey) {
                // Move to previous cell
                if (colIndex > 0) {
                    focusCell(rowIndex, colIndex - 1);
                } else if (rowIndex > 0) {
                    focusCell(rowIndex - 1, maxCols - 1);
                }
            } else {
                // Move to next cell
                if (colIndex < maxCols - 1) {
                    focusCell(rowIndex, colIndex + 1);
                } else if (rowIndex < maxRows - 1) {
                    focusCell(rowIndex + 1, 0);
                }
            }
        } else if (event.key === 'Enter') {
            event.preventDefault();
            const maxRows = contentBlock.properties.tableData?.rows.length || 0;
            
            // Move to cell below or create new block if at bottom
            if (rowIndex < maxRows - 1) {
                focusCell(rowIndex + 1, colIndex);
            } else {
                // Create new paragraph block below table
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
            }
        } else if (event.key === 'ArrowUp') {
            if (rowIndex > 0) {
                event.preventDefault();
                focusCell(rowIndex - 1, colIndex);
            } else {
                // Go to previous block
                event.preventDefault();
                if (currentIndex > 0) {
                    const previousID = contentBlocks[currentIndex - 1].id;
                    const previousComponent = componentBlockRefs[previousID];
                    
                    if (previousComponent && typeof previousComponent.focus === 'function') {
                        previousComponent.focus();
                    }
                } else {
                    focusOnTitle();
                }
            }
        } else if (event.key === 'ArrowDown') {
            const maxRows = contentBlock.properties.tableData?.rows.length || 0;
            if (rowIndex < maxRows - 1) {
                event.preventDefault();
                focusCell(rowIndex + 1, colIndex);
            } else {
                // Go to next block
                event.preventDefault();
                if (currentIndex < contentBlocks.length - 1) {
                    const nextID = contentBlocks[currentIndex + 1].id;
                    const nextComponent = componentBlockRefs[nextID];
                    
                    if (nextComponent && typeof nextComponent.focus === 'function') {
                        nextComponent.focus();
                    }
                }
            }
        }

        saveWorkspace();
    }

    function handleKeydown(event: KeyboardEvent) {
        // This handles key events at the table level (when not in a specific cell)
        const currentIndex = contentBlocks.findIndex(block => block.id === contentBlock.id);

        if (event.key === 'ArrowUp') {
            event.preventDefault();
            if (currentIndex > 0) {
                const previousID = contentBlocks[currentIndex - 1].id;
                const previousComponent = componentBlockRefs[previousID];
                
                if (previousComponent && typeof previousComponent.focus === 'function') {
                    previousComponent.focus();
                }
            } else {
                focusOnTitle();
            }
        } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            if (currentIndex < contentBlocks.length - 1) {
                const nextID = contentBlocks[currentIndex + 1].id;
                const nextComponent = componentBlockRefs[nextID];
                
                if (nextComponent && typeof nextComponent.focus === 'function') {
                    nextComponent.focus();
                }
            }
        }
    }

    function addNewRow() {
        let newRow: string[] = []

        if (contentBlock.properties.tableData?.rows[0].length) {
            for (let i = 0; i < contentBlock.properties.tableData?.rows[0].length; i++) {
                newRow.push("")
            }
            contentBlock.properties.tableData?.rows.push(newRow);
            saveWorkspace();
        }
    }

    function addNewColumn() {
        if (contentBlock.properties.tableData?.rows) {
            for (let i = 0; i < contentBlock.properties.tableData?.rows.length; i++) {
                contentBlock.properties.tableData?.rows[i].push("");
            }
            saveWorkspace();
        }
    }

    function updateCurrentCell() {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            let container: Node | null = range.commonAncestorContainer;
            
            // Find the cell element
            while (container && container.nodeType !== Node.ELEMENT_NODE || (container as HTMLElement).tagName !== 'TD') {
                if (container) container = container.parentNode;
                if (container === tableElement) break;
            }
            
            if (container && (container as HTMLElement).tagName === 'TD') {
                currentCell = container as HTMLElement;
                updateFormattingState();
            }
        }
    }

    function handleSelectionChange() {
        updateCurrentCell();
    }

    function getCurrentFormattingSpan(node: Node, styleProperty: string, styleValue: string): HTMLElement | null {
        let currentNode: Node | null = node;
        
        while (currentNode && currentNode !== currentCell) {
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
        if (!selection || selection.rangeCount === 0 || !currentCell) return;
        
        const range = selection.getRangeAt(0);
        const startContainer = range.startContainer;
        
        bold = !!getCurrentFormattingSpan(startContainer, 'fontWeight', 'bold');
        italic = !!getCurrentFormattingSpan(startContainer, 'fontStyle', 'italic');
        underline = !!getCurrentFormattingSpan(startContainer, 'textDecoration', 'underline');
    }

    function applyFormatting(formatType: 'bold' | 'italic' | 'underline', isActive: boolean) {
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0 || !currentCell) return;
        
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

        if (currentCell) {
            // Update the table data
            const position = getCellPosition(currentCell);
            if (position && contentBlock.properties.tableData) {
                contentBlock.properties.tableData.rows[position.row][position.col] = currentCell.innerHTML;
            }
            
            setTimeout(() => {
                restoreCursorPosition();
                
                setTimeout(() => {
                    updateFormattingState();
                    saveWorkspace();
                }, 5);
            }, 5);
        }
    }

    function handleCellInput(event: Event, rowIndex: number, colIndex: number) {
        const target = event.target as HTMLElement;
        if (target && contentBlock.properties.tableData) {
            contentBlock.properties.tableData.rows[rowIndex][colIndex] = target.innerHTML;
            
            clearTimeout(saveTimeout);
            saveTimeout = setTimeout(() => {
                saveWorkspace();
            }, 100);
        }
    }

    function handleCellFocus(event: FocusEvent, rowIndex: number, colIndex: number) {
        const target = event.target as HTMLElement;
        currentCell = target;
        updateFormattingState();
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
    
    <div class="flex flex-col w-fit p-5">
        <div class="flex flex-row">
            <table
                bind:this={tableElement}
                class="border-collapse border border-gray-300 dark:border-[#404040] table-fixed w-full"
            >
                {#if contentBlock.properties.tableData?.hasHeaders}
                    <thead>    
                        <tr>
                            {#each contentBlock.properties.tableData.headers as header}
                                <th class="border border-gray-300 dark:border-[#404040]">{header}</th>
                            {/each}
                        </tr>
                    </thead>
                {/if}
                    <tbody>
                        {#each contentBlock.properties.tableData?.rows ?? [] as row, i}
                            <tr>
                                {#each row as item, j}
                                    {#if contentBlock.properties.tableData}
                                        <td
                                        data-row={i}
                                        data-col={j}
                                        contenteditable="plaintext-only"
                                        spellcheck="false"
                                        class="border outline-0 border-gray-400 dark:border-[#404040] p-1 break-words overflow-wrap-anywhere hyphens-auto w-1/4"
                                        bind:innerHTML={contentBlock.properties.tableData.rows[i][j]}
                                        oninput={(e) => handleCellInput(e, i, j)}
                                        onfocus={(e) => handleCellFocus(e, i, j)}
                                        onkeydown={(e) => handleCellKeydown(e, i, j)}
                                        >
                                        </td>
                                    {/if}
                                {/each}
                            </tr>
                        {/each}
                </tbody>
            </table>
            
            <div class="w-10" onmouseenter={() => showAddColumns = true} onmouseleave={() => showAddColumns = false}>
                {#if showAddColumns}
                    <button
                        transition:fade={{duration: 75}}
                        class="border-1 border-gray-400 dark:border-[#404040] text-xs px-1 ml-1 h-full rounded-xs"
                        onclick={() => addNewColumn()}
                    >
                        +
                    </button>
                {/if}
            </div>
        </div>
        <div class="h-[2rem]" style="width: {tableElement?.offsetWidth}px" onmouseenter={() => showAddRows = true} onmouseleave={() => showAddRows = false}>
            {#if showAddRows}
                <button 
                    transition:fade={{duration: 75}}
                    class="border-1 border-gray-400 dark:border-[#404040] mt-1 w-full text-xs"
                    onclick={() => addNewRow()}
                >
                    +
                </button>
            {/if}
        </div>
    </div>
</div>
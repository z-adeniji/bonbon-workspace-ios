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
    let showAddColumnsRows = $state(false)

    //bold italic underline stuff
    let bold = $state(false)
    let italic = $state(false)
    let underline = $state(false)

    let savedRange: Range | null = null;

    onMount(() => {
        if (!(contentBlock.properties.tableData)) {
            contentBlock.properties.tableData = {
                headers: [],
                rows: [["", ""]],
                hasHeaders: false
            };
        }
        componentBlockRefs[contentBlock.id] = {
            focus: focus
        };
        console.log(`Registered component ${contentBlock.id} with focus method`);
        console.log("table:", contentBlock.properties.tableData)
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
            
            //go to space below it
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();

            console.log("hoing up up up")
        } else if (event.key === 'ArrowDown') {
            event.preventDefault();

            console.log("going down down down")
        } else if (event.key === 'Backspace') {
            console.log("my brain hurts")
        }
    }

    function addNewRow() {
        let newRow: string[] = []

        if (contentBlock.properties.tableData?.rows[0].length)
        for (let i = 0; i < contentBlock.properties.tableData?.rows[0].length; i++ ) {
            newRow.push("")
        }
        contentBlock.properties.tableData?.rows.push(newRow)
    }

    function addNewColumn() {
        if (contentBlock.properties.tableData?.rows)
        for (let i = 0; i < contentBlock.properties.tableData?.rows.length; i++ ) {
            contentBlock.properties.tableData?.rows[i].push("")
        }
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

        if (isActive) {
            if (range.collapsed) {
                const span = document.createElement('span');
                span.style[styleProperty] = styleValue;
                span.appendChild(document.createTextNode('\u200B'));
                range.insertNode(span);
                
                savedRange = document.createRange();
                savedRange.setStart(span.firstChild!, 1);
                savedRange.collapse(true);
            } else {
                const selectedText = range.extractContents();
                const span = document.createElement('span');
                span.style[styleProperty] = styleValue;
                span.appendChild(selectedText);
                range.insertNode(span);
                
                selection.removeAllRanges();
            }
        } else {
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

        if (paragraphElement) {
            contentBlock.properties.text = paragraphElement.innerHTML;
            
            requestAnimationFrame(() => {
                restoreCursorPosition();
                saveWorkspace();
            });
        }
    }

    function handleInput() {
        if (paragraphElement) {
            contentBlock.properties.text = paragraphElement.innerHTML;
            saveWorkspace();
        }
    }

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
                    const range = document.createRange();
                    range.selectNodeContents(paragraphElement);
                    range.collapse(false);
                    selection.removeAllRanges();
                    selection.addRange(range);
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
    
    <div class="flex flex-col w-fit p-5" onmouseenter={() => showAddColumnsRows = true} onmouseleave={() => showAddColumnsRows = false}>
        <div class="flex flex-row">
            <table
                class="border-collapse border border-gray-300 dark:border-[#404040]"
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
                                        id={i + "," + j}
                                        contenteditable
                                        class="border outline-0 border-gray-400 dark:border-[#404040] p-1 min-w-30"
                                        bind:innerHTML={contentBlock.properties.tableData.rows[i][j]}
                                    >
                                    </td>
                                {/if}
                            {/each}
                        </tr>
                    {/each}
                </tbody>
            </table>
            {#if showAddColumnsRows}
                <button class="bg-red-50 transition hover:bg-red-200 px-2" onclick={() => addNewColumn()}>+</button>
            {/if}
        </div>
        {#if showAddColumnsRows}
            <button class="bg-red-50 transition hover:bg-red-200" onclick={() => addNewRow()}>+</button>
        {/if}
    </div>
</div>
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
                                <td id={i + "," + j} contenteditable class="border outline-0 border-gray-400 dark:border-[#404040] p-1 min-w-30">{item}</td>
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
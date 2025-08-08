<script lang="ts">
    import BlockSelector from './BlockSelector.svelte';
    import { onMount, onDestroy } from 'svelte';
    
    let { 
        contentBlocks = $bindable(), 
        componentBlockRefs = $bindable(), 
        contentBlock = $bindable(),  
        saveWorkspace = () => {} ,
        loadNotes = () => {},
        openNote = (noteId: string) => {}
    }: { 
        contentBlocks: ContentBlock[];
        componentBlockRefs: { [key: string]: any };
        contentBlock: ContentBlock; 
        saveWorkspace: () => void;
        loadNotes: () => void;
        openNote: (noteId: string) => void;
    } = $props();

    let noteTitle = $state("")
    let dateModified: string = $state("")
    let showBlockSelector = $state(false);
    let showNoteSelector = $state(true);
    let availableNotes: NoteData[] = $state([]);
    let selectedNote: NoteData | null = $state(null);
    let isBlockSelectorOpen = $state(false)

    function handleNotePicked(note: NoteData) {
        showNoteSelector = false
        selectedNote = note
        noteTitle = selectedNote.title
        contentBlock.id = note.id

        const swiftDate = new Date(note.modifiedDate)
        const formattedDate = new Intl.DateTimeFormat("en-GB", {
            day: '2-digit',
            month: "short",
            year: "numeric"
        }).format(swiftDate)
        dateModified = formattedDate
        saveWorkspace()
    }

    onMount(() => {
        componentBlockRefs[contentBlock.id] = {
            focus: focus
        };
        console.log(`Registered component ${contentBlock.id} with focus method`);
        
        if (loadNotes) {
            loadNotes();
            console.log('Notes loaded for Note component');
        }
        
        (window as any).notifyNoteComponentsOfAvailableNotes = (notes: NoteData[]) => {
            availableNotes = notes;
            console.log(`Note component ${contentBlock.id} received ${notes.length} notes`);
            console.log(`\n\n Notes: ${JSON.stringify(notes)}`);
            
            if (availableNotes.some(note => note.id === contentBlock.id)) {
                const matchingNote = availableNotes.find(note => note.id === contentBlock.id);
                if (matchingNote) {
                    console.log(`Found matching note: ${matchingNote.title}`);
                    handleNotePicked(matchingNote);
                }
            } else {
                console.log(`No matching note found for block ID: ${contentBlock.id}`);
            }
        };
    });

    onDestroy(() => {
        delete componentBlockRefs[contentBlock.id];
        console.log(`Unregistered component ${contentBlock.id}`);
    });
</script>

<div
    class={`w-full transition rounded-sm group relative ${showBlockSelector ? 'dark:bg-[#202020] bg-gray-50' : ''}`}
    id={contentBlock.id} 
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
    
    <div class="flex flex-row m-5">
        {#if !showNoteSelector}
            <div
                class="flex flex-col justify-end items-start w-50 h-70 shadow-lg rounded-sm cursor-pointer outline outline-stone-200 dark:outline-[#404040]"
                onclick={() => {
                    if (selectedNote) openNote(selectedNote.id)
                }}
            >
                <canvas class="w-full h-full">
                    drawing preview
                </canvas>
                <div class="flex justify-between items-center w-full">
                    <h4 id="noteTitle" class="text-wrap ml-4 py-2">{noteTitle.substring(0, 10)}{noteTitle.length > 9 ? "..." : ""}</h4>
                    <p class="text-sm mr-4 py-2">{dateModified}</p>
                </div>
            </div>
        {:else}
            <div class="flex flex-col items-center m-2 rounded-sm bg-white dark:bg-[#141414] outline outline-stone-200 dark:outline-[#404040] overflow-hidden w-80 shadow-lg">
                <h4>Available Notes</h4>
                <div class="w-full h-[1px] bg-white dark:bg-[#141414]"></div>
                {#if availableNotes.length > 0}
                    {#each availableNotes as availableNote}
                        <button class="flex flex-row justify-between items-center transition w-full h-10 px-3 hover:bg-gray-200 hover:dark:bg-[#101010]" onclick={() => handleNotePicked(availableNote)}>
                            <p class="text-sm font-medium">{availableNote.title}</p>
                            <p class="text-xs">{availableNote.modifiedDate}</p>
                        </button>
                    {/each}
                {:else}
                    <div class="flex flex-row justify-center items-center w-full h-10 px-3">
                        <p class="text-sm font-medium">Unable to find anything...</p>
                    </div>
                {/if}
            </div>
        {/if}
    </div>
</div>
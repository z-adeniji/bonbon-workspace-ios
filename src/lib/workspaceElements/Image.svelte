<script lang="ts">
    import BlockSelector from './BlockSelector.svelte';
    import { onMount, onDestroy } from 'svelte';
    
    let {
        contentBlocks = $bindable(),
        componentBlockRefs = $bindable(),
        contentBlock = $bindable(),
        saveWorkspace = () => {} ,
    }: {
        contentBlocks: ContentBlock[];
        componentBlockRefs: { [key: string]: any };
        contentBlock: ContentBlock;
        saveWorkspace: () => void;
    } = $props();
    
    let showBlockSelector = $state(false);
    let showImageSelector = $state(true);
    let isBlockSelectorOpen = $state(false)
    let selectedImage = $state();
    let imageUrl = $state('');
    // svelte-ignore non_reactive_update
    let fileInput: HTMLInputElement;
    
    function handleFileChange(event: Event) {
        const target = event.target as HTMLInputElement;
        const file = target.files?.[0];
        if (file) {
            selectedImage = file;
            imageUrl = URL.createObjectURL(file);
            showImageSelector = false;
            saveWorkspace();
        }
    }
    
    function focus() {
        // Focus implementation if needed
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
        {#if showImageSelector}
            <div 
                class="flex flex-col items-center justify-center w-80 h-48 rounded-sm bg-white dark:bg-[#141414] outline-dashed outline-2 outline-stone-300 dark:outline-[#404040] hover:outline-stone-400 hover:dark:outline-[#505050] transition-colors cursor-pointer"
                onclick={() => fileInput.click()}
            >
                <div class="flex flex-col items-center space-y-2">
                    <svg class="w-8 h-8 text-stone-400 dark:text-stone-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
                    </svg>
                    <p class="text-sm text-stone-600 dark:text-stone-400">Click to upload an image</p>
                    <p class="text-xs text-stone-400 dark:text-stone-500">or drag and drop</p>
                </div>
                <input bind:this={fileInput} type="file" accept="image/*" class="hidden" onchange={handleFileChange}>
            </div>
        {:else}
            <div class="flex flex-col items-start cursor-pointer w-fit h-fit">
                <img src={imageUrl} alt="Uploaded" class="w-fit h-fit object-cover rounded-t-sm">
                <div class="flex justify-between items-center w-full p-3">
                    <button 
                        class="text-xs text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-300"
                        onclick={() => {
                            showImageSelector = true;
                            selectedImage = null;
                            imageUrl = '';
                        }}
                    >
                        Replace
                    </button>
                </div>
            </div>
        {/if}
    </div>
</div>
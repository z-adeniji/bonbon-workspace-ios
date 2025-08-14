<script lang="ts">
    import { onMount } from 'svelte';
    import { LoaderCircle } from '@lucide/svelte';
    import { Tween } from 'svelte/motion';
    import { cubicOut } from 'svelte/easing';

    import Paragraph from '$lib/workspaceElements/Paragraph.svelte';
    import Heading from '$lib/workspaceElements/Heading.svelte';
    import BulletedList from '$lib/workspaceElements/BulletedList.svelte';
	import NumberedList from '$lib/workspaceElements/NumberedList.svelte';
    import TodoList from '$lib/workspaceElements/TodoList.svelte';
	import Note from '$lib/workspaceElements/Note.svelte';
	import Table from '$lib/workspaceElements/Table.svelte';
	import Image from '$lib/workspaceElements/Image.svelte';

    let title = $state("Title");
    let contentBlocks: any[] = $state([]);
    let availableNotes: NoteData[] = $state([]);
    let font = $state("sans");

    let isLoaded = $state(true);
    let isSaving = $state(false);
    let isUpdatingFromSwift = $state(false);
    
    let componentBlockRefs: { [key: string]: any } = $state({});
    let previousBlockIds = new Set<string>();

    let isPageFullscreen = $state(true)
    let pageWidth = $state(new Tween(60, {
		duration: 400,
		easing: cubicOut
	}));

    pageWidth.set(60)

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

    function updateWorkspace(workspaceData: WorkspaceData) {
        console.log('Received workspace data:', workspaceData);
        
        if (contentBlocks.length > 0 && (workspaceData.contentBlocks || []).length === 0) {
            console.log('Ignoring empty workspace update - likely circular call');
            return;
        }
        
        isUpdatingFromSwift = true;
        
        title = workspaceData.title || "Title";
        contentBlocks = workspaceData.contentBlocks || [];
        font = workspaceData.font || "sans"
        isPageFullscreen = workspaceData.isPageFullscreen || false

        pageWidth.target = isPageFullscreen ? 100 : 60;
        
        isLoaded = true;
        console.log('Workspace updated:', { title, contentBlocks, font });
        
        setTimeout(() => {
            isUpdatingFromSwift = false;
        }, 100);
    }

    function serializeContentBlocks(blocks: any[]): ContentBlock[] {
        return blocks.map(block => ({
            id: block.id || '',
            type: block.type || '',
            properties: {
                title: block.properties?.title || '',
                text: block.properties?.text || '',
                level: block.properties?.level || 0,
                checked: block.properties?.checked || false,
                imageUrl: block.properties?.imageUrl || '',
                tableData: block.properties?.tableData || null
            },
            content: Array.isArray(block.content) ? block.content : [],
            parent: block.parent || undefined
        }));
    }

    function saveWorkspace() {
        if (isSaving || isUpdatingFromSwift) return;

        isSaving = true;

        let titleElement = document.getElementById("title");
        if (titleElement) title = titleElement?.innerText

        const serializedBlocks = serializeContentBlocks(contentBlocks);
        
        const workspaceData: WorkspaceData = {
			title: title || "Title",
			contentBlocks: serializedBlocks,
			modifiedDate: new Date().toLocaleString(),
			font: font || "sans",
            isPageFullscreen: isPageFullscreen || false
		};

        console.log("workspace:", workspaceData)

        try {
            if ((window as any).webkit?.messageHandlers?.workspaceHandler) {
                const cleanData = JSON.parse(JSON.stringify({
                    action: 'save',
                    workspace: workspaceData
                }));
                
                console.log('Clean data being sent to Swift:', cleanData);
                
                (window as any).webkit.messageHandlers.workspaceHandler.postMessage(cleanData);
                console.log('✅ Workspace saved successfully:', workspaceData);
            } else {
                console.error('workspaceHandler not available');
            }
        } catch (err) {
            console.error("Save failed:", err);
        } finally {
            isSaving = false;
        }
    }

    function handleKeydown(event: KeyboardEvent) {
        if (event.key === 'Enter') {
            event.preventDefault();
        
            const newBlock: ContentBlock = {
                id: generateUUID(),
                type: 'paragraph',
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

            contentBlocks = [newBlock, ...contentBlocks];

            saveWorkspace();
            
            setTimeout(() => {
                const paragraphComponent = componentBlockRefs[newBlock.id];
                
                if (paragraphComponent && typeof paragraphComponent.focus === 'function') {
                    paragraphComponent.focus();
                }
            }, 10);
        } else if (event.key === 'ArrowDown') {
            event.preventDefault();
                const nextID = contentBlocks[0].id;
                const NumberedListComponent = componentBlockRefs[nextID];
                
                if (NumberedListComponent && typeof NumberedListComponent.focus === 'function') {
                    NumberedListComponent.focus();
            }
        }
    }

    function loadNotes() {
        try {
            if ((window as any).webkit?.messageHandlers?.workspaceHandler) {
                const message = {
                    action: 'loadNotes'
                };
                
                console.log('Calling loadNotes from Swift');
                (window as any).webkit.messageHandlers.workspaceHandler.postMessage(message);
            } else {
                console.error('workspaceHandler not available');
            }
        } catch (err) {
            console.error("Load notes failed:", err);
        }
    }

    function openNote(noteID: string) {
        try {
            if ((window as any).webkit?.messageHandlers?.workspaceHandler) {
                const message = {
                    action: 'openNote',
                    noteID: noteID
                };
                console.log('Opening Note:', noteID);
                (window as any).webkit.messageHandlers.workspaceHandler.postMessage(message);
            } else {
                console.error('workspaceHandler not available');
            }
        } catch {
            console.error("Opening Note failed: err")
        }
    }

    function handleNotesResponse(response: any) {
        console.log('Received notes from Swift:', response);
        
        if (response.action === 'notesLoaded') {
            availableNotes = response.notes || [];
            console.log(`Loaded ${availableNotes.length} notes from Swift`);
            
            // Notify any Note components that notes are available
            if ((window as any).notifyNoteComponentsOfAvailableNotes) {
                (window as any).notifyNoteComponentsOfAvailableNotes(availableNotes);
            }
        }
    }

    function loadFont(response: any) {
        if (response.action === 'fontLoaded') {
            font = response.font
            console.log(`style="font-family: var(--font-${font});"`)
            saveWorkspace()
        }
    }

    function changePageWidth(response: any) {
        console.log("changing page width")
        console.log("response:", response)
        if (response.action === 'changePageWidth') {
            isPageFullscreen = response.fullscreen

            //change page size
            pageWidth.target = isPageFullscreen ? 100 : 60;
            saveWorkspace()
        }
    }

    $effect(() => {
        const currentIds = new Set(contentBlocks.map(block => block.id));
        
        previousBlockIds.forEach(id => {
            if (!currentIds.has(id) && componentBlockRefs[id]) {
                delete componentBlockRefs[id];
                console.log(`Cleaned up ref for removed block: ${id}`);
            }
        });
        
        // Update previous IDs for next comparison
        previousBlockIds = currentIds;
    });

    onMount(() => {
        
        console.log('Svelte component mounting...');
        
        (window as any).updateWorkspace = updateWorkspace;
        (window as any).saveWorkspace = saveWorkspace;
        (window as any).loadNotes = loadNotes;
        (window as any).handleNotesResponse = handleNotesResponse;
        (window as any).openNote = openNote;
        (window as any).loadFont = loadFont;
        (window as any).changePageWidth = changePageWidth;

        console.log('Functions registered on window:', {
            updateWorkspace: typeof (window as any).updateWorkspace,
            saveWorkspace: typeof (window as any).saveWorkspace,
            loadNotes: typeof (window as any).loadNotes,
            handleNotesResponse: typeof (window as any).handleNotesResponse,
            openNote: typeof (window as any).openNote,
            loadFont: typeof (window as any).loadFont,
            changePageWidth: typeof (window as any).changePageWidth
        });

        console.log('Svelte component mounted and ready');
        
        try {
            if ((window as any).webkit?.messageHandlers?.workspaceHandler) {
                (window as any).webkit.messageHandlers.workspaceHandler.postMessage({
                    action: 'svelteReady'
                });
            }
        } catch (err) {
            console.error("Failed to notify Swift:", err);
        }
    });

    function getFontFamily(fontName: string): string {
        switch(fontName) {
            case 'sans': return 'var(--font-sans)';
            case 'mono': return 'var(--font-mono)';
            case 'serif': return 'var(--font-serif)';
            default: return 'var(--font-sans)';
        }
    }
</script>

<div
    class="w-full h-full flex flex-col items-center dark:bg-[#141414] bg-white overflow-auto"
    style="font-family: {getFontFamily(font)};"
>
    {#if isLoaded}
        <div
            class={`p-20 w-full h-full mb-75`}
            style="width: {pageWidth.current}%;"
        >
            <div class="">
                <h1 class="max-w-full dark:text-white text-[#141414]" id="title" contenteditable="plaintext-only" onkeydown={handleKeydown} bind:innerText={title}></h1>
            </div>
            
            <!--Main Text Area-->
            <div oninput={saveWorkspace} class="outline-0">
                {#each contentBlocks as contentBlock, i}
                    {#if contentBlock.type == "paragraph"}
                        <Paragraph 
                            bind:contentBlocks = {contentBlocks}
                            bind:componentBlockRefs = {componentBlockRefs}
                            bind:contentBlock = {contentBlocks[i]}
                            saveWorkspace={saveWorkspace}
                        />
                    {:else if contentBlock.type == "heading"}
                        <Heading
                            bind:contentBlocks = {contentBlocks}
                            bind:componentBlockRefs = {componentBlockRefs}
                            bind:contentBlock = {contentBlocks[i]}
                            saveWorkspace={saveWorkspace}
                        />
                    {:else if contentBlock.type == "bulletedList"}
                        <BulletedList
                            bind:contentBlocks = {contentBlocks}
                            bind:componentBlockRefs = {componentBlockRefs}
                            bind:contentBlock = {contentBlocks[i]}
                            saveWorkspace={saveWorkspace}
                        />
                    {:else if contentBlock.type == "numberedList"}
                        <NumberedList
                            bind:contentBlocks = {contentBlocks}
                            bind:componentBlockRefs = {componentBlockRefs}
                            bind:contentBlock = {contentBlocks[i]}
                            saveWorkspace={saveWorkspace}
                        />
                    {:else if contentBlock.type == "todoList"}
                        <TodoList
                            bind:contentBlocks = {contentBlocks}
                            bind:componentBlockRefs = {componentBlockRefs}
                            bind:contentBlock = {contentBlocks[i]}
                            saveWorkspace={saveWorkspace}
                        />
                    {:else if contentBlock.type == "note"}
                        <Note
                            bind:contentBlocks = {contentBlocks}
                            bind:componentBlockRefs = {componentBlockRefs}
                            bind:contentBlock = {contentBlocks[i]}
                            saveWorkspace={saveWorkspace}
                            loadNotes={loadNotes}
                            openNote={openNote}
                        />
                    {:else if contentBlock.type == "table"}
                        <Table
                            bind:contentBlocks = {contentBlocks}
                            bind:componentBlockRefs = {componentBlockRefs}
                            bind:contentBlock = {contentBlocks[i]}
                            saveWorkspace={saveWorkspace}
                        />
                    {:else if contentBlock.type == "image"}
                        <Image
                            bind:contentBlocks = {contentBlocks}
                            bind:componentBlockRefs = {componentBlockRefs}
                            bind:contentBlock = {contentBlocks[i]}
                            saveWorkspace={saveWorkspace}
                        />
                    {/if}
                {/each}
            </div>
        </div>
    {:else}
        <div class="w-full flex items-center justify-center h-full">
            <div class="text-gray-500 text-2xl">Loading workspace...</div>
            <div class="animate-spin ml-3">
                <LoaderCircle size={30} color="#6b7280"/>
            </div>
        </div>
    {/if}
</div>
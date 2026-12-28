<!--
This program is free software: you can redistribute it and/or modify it under
the terms of the GNU General Public License as published by the Free Software
Foundation, either version 3 of the License, or (at your option) any later
version.

This program is distributed in the hope that it will be useful, but WITHOUT
ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS
FOR A PARTICULAR PURPOSE. See the GNU General Public License for more
details.

You should have received a copy of the GNU General Public License along with
this program. If not, see <https://www.gnu.org/licenses/>.
-->

<script lang="ts">
  import { Button } from "#lib/components/ui/button/index.js"
  import * as Dialog from "#lib/components/ui/dialog/index.js"
  import { keyboardContext } from "#lib/keyboard/index.js"
  import { toast } from "svelte-sonner"
  import {
    parseExportedProfile,
    writeProfile,
    type ParsedProfile,
  } from "../exported-profile/exported-profile"
  import { profileSectionNames } from "../exported-profile/schema"
  import { keyboardDataContext } from "../state/keyboard-data.svelte"

  const keyboard = keyboardContext.get()
  const keyboardData = keyboardDataContext.get()

  let fileRef: HTMLInputElement | null = $state(null)

  let open = $state(false)
  let isWriting = $state(false)
  let progress = $state("")
  let profile = $state(0)
  let parsedProfile: ParsedProfile = $state.raw({
    sections: {},
    invalidSections: [],
  })

  export function selectFile(selectedProfile: number) {
    if (!fileRef) return
    profile = selectedProfile
    fileRef.value = ""
    fileRef.click()
  }

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    try {
      parsedProfile = parseExportedProfile(
        keyboard,
        JSON.parse(await file.text()),
      )
    } catch (err) {
      if (err instanceof SyntaxError) {
        toast.error("The selected file is not a valid JSON.")
      } else {
        toast.error(err instanceof Error ? err.message : String(err))
      }
      return
    }

    if (parsedProfile.invalidSections.length === 0) {
      await importProfile()
    } else {
      isWriting = false
      open = true
    }
  }

  const importProfile = async () => {
    const { sections, invalidSections } = parsedProfile
    isWriting = true
    open = true
    try {
      await writeProfile(
        keyboard,
        profile,
        sections,
        (section, index, total) => {
          progress = `Writing ${profileSectionNames[section]} (${index + 1} of ${total})`
        },
      )
      const names = invalidSections.map(
        ({ section }) => profileSectionNames[section],
      )
      toast.success(
        names.length === 0
          ? `Successfully imported Profile ${profile}.`
          : `Successfully imported Profile ${profile} without ${names.join(", ")}.`,
      )
    } catch (err) {
      console.error(err)
      toast.error(err instanceof Error ? err.message : String(err))
    } finally {
      open = false
      keyboardData.refetchProfile(profile)
    }
  }
</script>

<input
  bind:this={fileRef}
  accept="application/json"
  aria-hidden="true"
  hidden
  onchange={(e) => handleFile(e.currentTarget.files?.[0])}
  type="file"
/>
<Dialog.Root bind:open>
  <Dialog.Content
    escapeKeydownBehavior={isWriting ? "ignore" : "close"}
    interactOutsideBehavior={isWriting ? "ignore" : "close"}
    showCloseButton={!isWriting}
  >
    {#if isWriting}
      <Dialog.Header>
        <Dialog.Title>Importing Profile {profile}</Dialog.Title>
        <Dialog.Description aria-live="polite">{progress}</Dialog.Description>
      </Dialog.Header>
    {:else}
      <Dialog.Header>
        <Dialog.Title>Import Profile {profile}?</Dialog.Title>
        <Dialog.Description>
          The following sections are invalid and will not be imported.
        </Dialog.Description>
      </Dialog.Header>
      <ul class="grid gap-2">
        {#each parsedProfile.invalidSections as { section, message } (section)}
          <li class="grid wrap-anywhere">
            <span class="font-medium">{profileSectionNames[section]}</span>
            <span class="text-muted-foreground">{message}</span>
          </li>
        {/each}
      </ul>
      <Dialog.Footer>
        <Dialog.Close>
          {#snippet child({ props })}
            <Button size="sm" variant="outline" {...props}>Cancel</Button>
          {/snippet}
        </Dialog.Close>
        <Button onclick={importProfile} size="sm">Import the Rest</Button>
      </Dialog.Footer>
    {/if}
  </Dialog.Content>
</Dialog.Root>

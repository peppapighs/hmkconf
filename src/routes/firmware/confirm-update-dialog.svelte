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
  import type {
    FirmwareFile,
    FirmwareMetadata,
  } from "#lib/libhmk/firmware-file.js"

  let {
    open = $bindable(false),
    firmwareFile,
    otherKeyboard,
    onConfirm,
  }: {
    open?: boolean
    firmwareFile: FirmwareFile | null
    otherKeyboard: FirmwareMetadata | null
    onConfirm: () => void
  } = $props()
</script>

<Dialog.Root bind:open>
  <Dialog.Content>
    <Dialog.Header>
      <Dialog.Title>Flash Firmware?</Dialog.Title>
      <Dialog.Description>
        Are you sure you want to flash this firmware? It may not be for your
        keyboard.
      </Dialog.Description>
    </Dialog.Header>
    <ul class="grid list-disc gap-2 pl-4 text-sm wrap-anywhere">
      {#if !firmwareFile?.metadata}
        <li>The keyboard is not recognized.</li>
      {:else if otherKeyboard}
        <li>
          {#if firmwareFile.metadata.name !== otherKeyboard.name}
            The firmware is for {firmwareFile.metadata.name}, not {otherKeyboard.name}.
          {:else}
            The firmware is for a different version of {otherKeyboard.name}.
          {/if}
        </li>
      {/if}
      {#if !firmwareFile?.chipFamily}
        <li>The chip is not recognized.</li>
      {/if}
    </ul>
    <Dialog.Footer>
      <Dialog.Close>
        {#snippet child({ props })}
          <Button size="sm" variant="outline" {...props}>Cancel</Button>
        {/snippet}
      </Dialog.Close>
      <Dialog.Close onclick={() => onConfirm()}>
        {#snippet child({ props })}
          <Button size="sm" {...props}>Flash Firmware</Button>
        {/snippet}
      </Dialog.Close>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>

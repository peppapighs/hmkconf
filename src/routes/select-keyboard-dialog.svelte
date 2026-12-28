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
  import { displayUInt16 } from "#lib/integer.js"

  let {
    open = $bindable(false),
    hidDevices,
    onSelect,
    onSelectAnother,
  }: {
    open?: boolean
    hidDevices: HIDDevice[]
    onSelect: (hidDevice: HIDDevice) => void
    onSelectAnother: () => void
  } = $props()
</script>

<Dialog.Root bind:open>
  <Dialog.Content>
    <Dialog.Header>
      <Dialog.Title>Select Keyboard</Dialog.Title>
      <Dialog.Description>
        Choose the keyboard you want to connect to.
      </Dialog.Description>
    </Dialog.Header>
    <div class="flex max-h-80 flex-col gap-2 overflow-y-auto">
      {#each hidDevices as hidDevice (hidDevice)}
        <Dialog.Close onclick={() => onSelect(hidDevice)}>
          {#snippet child({ props })}
            <Button class="justify-between" variant="outline" {...props}>
              <span class="truncate">{hidDevice.productName}</span>
              <span class="font-mono text-xs text-muted-foreground">
                {displayUInt16(hidDevice.vendorId)}
                {displayUInt16(hidDevice.productId)}
              </span>
            </Button>
          {/snippet}
        </Dialog.Close>
      {/each}
    </div>
    <Dialog.Footer>
      <Dialog.Close onclick={() => onSelectAnother()}>
        {#snippet child({ props })}
          <Button size="sm" {...props}>Select Another</Button>
        {/snippet}
      </Dialog.Close>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>

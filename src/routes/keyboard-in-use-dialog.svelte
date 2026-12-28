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

  let {
    open = $bindable(false),
    hidDevice,
    onUseHere,
    onSelectAnother,
  }: {
    open?: boolean
    hidDevice: HIDDevice | null
    onUseHere: () => void
    onSelectAnother: () => void
  } = $props()
</script>

<Dialog.Root bind:open>
  <Dialog.Content>
    <Dialog.Header>
      <Dialog.Title>Keyboard In Use</Dialog.Title>
      <Dialog.Description>
        {hidDevice?.productName || "This keyboard"} is open in another tab.
      </Dialog.Description>
    </Dialog.Header>
    <Dialog.Footer>
      <Dialog.Close>
        {#snippet child({ props })}
          <Button size="sm" variant="outline" {...props}>Cancel</Button>
        {/snippet}
      </Dialog.Close>
      <Dialog.Close onclick={() => onSelectAnother()}>
        {#snippet child({ props })}
          <Button size="sm" variant="outline" {...props}>Select Another</Button>
        {/snippet}
      </Dialog.Close>
      <Dialog.Close onclick={() => onUseHere()}>
        {#snippet child({ props })}
          <Button size="sm" {...props}>Use Here</Button>
        {/snippet}
      </Dialog.Close>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>

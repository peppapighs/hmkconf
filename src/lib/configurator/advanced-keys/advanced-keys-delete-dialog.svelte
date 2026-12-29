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
  import {
    defaultAdvancedKey,
    type HMK_AdvancedKey,
  } from "#lib/libhmk/advanced-keys.js"
  import type { ComponentProps } from "svelte"
  import { keyboardDataContext } from "../state/keyboard-data.svelte"
  import { advancedKeysStateContext } from "./context.svelte"
  import { getAdvancedKeyMetadata } from "./metadata"

  let {
    open = $bindable(false),
    children,
    child,
    index,
    advancedKey,
    ...props
  }: ComponentProps<typeof Dialog.Trigger> & {
    open?: boolean
    index: number
    advancedKey: HMK_AdvancedKey
  } = $props()

  const advancedKeysState = advancedKeysStateContext.get()
  const { index: currentIndex } = $derived(advancedKeysState)

  const keyboardData = keyboardDataContext.get()

  const { title } = $derived(getAdvancedKeyMetadata(advancedKey.action.type))
</script>

<Dialog.Root bind:open>
  {#if children || child}
    <Dialog.Trigger {child} {...props}>{@render children?.()}</Dialog.Trigger>
  {/if}
  <Dialog.Content>
    <Dialog.Header>
      <Dialog.Title>Remove this {title} binding?</Dialog.Title>
      <Dialog.Description>
        Are you sure you want to remove this binding?
      </Dialog.Description>
    </Dialog.Header>
    <Dialog.Footer>
      <Dialog.Close>
        {#snippet child({ props })}
          <Button size="sm" variant="outline" {...props}>Cancel</Button>
        {/snippet}
      </Dialog.Close>
      <Dialog.Close
        onclick={() => {
          void keyboardData.advancedKeys.set({
            offset: index,
            data: [defaultAdvancedKey],
          })
          if (index === currentIndex) {
            advancedKeysState.setIndex(null)
          }
        }}
      >
        {#snippet child({ props })}
          <Button size="sm" variant="destructive" {...props}>Remove</Button>
        {/snippet}
      </Dialog.Close>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>

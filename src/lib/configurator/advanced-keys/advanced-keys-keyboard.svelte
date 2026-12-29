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
  import * as KeycodeButton from "#lib/components/keycode-button/index.js"
  import {
    HMK_AKType,
    type HMK_AdvancedKey,
  } from "#lib/libhmk/advanced-keys.js"
  import { Toggle } from "bits-ui"
  import { KeyboardEditorKeyboard } from "../keyboard-editor"
  import { keyboardDataContext } from "../state/keyboard-data.svelte"
  import AdvancedKeysDeleteDialog from "./advanced-keys-delete-dialog.svelte"
  import { advancedKeysStateContext } from "./context.svelte"
  import { getAdvancedKeyMetadata } from "./metadata"

  const advancedKeysState = advancedKeysStateContext.get()
  const { layer, index, create } = $derived(advancedKeysState)

  const keyboardData = keyboardDataContext.get()
  const { current: advancedKeys } = $derived(keyboardData.advancedKeys)
  const { current: keymap } = $derived(keyboardData.keymap)

  let deleteOpen = $state(false)
  let deleteTarget: { index: number; advancedKey: HMK_AdvancedKey } | null =
    $state.raw(null)

  const { disabled, advancedKeymap, indexMatrix } = $derived.by(() => {
    if (!advancedKeys || !keymap) {
      return { disabled: true } as const
    }

    const advancedKeymap = keymap.map((row) => [...row])
    const indexMatrix: (number | null)[][] = keymap.map((row) =>
      Array(row.length).fill(null),
    )
    for (let i = 0; i < advancedKeys.length; i++) {
      const { layer, key, action } = advancedKeys[i]
      if (action.type === HMK_AKType.NONE) continue

      const keys = [key]
      if (action.type === HMK_AKType.NULL_BIND) {
        keys.push(action.secondaryKey)
      }

      const { keycodes } = getAdvancedKeyMetadata(action.type)
      for (let j = 0; j < keys.length; j++) {
        advancedKeymap[layer][keys[j]] = keycodes[j]
        indexMatrix[layer][keys[j]] = i
      }
    }

    return { disabled: false, advancedKeymap, indexMatrix } as const
  })
</script>

<KeyboardEditorKeyboard
  onDeselect={() =>
    create === null
      ? advancedKeysState.setIndex(null)
      : advancedKeysState.createClearKeys()}
>
  {#snippet keyGenerator(key)}
    {#if disabled}
      <KeycodeButton.Skeleton />
    {:else}
      <Toggle.Root
        bind:pressed={
          () =>
            create === null
              ? index !== null && index === indexMatrix[layer][key]
              : create.keys.includes(key),
          (v) =>
            create === null
              ? advancedKeysState.setIndex(v ? indexMatrix[layer][key] : null)
              : advancedKeysState.createSetKey(key)
        }
        disabled={create === null
          ? indexMatrix[layer][key] === null
          : indexMatrix[layer][key] !== null ||
            (!create.keys.includes(key) &&
              create.keys.every((key) => key !== null))}
        oncontextmenu={(e) => {
          const index = indexMatrix[layer][key]
          if (create !== null || index === null || !advancedKeys) return
          e.preventDefault()
          deleteTarget = { index, advancedKey: advancedKeys[index] }
          deleteOpen = true
        }}
      >
        {#snippet child({ props })}
          <KeycodeButton.Root keycode={advancedKeymap[layer][key]} {...props} />
        {/snippet}
      </Toggle.Root>
    {/if}
  {/snippet}
</KeyboardEditorKeyboard>
{#if deleteTarget}
  <AdvancedKeysDeleteDialog bind:open={deleteOpen} {...deleteTarget} />
{/if}

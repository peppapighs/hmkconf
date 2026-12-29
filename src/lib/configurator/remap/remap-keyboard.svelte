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
  import { Keycode } from "#lib/libhmk/keycodes.js"
  import { numberNullable, stringNullable } from "#lib/utils.js"
  import { ToggleGroup } from "bits-ui"
  import { KeyboardEditorKeyboard } from "../keyboard-editor"
  import { keyboardDataContext } from "../state/keyboard-data.svelte"
  import { remapStateContext } from "./context.svelte"

  const remapState = remapStateContext.get()
  const { layer, key } = $derived(remapState)

  const keyboardData = keyboardDataContext.get()
  const { current: keymap } = $derived(keyboardData.keymap)
</script>

<ToggleGroup.Root
  bind:value={
    () => stringNullable(key), (v) => (remapState.key = numberNullable(v))
  }
  type="single"
>
  {#snippet child({ props })}
    <KeyboardEditorKeyboard
      data-keycode-target
      onDeselect={() => (remapState.key = null)}
      {...props}
    >
      {#snippet keyGenerator(key)}
        {#if !keymap}
          <KeycodeButton.Skeleton />
        {:else}
          <ToggleGroup.Item
            oncontextmenu={(e) => {
              e.preventDefault()
              void keyboardData.keymap.set({
                layer,
                offset: key,
                data: [Keycode.KC_NO],
              })
            }}
            value={String(key)}
          >
            {#snippet child({ props })}
              <KeycodeButton.Root
                keycode={keymap[layer][key]}
                showTooltip
                {...props}
              />
            {/snippet}
          </ToggleGroup.Item>
        {/if}
      {/snippet}
    </KeyboardEditorKeyboard>
  {/snippet}
</ToggleGroup.Root>

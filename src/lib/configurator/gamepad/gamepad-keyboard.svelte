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
  import { gamepadButtonToKeycode } from "#lib/keycodes/gamepad/index.js"
  import { HMK_GamepadButton } from "#lib/libhmk/gamepad.js"
  import { numberNullable, stringNullable } from "#lib/utils.js"
  import { ToggleGroup } from "bits-ui"
  import { KeyboardEditorKeyboard } from "../keyboard-editor"
  import { keyboardDataContext } from "../state/keyboard-data.svelte"
  import { gamepadStateContext } from "./context.svelte"

  const gamepadState = gamepadStateContext.get()
  const { key } = $derived(gamepadState)

  const keyboardData = keyboardDataContext.get()
  const { current: gamepadButtons } = $derived(keyboardData.gamepadButtons)
  const { current: keymap } = $derived(keyboardData.keymap)
</script>

<ToggleGroup.Root
  bind:value={
    () => stringNullable(key), (v) => (gamepadState.key = numberNullable(v))
  }
  type="single"
>
  {#snippet child({ props })}
    <KeyboardEditorKeyboard
      onDeselect={() => (gamepadState.key = null)}
      {...props}
    >
      {#snippet keyGenerator(key)}
        {#if !gamepadButtons || !keymap}
          <KeycodeButton.Skeleton />
        {:else}
          <ToggleGroup.Item
            oncontextmenu={(e) => {
              e.preventDefault()
              if (gamepadButtons[key] === HMK_GamepadButton.NONE) return
              void keyboardData.gamepadButtons.set({
                offset: key,
                data: [HMK_GamepadButton.NONE],
              })
            }}
            value={String(key)}
          >
            {#snippet child({ props })}
              <KeycodeButton.Root
                keycode={gamepadButtons[key] === HMK_GamepadButton.NONE
                  ? keymap[0][key]
                  : gamepadButtonToKeycode(gamepadButtons[key])}
                showTooltip={gamepadButtons[key] !== HMK_GamepadButton.NONE}
                {...props}
              />
            {/snippet}
          </ToggleGroup.Item>
        {/if}
      {/snippet}
    </KeyboardEditorKeyboard>
  {/snippet}
</ToggleGroup.Root>

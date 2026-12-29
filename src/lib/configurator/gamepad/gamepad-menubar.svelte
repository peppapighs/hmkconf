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
  import Switch from "#lib/components/switch.svelte"
  import * as KeyboardEditor from "../keyboard-editor"
  import { keyboardDataContext } from "../state/keyboard-data.svelte"
  import { gamepadStateContext } from "./context.svelte"

  const { key, tab } = $derived(gamepadStateContext.get())

  const keyboardData = keyboardDataContext.get()
  const { current: options } = $derived(keyboardData.options)
</script>

<KeyboardEditor.Menubar>
  <Switch
    bind:checked={
      () => options?.xInputEnabled ?? false,
      (v) =>
        options &&
        keyboardData.options.set({ data: { ...options, xInputEnabled: v } })
    }
    disabled={!options}
    id="xinput-enabled"
    title="Enable XInput Interface"
    tooltip="Allow your keyboard to be recognized as an Xbox controller for gamepad input. Restart the keyboard to apply changes. This setting applies globally across all profiles."
  />
  {#if key !== null && tab === "setup"}
    <KeyboardEditor.Hint>
      Choose a gamepad button. Right-click a key to clear it.
    </KeyboardEditor.Hint>
  {/if}
  <KeyboardEditor.LayoutDialog />
</KeyboardEditor.Menubar>

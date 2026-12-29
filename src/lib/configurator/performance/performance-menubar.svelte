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
  import { Toggle } from "#lib/components/ui/toggle/index.js"
  import { defaultActuation } from "#lib/libhmk/actuation.js"
  import { setToIntervals } from "#lib/utils.js"
  import * as KeyboardEditor from "../keyboard-editor"
  import { displayLayoutContext } from "../state/display-layout.svelte"
  import { keyboardDataContext } from "../state/keyboard-data.svelte"
  import { performanceStateContext } from "./context.svelte"

  const performanceState = performanceStateContext.get()
  const { keys } = $derived(performanceState)
  const allKeys = $derived(
    displayLayoutContext.get().displayKeys.map(({ key }) => key),
  )

  const keyboardData = keyboardDataContext.get()
</script>

<KeyboardEditor.Menubar>
  <div class="flex items-center gap-2">
    <Button
      disabled={allKeys.every((key) => keys.has(key))}
      onclick={() => allKeys.forEach((key) => keys.add(key))}
      size="sm"
      variant="outline"
    >
      Select All
    </Button>
    <Button
      disabled={keys.size === 0}
      onclick={() => performanceState.keys.clear()}
      size="sm"
      variant="outline"
    >
      Deselect All
    </Button>
    <Toggle
      bind:pressed={performanceState.showKeymap}
      size="sm"
      variant="outline"
    >
      Show Keymap
    </Toggle>
  </div>
  {#if keys.size > 0}
    <KeyboardEditor.Hint>Right-click a key to reset it.</KeyboardEditor.Hint>
  {/if}
  <div class="flex items-center gap-2">
    <KeyboardEditor.ResetDialog
      description="Are you sure you want to reset the selected keys to their default performance settings? Their current performance settings will be lost."
      disabled={keys.size === 0}
      label="Reset Selected"
      onReset={() => {
        for (const [offset, len] of setToIntervals(keys)) {
          void keyboardData.actuationMap.set({
            offset,
            data: [...Array(len)].map(() => ({ ...defaultActuation })),
          })
        }
        performanceState.keys.clear()
      }}
      title="Reset Selected Keys?"
    />
    <KeyboardEditor.LayoutDialog />
  </div>
</KeyboardEditor.Menubar>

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
  import LayerSelect from "#lib/components/layer-select.svelte"
  import { Badge } from "#lib/components/ui/badge/index.js"
  import { Button } from "#lib/components/ui/button/index.js"
  import { keyboardContext } from "#lib/keyboard/index.js"
  import * as KeyboardEditor from "../keyboard-editor"
  import { globalStateContext } from "../state/global.svelte"
  import { keyboardDataContext } from "../state/keyboard-data.svelte"
  import { remapStateContext } from "./context.svelte"

  const { profile } = $derived(globalStateContext.get())
  const remapState = remapStateContext.get()
  const { layer, key } = $derived(remapState)
  const { defaultKeymaps } = keyboardContext.get().metadata

  const keyboardData = keyboardDataContext.get()
</script>

<KeyboardEditor.Menubar>
  <LayerSelect bind:layer={() => layer, (v) => remapState.setLayer(v)} />
  {#if key !== null}
    <div class="flex min-w-0 flex-1 justify-center">
      <Badge class="shrink" variant="secondary">
        <span class="truncate">Press a key, or choose a keycode below.</span>
      </Badge>
    </div>
  {/if}
  <div class="flex items-center gap-2">
    <Button
      onclick={() =>
        keyboardData.keymap.set({
          layer,
          offset: 0,
          data: defaultKeymaps[profile][layer],
        })}
      size="sm"
      variant="destructive"
    >
      Reset Current Layer
    </Button>
    <KeyboardEditor.LayoutDialog />
  </div>
</KeyboardEditor.Menubar>

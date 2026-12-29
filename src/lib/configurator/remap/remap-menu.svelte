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
  import FixedScrollArea from "#lib/components/fixed-scroll-area.svelte"
  import KeycodeAccordion from "#lib/components/keycode-accordion.svelte"
  import { displayLayoutContext } from "../state/display-layout.svelte"
  import { keyboardDataContext } from "../state/keyboard-data.svelte"
  import { remapStateContext } from "./context.svelte"
  import RemapKeyPress from "./remap-key-press.svelte"

  const allKeys = $derived(
    displayLayoutContext.get().displayKeys.map(({ key }) => key),
  )

  const remapState = remapStateContext.get()
  const { layer, key } = $derived(remapState)

  const keyboardData = keyboardDataContext.get()

  function onKeycodeSelected(keycode: number) {
    if (key === null) return
    void keyboardData.keymap.set({ layer, offset: key, data: [keycode] })
    const index = allKeys.indexOf(key)
    remapState.key =
      index !== -1 && index + 1 < allKeys.length ? allKeys[index + 1] : null
  }
</script>

<RemapKeyPress {onKeycodeSelected} />
<FixedScrollArea class="p-4">
  <KeycodeAccordion {onKeycodeSelected} />
</FixedScrollArea>

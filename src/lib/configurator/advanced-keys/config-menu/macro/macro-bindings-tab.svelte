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
  import KeycodeAccordion from "#lib/components/keycode-accordion.svelte"
  import { advancedKeysStateContext } from "#lib/configurator/advanced-keys/context.svelte.js"
  import { keyboardDataContext } from "#lib/configurator/state/keyboard-data.svelte.js"
  import { HMK_MACRO_NODE_NONE } from "#lib/libhmk/macro.js"
  import type { ComponentProps } from "svelte"

  const {
    binding,
    ...props
  }: ComponentProps<typeof KeycodeAccordion> & {
    binding: number | null
  } = $props()

  const keyboardData = keyboardDataContext.get()
  const { current: macros } = $derived(keyboardData.macros)

  const advancedKeysState = advancedKeysStateContext.get()
</script>

<KeycodeAccordion
  disabled={binding === null}
  onKeycodeSelected={(keycode) => {
    if (binding === null || !macros?.[binding]) return
    void keyboardData.macros.set({
      offset: binding,
      data: [{ ...macros[binding], keycode }],
    })
    advancedKeysState.binding =
      macros[binding].next === HMK_MACRO_NODE_NONE ? null : macros[binding].next
  }}
  {...props}
/>

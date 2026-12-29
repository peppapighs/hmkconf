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
  import type { Snippet } from "svelte"
  import { advancedKeysStateContext } from "../context.svelte"

  const { children }: { children: Snippet } = $props()

  const advancedKeysState = advancedKeysStateContext.get()

  const ignoredTargets =
    "button, input, [data-slot=scroll-area-scrollbar], [data-no-deselect]"
</script>

<div
  class="size-full"
  onmousedown={(e) => {
    if (e.buttons !== 1) return
    if (e.target instanceof Element && e.target.closest(ignoredTargets)) return
    advancedKeysState.binding = null
  }}
  role="none"
>
  <FixedScrollArea class="flex flex-col gap-4 p-4 pt-0">
    {@render children()}
  </FixedScrollArea>
</div>

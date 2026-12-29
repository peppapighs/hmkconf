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
  import * as Tooltip from "#lib/components/ui/tooltip/index.js"
  import { keyboardDataContext } from "#lib/configurator/state/keyboard-data.svelte.js"
  import { displayDistance } from "#lib/distance.js"
  import { clamp } from "#lib/utils.js"
  import {
    CURVE_VIEW_HEIGHT,
    CURVE_VIEW_WIDTH,
    viewCurveToAnalog,
  } from "../metadata"
  import { analogCurveStateContext } from "./context.svelte"

  const { index }: { index: number } = $props()

  const analogCurveState = analogCurveStateContext.get()
  const { viewCurve } = $derived(analogCurveState)
  const analogCurve = $derived(viewCurveToAnalog(viewCurve))

  const keyboardData = keyboardDataContext.get()
  const { current: options } = $derived(keyboardData.gamepadOptions)

  let isDragging = $state(false)
  let isMoved = false
  let tooltipOpen = $state(false)

  const onmousemove = (e: MouseEvent) => {
    if (!isDragging) return
    const { x, y } = viewCurve[index]
    const point = {
      x: clamp(x + e.movementX, [
        viewCurve[index - 1]?.x ?? 0,
        viewCurve[index + 1]?.x ?? CURVE_VIEW_WIDTH,
      ]),
      y: clamp(y + e.movementY, [0, CURVE_VIEW_HEIGHT]),
    }
    if (point.x === x && point.y === y) return
    analogCurveState.viewCurve[index] = point
    isMoved = true
  }

  const onmousedown = () => {
    isDragging = true
    isMoved = false
  }

  const onmouseup = () => {
    if (!isDragging) return
    isDragging = false
    if (options && isMoved) {
      void keyboardData.gamepadOptions.set({
        data: { ...options, analogCurve },
      })
    }
  }
</script>

<svelte:document {onmousemove} {onmouseup} />

<Tooltip.Root
  bind:open={() => tooltipOpen || isDragging, (v) => (tooltipOpen = v)}
>
  <Tooltip.Trigger
    class="absolute z-20 size-4 -translate-1/2 rounded-full"
    style="left: {viewCurve[index].x}px; top: {viewCurve[index].y}px;"
  >
    <div
      class="size-full rounded-full bg-primary shadow-xs"
      {onmousedown}
      role="none"
    ></div>
  </Tooltip.Trigger>
  <Tooltip.Content>
    ({displayDistance(analogCurve[index].x)}mm, {analogCurve[index].y})
  </Tooltip.Content>
</Tooltip.Root>

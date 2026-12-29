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
  import DistanceSlider from "#lib/components/distance-slider.svelte"
  import Switch from "#lib/components/switch.svelte"
  import { keyboardDataContext } from "#lib/configurator/state/keyboard-data.svelte.js"
  import { distanceToUnit, SWITCH_DISTANCE_UNIT } from "#lib/distance.js"
  import {
    DEFAULT_ACTUATION_POINT,
    DEFAULT_RT_SENSITIVITY,
    type HMK_Actuation,
  } from "#lib/libhmk/actuation.js"
  import type { HMK_AKNullBind } from "#lib/libhmk/advanced-keys.js"
  import {
    cn,
    optMap,
    setToIntervals,
    type WithoutChildren,
  } from "#lib/utils.js"
  import type { HTMLAttributes } from "svelte/elements"
  import { configMenuStateContext } from "../context.svelte"

  const {
    class: className,
    ...props
  }: WithoutChildren<HTMLAttributes<HTMLDivElement>> = $props()

  const configMenuState = configMenuStateContext.get()
  const { key } = $derived(configMenuState.advancedKey)
  const action = $derived(configMenuState.advancedKey.action as HMK_AKNullBind)

  const keyboardData = keyboardDataContext.get()
  const { current: actuationMap } = $derived(keyboardData.actuationMap)

  const { disabled, currentActuation, rtEnabled } = $derived.by(() => {
    if (!actuationMap) {
      return { disabled: true } as const
    }

    const currentActuation = actuationMap[key]
    return {
      disabled: false,
      currentActuation,
      rtEnabled: currentActuation.rtDown > 0,
    }
  })

  const updateActuation = (
    update: Partial<HMK_Actuation>,
    filter: (actuation: HMK_Actuation) => boolean = () => true,
  ) => {
    if (!actuationMap) return
    const filteredKeys = [key, action.secondaryKey].filter((key) =>
      filter(actuationMap[key]),
    )
    for (const [offset, len] of setToIntervals(new Set(filteredKeys))) {
      void keyboardData.actuationMap.set({
        offset,
        data: actuationMap
          .slice(offset, offset + len)
          .map((actuation) => ({ ...actuation, ...update })),
      })
    }
  }
</script>

<div class={cn("flex flex-col gap-4", className)} {...props}>
  <Switch
    bind:checked={
      () => rtEnabled ?? false,
      (v) =>
        updateActuation(
          {
            rtDown: v ? DEFAULT_RT_SENSITIVITY : 0,
            rtUp: 0,
            continuous: false,
          },
          ({ rtDown }) => rtDown > 0 !== v,
        )
    }
    {disabled}
    description="Enable Rapid Trigger to compare keys only when Rapid Trigger registers a key press. Additional Rapid Trigger options are available in the Performance tab."
    id="null-bind-rapid-trigger"
    title="Enable Rapid Trigger"
  />
  <DistanceSlider
    bind:committed={
      () => currentActuation?.actuationPoint ?? DEFAULT_ACTUATION_POINT,
      (v) => updateActuation({ actuationPoint: v })
    }
    description="Set the actuation point at which Null Bind becomes active."
    {disabled}
    max={action.bottomOutPoint > 0
      ? distanceToUnit(action.bottomOutPoint)
      : SWITCH_DISTANCE_UNIT}
    title="Actuation Point"
  />
  {#if action.bottomOutPoint > 0}
    <DistanceSlider
      bind:committed={
        () => action.bottomOutPoint,
        (v) => configMenuState.updateAction({ ...action, bottomOutPoint: v })
      }
      description="Set the actuation point at which the key is considered fully pressed."
      {disabled}
      min={optMap(currentActuation?.actuationPoint, distanceToUnit)}
      title="Bottom Out Point"
    />
  {/if}
</div>

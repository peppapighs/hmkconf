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
  import EllipsisVerticalIcon from "@lucide/svelte/icons/ellipsis-vertical"
  import FixedScrollArea from "#lib/components/fixed-scroll-area.svelte"
  import { Badge } from "#lib/components/ui/badge/index.js"
  import { Button } from "#lib/components/ui/button/index.js"
  import * as DropdownMenu from "#lib/components/ui/dropdown-menu/index.js"
  import { keyboardContext } from "#lib/keyboard/index.js"
  import { cn, type WithoutChildren } from "#lib/utils.js"
  import { toast } from "svelte-sonner"
  import type { HTMLAttributes } from "svelte/elements"
  import { showKeyboardError } from "../errors"
  import { readProfile } from "../exported-profile/exported-profile"
  import { profileSectionNames } from "../exported-profile/schema"
  import { keyboardDataContext } from "../state/keyboard-data.svelte"
  import ImportProfileDialog from "./import-profile-dialog.svelte"

  const {
    class: className,
    ...props
  }: WithoutChildren<HTMLAttributes<HTMLDivElement>> = $props()

  const keyboard = keyboardContext.get()
  const { name, numProfiles } = keyboard.metadata

  const keyboardData = keyboardDataContext.get()
  const { currentProfile } = $derived(keyboardData)

  let importDialogRef: ImportProfileDialog | null = $state(null)
  let anchorRef: HTMLAnchorElement | null = $state(null)

  const exportProfile = async (profile: number) => {
    if (!anchorRef) return
    try {
      const { exportedProfile, invalidSections } = await readProfile(
        keyboard,
        profile,
      )
      const blob = new Blob([JSON.stringify(exportedProfile)], {
        type: "application/json",
      })
      anchorRef.href = URL.createObjectURL(blob)
      anchorRef.download = `${name}-profile-${profile}.json`
      anchorRef.click()
      if (invalidSections.length === 0) {
        toast.success(`Successfully exported Profile ${profile}.`)
      } else {
        const names = invalidSections.map(
          ({ section }) => profileSectionNames[section],
        )
        toast.warning(
          `Exported Profile ${profile}, but this version of hmkconf cannot parse some values in ${names.join(", ")}. These sections may not be importable.`,
        )
      }
    } catch (err) {
      showKeyboardError(err)
    }
  }
</script>

<div
  class={cn("mx-auto flex size-full max-w-3xl flex-col", className)}
  {...props}
>
  <FixedScrollArea class="flex flex-col gap-4 p-4">
    <div class="grid shrink-0">
      <span class="font-semibold">Configure Profiles</span>
      <span class="text-sm text-muted-foreground">
        Manage your keyboard profiles here. You can import, export, and
        customize them.
      </span>
    </div>
    <div class="grid grid-cols-2 gap-4">
      {#each { length: numProfiles }, profile (profile)}
        <div
          class="flex items-center gap-4 rounded-lg border bg-card p-4 text-card-foreground shadow-sm"
        >
          <div class="grid flex-1 truncate font-semibold">
            Profile {profile}
          </div>
          <div class="flex shrink-0 items-center gap-2">
            {#if profile === currentProfile}
              <Badge>Active</Badge>
            {/if}
            <DropdownMenu.Root>
              <DropdownMenu.Trigger>
                {#snippet child({ props })}
                  <Button size="icon" variant="ghost" {...props}>
                    <EllipsisVerticalIcon />
                    <span class="sr-only">Open Menu</span>
                  </Button>
                {/snippet}
              </DropdownMenu.Trigger>
              <DropdownMenu.Content align="start" class="w-40">
                <DropdownMenu.Group>
                  <DropdownMenu.Item
                    onSelect={() => importDialogRef?.selectFile(profile)}
                  >
                    Import
                  </DropdownMenu.Item>
                  <DropdownMenu.Item onSelect={() => exportProfile(profile)}>
                    Export
                  </DropdownMenu.Item>
                  <DropdownMenu.Sub>
                    <DropdownMenu.SubTrigger>
                      Duplicate From
                    </DropdownMenu.SubTrigger>
                    <DropdownMenu.SubContent>
                      {#each { length: numProfiles }, srcProfile (srcProfile)}
                        {#if srcProfile !== profile}
                          <DropdownMenu.Item
                            onSelect={() =>
                              keyboardData.duplicateProfile({
                                profile,
                                srcProfile,
                              })}
                          >
                            Profile {srcProfile}
                          </DropdownMenu.Item>
                        {/if}
                      {/each}
                    </DropdownMenu.SubContent>
                  </DropdownMenu.Sub>
                  <DropdownMenu.Item
                    onSelect={() => keyboardData.resetProfile({ profile })}
                  >
                    Restore Default
                  </DropdownMenu.Item>
                </DropdownMenu.Group>
              </DropdownMenu.Content>
            </DropdownMenu.Root>
          </div>
        </div>
      {/each}
    </div>
  </FixedScrollArea>
</div>
<ImportProfileDialog bind:this={importDialogRef} />
<a bind:this={anchorRef} aria-hidden="true" hidden href="#0"></a>

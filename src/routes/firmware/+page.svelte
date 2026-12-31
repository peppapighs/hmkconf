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
  import ArrowLeftIcon from "@lucide/svelte/icons/arrow-left"
  import GithubLink from "#lib/components/github-link.svelte"
  import IconButton from "#lib/components/icon-button.svelte"
  import ThemeSwitcher from "#lib/components/theme-switcher.svelte"
  import { Badge } from "#lib/components/ui/badge/index.js"
  import { Button } from "#lib/components/ui/button/index.js"
  import { Progress } from "#lib/components/ui/progress/index.js"
  import { Separator } from "#lib/components/ui/separator/index.js"
  import {
    assertCompatible,
    readBootloader,
    updateFirmware,
    type Bootloader,
    type UpdateProgress,
    type UpdateStage,
  } from "#lib/dfu/update-firmware.js"
  import { requestUsbDevice } from "#lib/dfu/usb-device.js"
  import {
    chipFamilyNames,
    parseFirmwareFile,
    type ChipFamily,
    type FirmwareFile,
  } from "#lib/libhmk/firmware-file.js"
  import { errorMessage } from "#lib/utils.js"
  import { beforeNavigate } from "$app/navigation"
  import { page } from "$app/state"
  import { onMount } from "svelte"
  import { toast } from "svelte-sonner"
  import BootloaderHelpDialog from "./bootloader-help-dialog.svelte"
  import ConfirmUpdateDialog from "./confirm-update-dialog.svelte"

  const stageNames: Record<UpdateStage, string> = {
    erasing: "Erasing",
    writing: "Writing",
    verifying: "Verifying",
    restarting: "Restarting",
  }

  let fileRef: HTMLInputElement | null = $state(null)

  let firmwareFile: FirmwareFile | null = $state.raw(null)
  let bootloader: Bootloader | null = $state.raw(null)
  let isSelecting = $state(false)
  let isConfirmOpen = $state(false)

  let progress: UpdateProgress | null = $state.raw(null)
  let isUpdating = $state(false)
  let result: { isVerified: boolean } | null = $state.raw(null)
  let updateError: string | null = $state(null)

  const isBusy = $derived(isSelecting || isUpdating)

  const otherKeyboard = $derived.by(() => {
    const { keyboard } = page.state
    const metadata = firmwareFile?.metadata
    if (!keyboard || !metadata) return null
    const isSame =
      metadata.name === keyboard.name &&
      metadata.vendorId === keyboard.vendorId &&
      metadata.productId === keyboard.productId &&
      metadata.numKeys === keyboard.numKeys
    return isSame ? null : keyboard
  })

  const displaySize = (size: number) => `${(size / 1024).toFixed(1)} KB`

  const displayChip = (chipFamily: ChipFamily | null) =>
    chipFamily ? chipFamilyNames[chipFamily] : "Unknown Chip"

  const selectFile = () => {
    if (!fileRef || isBusy) return
    fileRef.value = ""
    fileRef.click()
  }

  const handleFile = async (file: File | undefined) => {
    if (!file || isBusy) return
    isSelecting = true
    firmwareFile = null
    updateError = null
    try {
      const parsedFile = await parseFirmwareFile(file)
      if (bootloader) assertCompatible(parsedFile, bootloader)
      firmwareFile = parsedFile
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      isSelecting = false
    }
  }

  const selectBootloader = async () => {
    if (isBusy) return
    isSelecting = true
    try {
      const usbDevice = await requestUsbDevice()
      if (!usbDevice) return
      bootloader = null
      updateError = null
      const selectedBootloader = await readBootloader(usbDevice)
      if (firmwareFile) assertCompatible(firmwareFile, selectedBootloader)
      bootloader = selectedBootloader
    } catch (err) {
      console.error(err)
      toast.error(errorMessage(err))
    } finally {
      isSelecting = false
    }
  }

  const handleUpdate = async () => {
    if (!firmwareFile || !bootloader || isBusy) return
    isUpdating = true
    updateError = null
    try {
      result = await updateFirmware(
        bootloader.usbDevice,
        firmwareFile.data,
        (updateProgress) => {
          progress = updateProgress
        },
      )
    } catch (err) {
      console.error(err)
      updateError = errorMessage(err)
    } finally {
      isUpdating = false
      progress = null
    }
  }

  const confirmUpdate = () => {
    if (firmwareFile?.metadata && firmwareFile.chipFamily && !otherKeyboard) {
      void handleUpdate()
    } else {
      isConfirmOpen = true
    }
  }

  beforeNavigate(({ cancel, type }) => {
    if (!isUpdating) return
    cancel()
    if (type !== "leave") {
      toast.warning("Please wait until flashing is finished.")
    }
  })

  onMount(() => {
    const { usb } = navigator
    if (!usb) return
    const handleDisconnect = ({ device }: USBConnectionEvent) => {
      if (device !== bootloader?.usbDevice) return
      bootloader = null
      isConfirmOpen = false
    }
    usb.addEventListener("disconnect", handleDisconnect)
    return () => usb.removeEventListener("disconnect", handleDisconnect)
  })
</script>

<header class="flex h-14 shrink-0 items-center gap-4 px-4">
  <div class="flex min-w-0 flex-1 items-center gap-2">
    <IconButton
      class="-ml-1"
      href="/"
      label="Go Back Home"
      size="icon-sm"
      variant="ghost"
    >
      <ArrowLeftIcon />
    </IconButton>
    <Separator
      class="mx-2 data-vertical:h-4 data-vertical:self-auto"
      orientation="vertical"
    />
    <h1 class="truncate text-sm font-semibold">Flash Firmware</h1>
  </div>
  <div class="flex shrink-0 items-center gap-2">
    <GithubLink />
    <ThemeSwitcher />
  </div>
</header>
<main class="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-4">
  {#if result}
    <div class="flex flex-col gap-2" role="status">
      <div class="grid text-sm text-wrap">
        <h2 class="font-semibold">Firmware Flashed</h2>
        <p class="text-muted-foreground">
          The keyboard will disconnect and reconnect. If it does not, unplug it
          and plug it back in.
        </p>
        {#if !result.isVerified}
          <p class="text-muted-foreground">
            The firmware could not be verified because the bootloader does not
            support reading it back.
          </p>
        {/if}
      </div>
      <div><Button href="/" size="sm">Go Back Home</Button></div>
    </div>
  {:else}
    <div class="flex flex-col gap-2">
      <div class="grid text-sm text-wrap">
        <h2 class="font-semibold">Firmware File</h2>
        <p class="text-muted-foreground">
          Select the <code class="font-mono text-xs">firmware.bin</code> file for
          your keyboard. No changes will be made to your keyboard settings, but they
          may be lost if you flash an older version of the firmware. Please export
          your profiles first.
        </p>
      </div>
      {#if firmwareFile}
        <div class="flex flex-wrap gap-2">
          <Badge class="max-w-full" variant="secondary">
            <span class="truncate">
              {firmwareFile.metadata?.name ?? "Unknown Keyboard"}
            </span>
          </Badge>
          <Badge variant="secondary">
            {displayChip(firmwareFile.chipFamily)}
          </Badge>
          <Badge variant="secondary">
            {displaySize(firmwareFile.data.length)}
          </Badge>
        </div>
      {/if}
      <div>
        <Button
          disabled={isUpdating}
          onclick={selectFile}
          size="sm"
          variant="outline"
        >
          Select Firmware File
        </Button>
      </div>
    </div>
    <div class="flex flex-col gap-2">
      <div class="grid text-sm text-wrap">
        <h2 class="font-semibold">Bootloader</h2>
        <p class="text-muted-foreground">
          Hold the BOOT button while plugging in the keyboard, or use Enter
          Bootloader Mode in the Settings tab if it already has firmware. Then
          select the bootloader. You may need to install a driver for the
          bootloader to be recognized.
        </p>
      </div>
      {#if bootloader}
        <div class="flex flex-wrap gap-2">
          <Badge variant="secondary">
            {displayChip(bootloader.chipFamily)}
          </Badge>
          <Badge variant="secondary">
            {displaySize(bootloader.flashSize)} Flash
          </Badge>
        </div>
      {/if}
      <div class="flex flex-wrap gap-2">
        <Button
          disabled={isUpdating}
          onclick={selectBootloader}
          size="sm"
          variant="outline"
        >
          Select Bootloader
        </Button>
        <BootloaderHelpDialog disabled={isUpdating} />
      </div>
    </div>
    <div class="flex flex-col gap-2">
      <div class="grid text-sm text-wrap">
        <h2 class="font-semibold">Flash Firmware</h2>
        <p class="text-muted-foreground">
          Please do not unplug the keyboard or close this page while flashing.
        </p>
      </div>
      <div>
        <div class="flex justify-between gap-4 text-sm">
          <div aria-live="polite">
            {#if progress}{stageNames[progress.stage]}...{/if}
          </div>
          {#if progress}
            <span class="text-muted-foreground tabular-nums">
              {displaySize(progress.done)} of {displaySize(progress.total)}
            </span>
          {/if}
        </div>
        {#if progress}
          <Progress
            class="my-2"
            aria-label="Flashing progress"
            max={progress.total}
            value={progress.done}
          />
        {/if}
        {#if updateError}
          <div class="mb-2 grid text-sm text-wrap" role="alert">
            <p class="font-medium text-destructive">{updateError}</p>
            <p class="text-muted-foreground">
              No changes were made to the bootloader. Hold the BOOT button while
              plugging in the keyboard, then select the bootloader and try
              again.
            </p>
          </div>
        {/if}
        <Button
          disabled={!firmwareFile || !bootloader || isBusy}
          onclick={confirmUpdate}
          size="sm"
        >
          Flash Firmware
        </Button>
      </div>
    </div>
  {/if}
</main>
<input
  bind:this={fileRef}
  accept=".bin"
  aria-hidden="true"
  hidden
  onchange={(e) => handleFile(e.currentTarget.files?.[0])}
  type="file"
/>
<ConfirmUpdateDialog
  bind:open={isConfirmOpen}
  {firmwareFile}
  {otherKeyboard}
  onConfirm={handleUpdate}
/>

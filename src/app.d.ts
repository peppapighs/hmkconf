import type { FirmwareMetadata } from "#lib/libhmk/firmware-file.js"

// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
  namespace App {
    // interface Error {}
    // interface Locals {}
    // interface PageData {}
    interface PageState {
      keyboard?: FirmwareMetadata
    }
    // interface Platform {}
  }
}

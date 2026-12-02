declare module "libsodium-wrappers" {
  interface Sodium {
    ready: Promise<void>;
    base64_variants: {
      ORIGINAL: number;
    };
    from_base64(value: string, variant: number): Uint8Array;
    from_string(value: string): Uint8Array;
    crypto_box_seal(message: Uint8Array, publicKey: Uint8Array): Uint8Array;
    to_base64(value: Uint8Array, variant: number): string;
    memzero(value: Uint8Array): void;
  }

  const sodium: Sodium;
  export default sodium;
}

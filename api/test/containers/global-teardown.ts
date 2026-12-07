export default async function globalTeardown(): Promise<void> {
  await globalThis.__POSTGRES__?.stop();
  globalThis.__POSTGRES__ = undefined;
}

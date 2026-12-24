// Phones, tablets and low-memory computers. Browsers there close a page that holds too many
// photos, so these get smaller copies and fewer of them at a time.
export const isLightDevice = () => {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  return window.matchMedia('(pointer: coarse)').matches || (memory !== undefined && memory <= 4)
}

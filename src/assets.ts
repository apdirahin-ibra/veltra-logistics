export function publicAsset(name: string) {
  return import.meta.env.BASE_URL + name
}

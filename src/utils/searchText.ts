export function searchText(value: string) {
  return value.trim().toLocaleLowerCase("es").normalize("NFD")
    .replace(/[\u0300-\u0302\u0308]/g, "").normalize("NFC");
}

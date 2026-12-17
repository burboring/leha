// Все данные визитки — здесь. Пустое поле = блок покажет «скоро» или скроется.
window.CARD = {
  name: "Алексей Чирков",
  role: "Парикмахер",
  phone: "",            // например "+79001234567"  (нужен для «Добавить в контакты» и чаевых)
  booking: "https://n1165874.yclients.ru/company/1070426/personal/select-services?o=m6569795",
  socials: [
    { id: "instagram", label: "Instagram", handle: "@neanimebit_13", url: "https://instagram.com/neanimebit_13" }, // проверить!
    { id: "threads",   label: "Threads",   handle: "",  url: "" },
    { id: "telegram",  label: "Telegram",  handle: "",  url: "" },
    { id: "max",       label: "MAX",       handle: "",  url: "" },
    { id: "vk",        label: "ВКонтакте", handle: "",  url: "" }
  ],
  about: "",            // короткое резюме
  works: [],            // ["assets/works/1.jpg", "assets/works/2.jpg", ...]
  tips: {
    recipient: "Алексей Ч.",
    comment: "Чаевые",
    banks: []           // банки, куда принимает перевод, например ["Сбербанк", "Т-Банк"]
  }
};

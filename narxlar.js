// SATR narxlari va to'lov sozlamalari. Narxni o'zgartirish uchun faqat shu faylni tahrirlang.
// Eslatma: narx o'zgarsa, Firestore qoidalaridagi summalarni ham yangilang.
window.SATR_NARX = {
  oylik: 40000,     // 1 oylik obuna, so'm
  yillik: 400000,   // 1 yillik obuna, so'm (10 oy narxi, 2 oy tekin)
  umrbod: 125000,   // bitta "ovoz + matn" o'yini, bir umrga, so'm

  // To'lovni ochish: kamida bitta havolani yozing va ochiq: true qiling.
  ochiq: true,
  payme: '',        // masalan 'https://payme.uz/...'
  click: '',        // masalan 'https://my.click.uz/...'
  telegram: 'https://t.me/nagi_seshiro'
};

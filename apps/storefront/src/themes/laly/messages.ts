import type { ThemeMessages } from "@lib/theme/contract"

// Text that is specific to this store and replaces the core wording. Only the
// keys listed here change; everything else comes from src/i18n/messages, where
// {store} is filled with this theme's store name (theme.json "store").
const messages: ThemeMessages = {
  "ar": {
    "layout": {
      "site_title": "Laly — شريكك التقني في الكويت",
      "tagline": "شريكك التقني"
    },
    "pages": {
      "home_title": "Laly — شريكك التقني في الكويت",
      "store_description": "تصفّح جميع منتجات Laly من كاميرات المراقبة والشبكات والبيت الذكي في الكويت.",
      "categories_description": "كل أقسام Laly: كاميرات المراقبة، الشبكات والواي فاي، البيت الذكي، التخزين، الكمبيوتر وبرامج الحماية.",
      "brands_description": "الماركات المتوفرة في Laly: Hikvision و TP-Link و Tapo وغيرها، بضمان الوكيل."
    },
    "checkout": {
      "review_terms": "بالضغط على زر \"تأكيد الطلب\"، فإنك تؤكد أنك قرأت وفهمت ووافقت على شروط الاستخدام وشروط البيع وسياسة الإرجاع، وأنك اطّلعت على سياسة الخصوصية الخاصة بمتجر لالي."
    }
  },
  "en": {
    "layout": {
      "site_title": "Laly — Your tech partner in Kuwait",
      "tagline": "Your tech partner"
    },
    "pages": {
      "home_title": "Laly — your tech partner in Kuwait",
      "store_description": "Browse all Laly products: security cameras, networking and smart home in Kuwait.",
      "categories_description": "All Laly categories: security cameras, networking and Wi-Fi, smart home, storage, computers and security software.",
      "brands_description": "Brands available at Laly: Hikvision, TP-Link, Tapo and more, with the authorized dealer's warranty."
    }
  }
}

export default messages

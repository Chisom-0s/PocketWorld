// Offline-first IndexedDB Database Service for PocketWorld

const DB_NAME = 'PocketWorldDB';
const DB_VERSION = 1;

export interface TranslationRecord {
  id?: number;
  sourceText: string;
  sourceLang: string;
  targetLang: string;
  translatedText: string;
  pronunciation: string;
  literalMeaning: string;
  isFavorite: boolean;
  timestamp: number;
}

export interface PlaceRecord {
  id?: string; // e.g. uuid or name
  name: string;
  lat: number;
  lng: number;
  notes: string;
  category: string;
  description?: string;
  openingHours?: string;
  icon?: string;
  landmarks?: string[];
  isFavorite: boolean;
  timestamp: number;
}

export interface MapTileRecord {
  key: string; // e.g. "z/x/y"
  blob: Blob;
  timestamp: number;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  timestamp: number;
}

// STATIC OFFLINE FALLBACK DICTIONARIES (If Gemma server is down or slow)
export const STATIC_EMERGENCY_DATA: Record<string, Record<string, { phrase: string, translation: string, pronunciation: string, instructions: string[] }>> = {
  French: {
    hospital: {
      phrase: "I need a doctor / Go to the hospital.",
      translation: "J'ai besoin d'un médecin / Allez à l'hôpital.",
      pronunciation: "Zhay buh-zwan dun may-deh-san / Al-lay ah lo-pee-tal",
      instructions: ["Look for a blue cross sign", "Call 15 for medical emergencies in France", "Say 'Urgence' (ur-zhans) to anyone nearby"]
    },
    police: {
      phrase: "Call the police.",
      translation: "Appelez la police.",
      pronunciation: "Ah-play lah po-lees",
      instructions: ["Call 17 for police emergency in France", "Go to the nearest 'Commissariat de Police'", "Keep your passport secure"]
    },
    fire: {
      phrase: "Fire! Help!",
      translation: "Au feu ! Au secours !",
      pronunciation: "Oh fuh ! Oh suh-coor !",
      instructions: ["Call 18 for fire department in France", "Exit the building immediately", "Do not use elevators"]
    },
    food: {
      phrase: "Where can I buy food and clean water?",
      translation: "Où puis-je acheter de la nourriture et de l'eau propre ?",
      pronunciation: "Oo pwee-zhah ash-tay duh lah noo-ree-tur ay duh lo pro-pruh ?",
      instructions: ["Look for a 'Supermarché' or 'Boulangerie'", "Tap water in Paris is generally safe to drink ('eau potable')", "Ask for 'l'eau du robinet' in restaurants for free tap water"]
    },
    transport: {
      phrase: "Where is the nearest train/metro station?",
      translation: "Où est la station de métro/gare la plus proche ?",
      pronunciation: "Oo ay lah stah-syon duh may-tro / gahr lah ploo pro-sh ?",
      instructions: ["Look for the 'M' sign or 'Métro' pole", "Purchase tickets at the automated kiosks (French/English)", "Keep your ticket until you exit the station"]
    },
    embassy: {
      phrase: "Where is the embassy?",
      translation: "Où se trouve l'ambassade ?",
      pronunciation: "Oo suh troov lahm-bah-sahd ?",
      instructions: ["Use local transit to head to central Paris districts", "Search online/offline maps for your country's embassy", "Contact them for lost documents/passports"]
    },
    help: {
      phrase: "Please help me, I am lost.",
      translation: "S'il vous plaît, aidez-moi, je suis perdu.",
      pronunciation: "Seel voo play, eh-day mwah, zhuh swee pair-doo",
      instructions: ["Find a public information booth or transit official", "Show your address card to a taxi driver", "Stay in a well-lit public area"]
    }
  },
  Spanish: {
    hospital: {
      phrase: "I need a doctor / Go to the hospital.",
      translation: "Necesito un médico / Ir al hospital.",
      pronunciation: "Ne-ce-see-to oon meh-dee-co / Eer al os-pee-tal",
      instructions: ["Call 112 for general emergencies in Spain", "Look for a green cross sign ('Farmacia') for minor issues", "Head to 'Urgencias' at a hospital"]
    },
    police: {
      phrase: "Call the police.",
      translation: "Llame a la policía.",
      pronunciation: "Yah-meh ah lah po-lee-see-ah",
      instructions: ["Call 091 for National Police in Spain", "Go to the nearest 'Comisaría de Policía'", "Report theft immediately for insurance"]
    },
    fire: {
      phrase: "Fire! Help!",
      translation: "¡Fuego! ¡Ayuda!",
      pronunciation: "Fweh-go ! Ah-yoo-dah !",
      instructions: ["Call 080 for fire emergency", "Evacuate using stairs", "Stay low to avoid smoke"]
    },
    food: {
      phrase: "Where can I buy food and water?",
      translation: "¿Dónde puedo comprar comida y agua?",
      pronunciation: "Don-deh pweh-do com-prar co-mee-dah ee ah-gwah",
      instructions: ["Look for 'Supermercado' or 'Tienda de comestibles'", "Tap water is safe in Spain but bottled is preferred in some coastal areas", "Bakeries are called 'Panaderías'"]
    },
    transport: {
      phrase: "Where is the train/bus station?",
      translation: "¿Dónde está la estación de tren/autobús?",
      pronunciation: "Don-deh es-tah lah es-tah-cyohn deh trehn / ow-to-boos",
      instructions: ["Look for 'Estación'", "Metro logos are usually a red diamond on a white background", "Buy tickets before boarding"]
    },
    embassy: {
      phrase: "Where is the embassy?",
      translation: "¿Dónde está la embajada?",
      pronunciation: "Don-deh es-tah lah em-bah-hah-dah",
      instructions: ["Embassies are typically in Madrid", "Ask locals or check local business listing maps", "Keep digital copies of documents on your device"]
    },
    help: {
      phrase: "Help me, please.",
      translation: "Ayúdeme, por favor.",
      pronunciation: "Ah-yoo-deh-meh, por fah-vor",
      instructions: ["Look for police or public workers", "Approach a hotel front desk", "Stay calm and remain in a populated area"]
    }
  }
};

export const STATIC_PHRASEBOOK: Record<string, { category: string; phrase: string; translation: string; pronunciation: string }[]> = {
  Greetings: [
    { category: "Greetings", phrase: "Hello", translation: "Bonjour", pronunciation: "Bon-zhoor" },
    { category: "Greetings", phrase: "Good evening", translation: "Bonsoir", pronunciation: "Bon-swahr" },
    { category: "Greetings", phrase: "Goodbye", translation: "Au revoir", pronunciation: "Oh ruh-vwahr" },
    { category: "Greetings", phrase: "Please", translation: "S'il vous plaît", pronunciation: "Seel voo play" },
    { category: "Greetings", phrase: "Thank you", translation: "Merci", pronunciation: "Mair-see" },
    { category: "Greetings", phrase: "You're welcome", translation: "De rien", pronunciation: "Duh ryang" },
    { category: "Greetings", phrase: "Yes", translation: "Oui", pronunciation: "Wee" },
    { category: "Greetings", phrase: "No", translation: "Non", pronunciation: "Noh" },
    { category: "Greetings", phrase: "How are you?", translation: "Comment ça va ?", pronunciation: "Co-mong sah vah" }
  ],
  Food: [
    { category: "Food", phrase: "I would like to order...", translation: "Je voudrais commander...", pronunciation: "Zhuh voo-dray co-mahn-day" },
    { category: "Food", phrase: "The bill, please", translation: "L'addition, s'il vous plaît", pronunciation: "Lah-dee-syon seel voo play" },
    { category: "Food", phrase: "Water", translation: "De l'eau", pronunciation: "Duh lo" },
    { category: "Food", phrase: "Is it vegetarian?", translation: "Est-ce végétarien ?", pronunciation: "Es-uh vay-zhay-tah-ryang" },
    { category: "Food", phrase: "I have a food allergy", translation: "J'ai une allergie alimentaire", pronunciation: "Zhay oon ah-lair-zhee ah-lee-mahn-tair" },
    { category: "Food", phrase: "Delicious", translation: "Délicieux", pronunciation: "Day-lee-syuh" }
  ],
  Hotel: [
    { category: "Hotel", phrase: "I have a reservation", translation: "J'ai une réservation", pronunciation: "Zhay oon ray-zair-vah-syon" },
    { category: "Hotel", phrase: "What time is checkout?", translation: "À quelle heure est le départ ?", pronunciation: "Ah kell ur ay luh day-pahr" },
    { category: "Hotel", phrase: "Key, please", translation: "La clé, s'il vous plaît", pronunciation: "Lah clay seel voo play" },
    { category: "Hotel", phrase: "Wi-Fi password?", translation: "Le mot de passe du Wi-Fi ?", pronunciation: "Luh moh duh pahs doo wee-fee" }
  ],
  Transport: [
    { category: "Transport", phrase: "Where is the ticket office?", translation: "Où est le guichet ?", pronunciation: "Oo ay luh gee-shay" },
    { category: "Transport", phrase: "A ticket to...", translation: "Un billet pour...", pronunciation: "Ung bee-yay poor" },
    { category: "Transport", phrase: "Taxi", translation: "Taxi", pronunciation: "Tahk-see" },
    { category: "Transport", phrase: "Stop here, please", translation: "Arrêtez-vous ici, s'il vous plaît", pronunciation: "Ah-reh-tay voo ee-see seel voo play" }
  ]
};

export const STATIC_CULTURE_GUIDE: Record<string, { greetings: string, customs: string, tipping: string, gestures: string, taboos: string }> = {
  France: {
    greetings: "Greet shopkeepers with a polite 'Bonjour' or 'Bonsoir' upon entering. It is considered very rude to start a conversation without greeting first.",
    customs: "When dining, keep both hands on the table (but not elbows). Don't rush your meal; dining is an experience to be savored.",
    tipping: "Service is included in bills ('service compris'). It is customary to leave an extra 1-2 Euros for good cafe service, or 5-10% at fine restaurants.",
    gestures: "The 'OK' sign (thumb and index finger forming a circle) can mean 'zero' or 'worthless' in France. The thumbs-up is widely accepted as positive.",
    taboos: "Avoid talking loudly in public spaces or speaking English without first asking 'Parlez-vous anglais?' (Do you speak English?). Avoid discussing money/income."
  },
  Spain: {
    greetings: "A warm handshake is typical. Close friends greet with two kisses on the cheeks (starting with the right). Use 'Buenos días' (morning) and 'Buenas tardes' (afternoon).",
    customs: "Schedules are later: lunch is 2:00 PM to 4:00 PM; dinner is 9:00 PM to midnight. Siesta hour (2 PM to 5 PM) is for resting; many shops close.",
    tipping: "Not mandatory. Locals leave loose change in casual dining, or 5-10% in high-end establishments if service was outstanding.",
    gestures: "Spanish people are expressive and touch each other's arms/shoulders frequently during conversations. Eye contact is highly valued.",
    taboos: "Avoid referencing regional politics or taking sides in arguments about autonomous regions. Avoid scheduling business meetings during siesta hours."
  }
};

// Initialized Database instance loader
export class PocketWorldDB {
  private db: IDBDatabase | null = null;

  init(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      if (this.db) {
        resolve(this.db);
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Translations Store
        if (!db.objectStoreNames.contains('translations')) {
          const transStore = db.createObjectStore('translations', { keyPath: 'id', autoIncrement: true });
          transStore.createIndex('timestamp', 'timestamp', { unique: false });
          transStore.createIndex('favorite', 'isFavorite', { unique: false });
        }

        // Places Store
        if (!db.objectStoreNames.contains('places')) {
          const placesStore = db.createObjectStore('places', { keyPath: 'id' });
          placesStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        // Map Tiles Store
        if (!db.objectStoreNames.contains('map_tiles')) {
          db.createObjectStore('map_tiles', { keyPath: 'key' });
        }

        // Chats Store
        if (!db.objectStoreNames.contains('chats')) {
          const chatsStore = db.createObjectStore('chats', { keyPath: 'id' });
          chatsStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        // Settings Store
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
      };

      request.onsuccess = (event) => {
        this.db = (event.target as IDBOpenDBRequest).result;
        resolve(this.db);
      };

      request.onerror = (event) => {
        reject((event.target as IDBOpenDBRequest).error);
      };
    });
  }

  // --- TRANSLATIONS CRUD ---
  async addTranslation(record: Omit<TranslationRecord, 'id'>): Promise<number> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('translations', 'readwrite');
      const store = transaction.objectStore('translations');
      const request = store.add(record);

      request.onsuccess = () => resolve(request.result as number);
      request.onerror = () => reject(request.error);
    });
  }

  async getTranslations(): Promise<TranslationRecord[]> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('translations', 'readonly');
      const store = transaction.objectStore('translations');
      const index = store.index('timestamp');
      const request = index.openCursor(null, 'prev'); // Most recent first
      const results: TranslationRecord[] = [];

      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue | null>).result;
        if (cursor) {
          results.push(cursor.value);
          cursor.continue();
        } else {
          resolve(results);
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  async toggleFavoriteTranslation(id: number, isFavorite: boolean): Promise<void> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('translations', 'readwrite');
      const store = transaction.objectStore('translations');
      const getRequest = store.get(id);

      getRequest.onsuccess = () => {
        const data = getRequest.result as TranslationRecord;
        if (data) {
          data.isFavorite = isFavorite;
          const updateRequest = store.put(data);
          updateRequest.onsuccess = () => resolve();
          updateRequest.onerror = () => reject(updateRequest.error);
        } else {
          resolve();
        }
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  // --- PLACES CRUD ---
  async savePlace(place: PlaceRecord): Promise<void> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('places', 'readwrite');
      const store = transaction.objectStore('places');
      const request = store.put(place);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getPlaces(): Promise<PlaceRecord[]> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('places', 'readonly');
      const store = transaction.objectStore('places');
      const index = store.index('timestamp');
      const request = index.openCursor(null, 'prev');
      const results: PlaceRecord[] = [];

      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue | null>).result;
        if (cursor) {
          results.push(cursor.value);
          cursor.continue();
        } else {
          resolve(results);
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  async deletePlace(id: string): Promise<void> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('places', 'readwrite');
      const store = transaction.objectStore('places');
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // --- MAP TILES CRUD (OFFLINE MAP STORAGE) ---
  async saveMapTile(key: string, blob: Blob): Promise<void> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('map_tiles', 'readwrite');
      const store = transaction.objectStore('map_tiles');
      const record: MapTileRecord = { key, blob, timestamp: Date.now() };
      const request = store.put(record);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getMapTile(key: string): Promise<Blob | null> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('map_tiles', 'readonly');
      const store = transaction.objectStore('map_tiles');
      const request = store.get(key);

      request.onsuccess = () => {
        const result = request.result as MapTileRecord | undefined;
        resolve(result ? result.blob : null);
      };
      request.onerror = () => resolve(null); // Return null on error to query network
    });
  }

  async clearMapTiles(): Promise<void> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('map_tiles', 'readwrite');
      const store = transaction.objectStore('map_tiles');
      const request = store.clear();

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getMapTileCount(): Promise<number> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('map_tiles', 'readonly');
      const store = transaction.objectStore('map_tiles');
      const request = store.count();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(0);
    });
  }

  // --- CHATS CRUD ---
  async saveChatSession(session: ChatSession): Promise<void> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('chats', 'readwrite');
      const store = transaction.objectStore('chats');
      const request = store.put(session);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getChatSessions(): Promise<ChatSession[]> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('chats', 'readonly');
      const store = transaction.objectStore('chats');
      const index = store.index('timestamp');
      const request = index.openCursor(null, 'prev');
      const results: ChatSession[] = [];

      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue | null>).result;
        if (cursor) {
          results.push(cursor.value);
          cursor.continue();
        } else {
          resolve(results);
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  // --- SETTINGS CRUD ---
  async saveSetting(key: string, value: any): Promise<void> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('settings', 'readwrite');
      const store = transaction.objectStore('settings');
      const request = store.put({ key, value });

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getSetting(key: string): Promise<any | null> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('settings', 'readonly');
      const store = transaction.objectStore('settings');
      const request = store.get(key);

      request.onsuccess = () => {
        const result = request.result as { key: string, value: any } | undefined;
        resolve(result ? result.value : null);
      };
      request.onerror = () => resolve(null);
    });
  }
}

export const dbService = new PocketWorldDB();

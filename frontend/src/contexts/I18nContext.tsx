import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

export type Language = 'tr' | 'en';

const LANG_STORAGE_KEY = 'branchcraft_lang';

const translations = {
  tr: {
    // App & Navigation
    navPlayer: 'Oyun Ekranı',
    navStudio: 'Yazar Stüdyosu',
    themeToLight: 'Açık Temaya Geç',
    themeToDark: 'Koyu Temaya Geç',
    langSwitchLabel: 'Dil Değiştir',

    // Lobby
    lobbyEyebrow: 'İnteraktif Mini RPG Motoru',
    lobbyTitle: 'Bir Macera Seç ve Oynamaya Başla',
    lobbySubtitle:
      'Tüm hikayeler, sahne dallanmaları ve RPG kuralları veritabanından dinamik olarak çalışır. İlerlemen tarayıcıda saklanır; sayfayı yenilesen bile kaldığın sahneden devam edebilirsin.',
    lobbyRefresh: 'Listeyi Yenile',
    lobbyBackendError: 'Backend bağlantısı kurulamadı:',
    lobbyRetry: 'Tekrar Dene',
    lobbyLoading: 'Hikayeler yükleniyor...',
    lobbyEmptyTitle: 'Henüz hikaye bulunmuyor',
    lobbyEmptyDesc: 'Backend çalıştığında örnek macera otomatik olarak yüklenecektir.',
    lobbyNoDesc: 'Açıklama eklenmemiş.',
    lobbyMetaCounts: '{nodes} sahne · {edges} seçim',
    lobbyHpUnit: '{val} Can',
    lobbyGoldUnit: '{val} Altın',
    lobbyResume: 'Kaldığın Yerden Devam Et',
    lobbyRestart: 'Baştan Başla',
    lobbyRestartTitle: 'Baştan yeni bir oturum başlat',
    lobbyStart: 'Maceraya Başla',
    lobbyStudioBtn: 'Stüdyo',
    lobbyStudioTitle: "Yazar Stüdyosu'nda Düzenle",
    lobbyLoadError: 'Hikayeler alınamadı.',

    // Player
    playerLoadingScene: 'Sahne yükleniyor...',
    playerSessionError: 'Oyun oturumu açılamadı.',
    playerStartError: 'Yeni oyun oturumu başlatılamadı.',
    playerChoiceError: 'Seçim işlenemedi.',
    playerBackToStories: 'Hikayeler',
    playerBackToList: 'Hikaye Listesine Dön',
    playerHpTitle: 'Karakter Canı',
    playerGoldTitle: 'Altın',
    playerGoldUnit: '{val} Altın',
    playerInventoryTitle: 'Envanter',
    playerBagEmpty: 'Çanta boş',
    playerItemKeyTitle: 'Anahtar: {key}',
    playerHistoryBtn: 'Geçmiş ({count})',
    playerRestartBtn: 'Baştan Başla',
    playerTagDefeated: 'YENİLGİ · CAN TÜKENDİ',
    playerTagStart: 'BAŞLANGIÇ SAHNESİ',
    playerTagEnding: 'HİKAYE SONU',
    playerTagNormal: 'SAHNE · ADIM {step}',
    playerDefeatedTitle: 'Yenilgiye Uğradın',
    playerDefeatedDesc:
      "Son seçimin karakterinin canını 0'a indirdi. Farklı bir rota veya eşya kombinasyonuyla tekrar deneyebilirsin.",
    playerPlayAgain: 'Maceraya Tekrar Başla',
    playerStatsEyebrow: 'Gerçek Oynama İstatistiği',
    playerStatsDetail:
      'Toplam {total} tamamlanan maceranın {reached} tanesi "{title}" sonuna ulaştı.',
    playerYourEnding: 'Senin Sonun',
    playerDiscoverOtherEnding: 'Farklı Bir Son Keşfet (Yeniden Oyna)',
    playerWhatWillYouDo: 'Ne yapacaksın?',
    playerDeadEndWarn:
      "Bu sahneden devam eden hiçbir seçim bulunmuyor (Çıkmaz Sokak). Hikayeyi Yazar Stüdyosu'nda doğrulayabilirsiniz.",
    playerProcessing: 'İşleniyor...',
    playerPathHistory: 'Yol Geçmişi',
    statHp: 'Can',
    statGold: 'Altın',

    // Studio Scene Node
    nodeBadgeStart: 'BAŞLANGIÇ',
    nodeBadgeEnding: 'SON',
    nodeBadgeNormal: 'SAHNE',
    nodeInvalidTitle: 'Graf doğrulama hatası',
    nodeInvalidLabel: 'Hatalı',
    nodeOutCount: '{count} seçim',
    nodeUntitled: 'İsimsiz Sahne',
    nodePreviewEmpty: 'Sahne metni eklemek için tıklayın...',

    // Studio Inspector
    inspectorSceneEyebrow: 'Sahne Düzenleyici',
    inspectorDeleteNodeTitle: 'Bu sahneyi ve bağlantılı oklarını sil',
    inspectorNodeType: 'Sahne Türü',
    inspectorNodeTypeStart: 'START (Başlangıç Sahnesi)',
    inspectorNodeTypeNormal: 'NORMAL (Ara Sahne)',
    inspectorNodeTypeEnding: 'ENDING (Final / Son Sahnesi)',
    inspectorNodeTitle: 'Sahne Başlığı',
    inspectorNodeTitlePlaceholder: 'Örn: Mühürlü Mahzen Kapısı',
    inspectorNodeContent: 'Hikaye Metni',
    inspectorNodeContentPlaceholder:
      'Oyuncunun bu sahnede okuyacağı atmosferik metni yazın...',
    inspectorOutgoingEdges: 'Bu Sahneden Çıkan Seçimler ({count})',
    inspectorNoOutgoingEdges:
      'Henüz çıkış oku yok. Bu kutunun sağındaki noktadan başka bir sahneye ok sürükleyerek seçim oluşturabilirsiniz.',
    inspectorUnnamedChoice: 'İsimsiz Seçim',
    inspectorTargetFallback: 'Hedef',

    inspectorEdgeEyebrow: 'Seçim Oku & Kural Motoru',
    inspectorEdgeTitle: 'Seçim Özellikleri',
    inspectorDeleteEdgeTitle: 'Bu seçim okunu sil',
    inspectorEdgeLabel: 'Seçim Metni',
    inspectorEdgeLabelPlaceholder: 'Oyuncunun tıklayacağı seçim metni...',
    inspectorEdgeOrder: 'Sıra (Display Order)',
    inspectorConditions: 'Koşullar ({count})',
    inspectorAddCondition: 'Koşul Ekle',
    inspectorNoConditions: 'Koşul yok — bu seçenek her zaman açık görünür.',
    inspectorDeleteConditionTitle: 'Koşulu sil',
    inspectorEffects: 'Etkiler ({count})',
    inspectorAddEffect: 'Etki Ekle',
    inspectorNoEffects: 'Etki yok — bu seçim stat veya envanteri değiştirmez.',
    inspectorDeleteEffectTitle: 'Etkiyi sil',
    inspectorItemPlaceholder: 'Örn: pasli_anahtar',
    inspectorStatPlaceholder: 'Örn: gold / hp',
    inspectorEffectStatPlaceholder: 'Örn: hp / gold',

    opGte: '>= (Büyük/Eşit)',
    opLte: '<= (Küçük/Eşit)',
    opEq: '== (Eşit)',
    opHasItem: 'HAS_ITEM (Eşya Var)',
    opLacksItem: 'LACKS_ITEM (Eşya Yok)',

    effAdd: 'ADD (+ Stat Ekle)',
    effSubtract: 'SUBTRACT (- Stat Azalt)',
    effSet: 'SET (= Stat Ayarla)',
    effAddItem: 'ADD_ITEM (+ Eşya Ver)',
    effRemoveItem: 'REMOVE_ITEM (- Eşya Sil)',

    inspectorStoryEyebrow: 'Hikaye Ayarları',
    inspectorStoryTitle: 'Genel Yapılandırma',
    inspectorDeleteStoryTitle: 'Bu hikayeyi kalıcı olarak sil',
    inspectorStoryHint:
      'Bir sahneyi düzenlemek için kutuya, Koşul/Etki eklemek için aradaki ok bağlantısına tıklayın.',
    inspectorStoryName: 'Hikaye Başlığı',
    inspectorStoryDesc: 'Açıklama',
    inspectorInitialStats: 'Başlangıç Karakter Statları',
    inspectorNewStatPlaceholder: 'Yeni stat (örn: karma)',
    inspectorDeleteStatTitle: '{key} statını sil',
    inspectorInitialInventory: 'Başlangıç Envanteri',
    inspectorNoInitialItems: 'Başlangıç eşyası yok.',
    inspectorNewItemPlaceholder: 'Eşya anahtarı (örn: mesale)',
    inspectorAddBtn: 'Ekle',
    inspectorRemoveItemLabel: '{item} eşyasını kaldır',

    // Studio Canvas & Toolbar
    studioSelectStoryAria: 'Hikaye Seç',
    studioSwitchConfirm:
      'Kaydedilmemiş değişiklikler kaybolacak. Başka hikayeye geçilsin mi?',
    studioNewStoryBtn: 'Yeni Hikaye',
    studioAddStart: '+ Başlangıç',
    studioAddNormal: '+ Normal Sahne',
    studioAddEnding: '+ Son (Ending)',
    studioDirty: 'Kaydedilmedi',
    studioValidate: 'Hikayeyi Doğrula',
    studioValidating: 'Taranıyor...',
    studioSave: 'Kaydet',
    studioSaving: 'Kaydediliyor...',
    studioPlayNow: 'Hemen Oyna',
    studioLoadingGraph: 'Hikaye grafı yükleniyor...',
    studioNoStoriesTitle: 'Düzenlenecek hikaye yok',
    studioNoStoriesDesc:
      'Yukarıdaki "+ Yeni Hikaye" butonuna basarak başlayabilirsin.',
    studioDefaultChoice: 'Seçim',
    studioNewChoice: 'Yeni Seçim',
    studioNewStartTitle: 'Yeni Başlangıç',
    studioNewEndingTitle: 'Yeni Son',
    studioNewSceneTitle: 'Sahne {num}',
    studioNewSceneContent: 'Bu sahnede neler oluyor?',
    studioSavedToast: 'Hikaye grafı PostgreSQL veritabanına kaydedildi.',
    studioCreatedToast: "'{title}' oluşturuldu!",
    studioDeletedToast: 'Hikaye silindi.',
    studioDeleteConfirm:
      "'{title}' hikayesini ve tüm sahnelerini silmek istediğine emin misin?",
    studioLoadGraphError: 'Hikaye grafı yüklenemedi.',
    studioSaveGraphError: 'Graf kaydedilemedi.',
    studioValidateError: 'Graf doğrulama başarısız oldu.',
    studioCreateError: 'Yeni hikaye oluşturulamadı.',
    studioDeleteError: 'Hikaye silinemedi.',
    studioUntitledStory: 'Adsız Hikaye',

    // Validation Drawer
    valValidSummary:
      'Graf Geçerli! ({nodes} sahne, {edges} seçim tarandı — kopuk sahne, çıkmaz sokak veya döngü tuzağı yok)',
    valInvalidSummary: '{count} Graf Hatası Bulundu (DFS/BFS Raporu)',
    valCloseAria: 'Doğrulama raporunu kapat',

    // Create Story Modal
    modalTitle: 'Yeni Macera Oluştur',
    modalStoryTitleLabel: 'Hikaye Başlığı',
    modalStoryTitlePlaceholder: 'Örn: Zümrüt Çölün Sırrı',
    modalStoryDescLabel: 'Kısa Açıklama',
    modalStoryDescPlaceholder: 'Oyuncuyu bekleyen dünyayı 1-2 cümleyle tanıt...',
    modalCancel: 'Vazgeç',
    modalSubmit: 'Oluştur ve Stüdyoda Aç',
  },
  en: {
    // App & Navigation
    navPlayer: 'Story Player',
    navStudio: 'Author Studio',
    themeToLight: 'Switch to Light Theme',
    themeToDark: 'Switch to Dark Theme',
    langSwitchLabel: 'Switch Language',

    // Lobby
    lobbyEyebrow: 'Interactive Mini RPG Engine',
    lobbyTitle: 'Choose an Adventure and Start Playing',
    lobbySubtitle:
      'All stories, branching scenes, and RPG rules run dynamically from the database. Your progress is saved in your browser so you can resume anytime.',
    lobbyRefresh: 'Refresh List',
    lobbyBackendError: 'Could not connect to backend:',
    lobbyRetry: 'Retry',
    lobbyLoading: 'Loading stories...',
    lobbyEmptyTitle: 'No stories found yet',
    lobbyEmptyDesc: 'The sample adventure will be loaded automatically once the backend starts.',
    lobbyNoDesc: 'No description provided.',
    lobbyMetaCounts: '{nodes} scenes · {edges} choices',
    lobbyHpUnit: '{val} HP',
    lobbyGoldUnit: '{val} Gold',
    lobbyResume: 'Resume Adventure',
    lobbyRestart: 'Start Over',
    lobbyRestartTitle: 'Start a fresh play session',
    lobbyStart: 'Start Adventure',
    lobbyStudioBtn: 'Studio',
    lobbyStudioTitle: 'Edit in Author Studio',
    lobbyLoadError: 'Could not fetch stories.',

    // Player
    playerLoadingScene: 'Loading scene...',
    playerSessionError: 'Could not open play session.',
    playerStartError: 'Could not start a new play session.',
    playerChoiceError: 'Could not process choice.',
    playerBackToStories: 'Stories',
    playerBackToList: 'Back to Story List',
    playerHpTitle: 'Character HP',
    playerGoldTitle: 'Gold',
    playerGoldUnit: '{val} Gold',
    playerInventoryTitle: 'Inventory',
    playerBagEmpty: 'Bag is empty',
    playerItemKeyTitle: 'Key: {key}',
    playerHistoryBtn: 'History ({count})',
    playerRestartBtn: 'Restart',
    playerTagDefeated: 'DEFEATED · HP DEPLETED',
    playerTagStart: 'START SCENE',
    playerTagEnding: 'STORY ENDING',
    playerTagNormal: 'SCENE · STEP {step}',
    playerDefeatedTitle: 'You Were Defeated',
    playerDefeatedDesc:
      'Your last choice reduced your HP to 0. Try a different route or item combination.',
    playerPlayAgain: 'Play Adventure Again',
    playerStatsEyebrow: 'Live Player Statistics',
    playerStatsDetail:
      'Out of {total} completed adventures, {reached} reached the "{title}" ending.',
    playerYourEnding: 'Your Ending',
    playerDiscoverOtherEnding: 'Discover Another Ending (Replay)',
    playerWhatWillYouDo: 'What will you do?',
    playerDeadEndWarn:
      'There are no outgoing choices from this scene (Dead End). You can validate this story in Author Studio.',
    playerProcessing: 'Processing...',
    playerPathHistory: 'Path History',
    statHp: 'HP',
    statGold: 'Gold',

    // Studio Scene Node
    nodeBadgeStart: 'START',
    nodeBadgeEnding: 'ENDING',
    nodeBadgeNormal: 'SCENE',
    nodeInvalidTitle: 'Graph validation error',
    nodeInvalidLabel: 'Invalid',
    nodeOutCount: '{count} choices',
    nodeUntitled: 'Untitled Scene',
    nodePreviewEmpty: 'Click to add scene narrative...',

    // Studio Inspector
    inspectorSceneEyebrow: 'Scene Inspector',
    inspectorDeleteNodeTitle: 'Delete this scene and its connected edges',
    inspectorNodeType: 'Scene Type',
    inspectorNodeTypeStart: 'START (Opening Scene)',
    inspectorNodeTypeNormal: 'NORMAL (Story Scene)',
    inspectorNodeTypeEnding: 'ENDING (Final Scene)',
    inspectorNodeTitle: 'Scene Title',
    inspectorNodeTitlePlaceholder: 'e.g. Sealed Vault Door',
    inspectorNodeContent: 'Story Narrative',
    inspectorNodeContentPlaceholder:
      'Write the atmospheric narrative the player will read in this scene...',
    inspectorOutgoingEdges: 'Outgoing Choices ({count})',
    inspectorNoOutgoingEdges:
      'No outgoing choices yet. Drag from the right handle of this node to another scene to create a choice.',
    inspectorUnnamedChoice: 'Unnamed Choice',
    inspectorTargetFallback: 'Target',

    inspectorEdgeEyebrow: 'Choice Edge & Rule Engine',
    inspectorEdgeTitle: 'Choice Properties',
    inspectorDeleteEdgeTitle: 'Delete this choice edge',
    inspectorEdgeLabel: 'Choice Text',
    inspectorEdgeLabelPlaceholder: 'Text the player will click...',
    inspectorEdgeOrder: 'Display Order',
    inspectorConditions: 'Conditions ({count})',
    inspectorAddCondition: 'Add Condition',
    inspectorNoConditions: 'No conditions — this choice is always unlocked.',
    inspectorDeleteConditionTitle: 'Delete condition',
    inspectorEffects: 'Effects ({count})',
    inspectorAddEffect: 'Add Effect',
    inspectorNoEffects: 'No effects — this choice does not alter stats or inventory.',
    inspectorDeleteEffectTitle: 'Delete effect',
    inspectorItemPlaceholder: 'e.g. rusty_key',
    inspectorStatPlaceholder: 'e.g. gold / hp',
    inspectorEffectStatPlaceholder: 'e.g. hp / gold',

    opGte: '>= (Greater or Equal)',
    opLte: '<= (Less or Equal)',
    opEq: '== (Equal)',
    opHasItem: 'HAS_ITEM (In Inventory)',
    opLacksItem: 'LACKS_ITEM (Not In Inventory)',

    effAdd: 'ADD (+ Increase Stat)',
    effSubtract: 'SUBTRACT (- Decrease Stat)',
    effSet: 'SET (= Set Stat)',
    effAddItem: 'ADD_ITEM (+ Give Item)',
    effRemoveItem: 'REMOVE_ITEM (- Remove Item)',

    inspectorStoryEyebrow: 'Story Settings',
    inspectorStoryTitle: 'General Configuration',
    inspectorDeleteStoryTitle: 'Permanently delete this story',
    inspectorStoryHint:
      'Click a scene node to edit its narrative, or click an edge arrow to configure Conditions & Effects.',
    inspectorStoryName: 'Story Title',
    inspectorStoryDesc: 'Description',
    inspectorInitialStats: 'Initial Character Stats',
    inspectorNewStatPlaceholder: 'New stat (e.g. karma)',
    inspectorDeleteStatTitle: 'Delete {key} stat',
    inspectorInitialInventory: 'Initial Inventory',
    inspectorNoInitialItems: 'No starting items.',
    inspectorNewItemPlaceholder: 'Item key (e.g. torch)',
    inspectorAddBtn: 'Add',
    inspectorRemoveItemLabel: 'Remove {item}',

    // Studio Canvas & Toolbar
    studioSelectStoryAria: 'Select Story',
    studioSwitchConfirm:
      'Unsaved changes will be lost. Switch to another story?',
    studioNewStoryBtn: 'New Story',
    studioAddStart: '+ Start',
    studioAddNormal: '+ Normal Scene',
    studioAddEnding: '+ Ending',
    studioDirty: 'Unsaved',
    studioValidate: 'Validate Story',
    studioValidating: 'Scanning...',
    studioSave: 'Save',
    studioSaving: 'Saving...',
    studioPlayNow: 'Play Now',
    studioLoadingGraph: 'Loading story graph...',
    studioNoStoriesTitle: 'No stories to edit',
    studioNoStoriesDesc: 'Click "+ New Story" above to get started.',
    studioDefaultChoice: 'Choice',
    studioNewChoice: 'New Choice',
    studioNewStartTitle: 'New Start',
    studioNewEndingTitle: 'New Ending',
    studioNewSceneTitle: 'Scene {num}',
    studioNewSceneContent: 'What happens in this scene?',
    studioSavedToast: 'Story graph saved to PostgreSQL.',
    studioCreatedToast: "'{title}' created!",
    studioDeletedToast: 'Story deleted.',
    studioDeleteConfirm:
      "Are you sure you want to delete '{title}' and all its scenes?",
    studioLoadGraphError: 'Could not load story graph.',
    studioSaveGraphError: 'Could not save graph.',
    studioValidateError: 'Graph validation failed.',
    studioCreateError: 'Could not create new story.',
    studioDeleteError: 'Could not delete story.',
    studioUntitledStory: 'Untitled Story',

    // Validation Drawer
    valValidSummary:
      'Graph Valid! ({nodes} scenes, {edges} choices scanned — no unreachable nodes, dead ends, or trap cycles)',
    valInvalidSummary: '{count} Graph Issue(s) Found (DFS/BFS Report)',
    valCloseAria: 'Close validation report',

    // Create Story Modal
    modalTitle: 'Create New Adventure',
    modalStoryTitleLabel: 'Story Title',
    modalStoryTitlePlaceholder: 'e.g. Secret of the Emerald Desert',
    modalStoryDescLabel: 'Short Description',
    modalStoryDescPlaceholder: 'Introduce the world in 1-2 sentences...',
    modalCancel: 'Cancel',
    modalSubmit: 'Create & Open in Studio',
  },
} as const;

export type TranslationKey = keyof typeof translations.tr;

interface I18nContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function getInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'tr' || saved === 'en') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'tr';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(getInitialLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'tr' ? 'en' : 'tr'));
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>): string => {
      let text: string = translations[lang][key] ?? translations.tr[key] ?? key;
      if (params) {
        for (const [paramKey, paramValue] of Object.entries(params)) {
          text = text.split(`{${paramKey}}`).join(String(paramValue));
        }
      }
      return text;
    },
    [lang],
  );

  return (
    <I18nContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}

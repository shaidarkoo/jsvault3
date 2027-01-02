/* ========================================================================
   1. CONSTANTS, PALETTES & APPLICATION STATE
   ======================================================================== */
const STORAGE_KEY = 'js_vault_pro_v5';
const GIST_DB_FILENAME = 'js-vault-database.json';

const COLOR_PALETTE = [
  { name: 'Blau', hex: '#3b82f6' },
  { name: 'Himmelblau', hex: '#0ea5e9' },
  { name: 'Türkis', hex: '#06b6d4' },
  { name: 'Teal', hex: '#14b8a6' },
  { name: 'Smaragd', hex: '#10b981' },
  { name: 'Grün', hex: '#22c55e' },
  { name: 'Limette', hex: '#84cc16' },
  { name: 'Gelb', hex: '#eab308' },
  { name: 'Bernstein', hex: '#f59e0b' },
  { name: 'Orange', hex: '#f97316' },
  { name: 'Rot', hex: '#ef4444' },
  { name: 'Rose', hex: '#f43f5e' },
  { name: 'Pink', hex: '#ec4899' },
  { name: 'Fuchsia', hex: '#d946ef' },
  { name: 'Violett', hex: '#a855f7' },
  { name: 'Indigo', hex: '#6366f1' },
  { name: 'Braun', hex: '#a16207' },
  { name: 'Schiefer', hex: '#64748b' },
  { name: 'Silber', hex: '#a1a1aa' },
  { name: 'Weiß', hex: '#f4f4f5' }
];

const ACCENT_PRESETS = [
  { id: 'rainbow', name: 'Rainbow (Animiert)', hex: 'linear-gradient(135deg, #f43f5e, #f59e0b, #10b981, #3b82f6, #a855f7)', baseHex: '#ec4899', hover: '#db2777', soft: 'rgba(236, 72, 153, 0.16)', border: 'rgba(236, 72, 153, 0.42)', isRainbow: true },
  { id: 'blue', name: 'Kobaltblau', hex: '#3b82f6', hover: '#2563eb', soft: 'rgba(59, 130, 246, 0.16)', border: 'rgba(59, 130, 246, 0.38)' },
  { id: 'emerald', name: 'Smaragd', hex: '#10b981', hover: '#059669', soft: 'rgba(16, 185, 129, 0.16)', border: 'rgba(16, 185, 129, 0.38)' },
  { id: 'violet', name: 'Violett', hex: '#8b5cf6', hover: '#7c3aed', soft: 'rgba(139, 92, 246, 0.16)', border: 'rgba(139, 92, 246, 0.38)' },
  { id: 'amber', name: 'Bernstein', hex: '#f59e0b', hover: '#d97706', soft: 'rgba(245, 158, 11, 0.16)', border: 'rgba(245, 158, 11, 0.38)' },
  { id: 'rose', name: 'Rubinrot', hex: '#f43f5e', hover: '#e11d48', soft: 'rgba(244, 63, 94, 0.16)', border: 'rgba(244, 63, 94, 0.38)' },
  { id: 'cyan', name: 'Eisblau', hex: '#06b6d4', hover: '#0891b2', soft: 'rgba(6, 182, 212, 0.16)', border: 'rgba(6, 182, 212, 0.38)' },
  { id: 'zinc', name: 'Monochrom', hex: '#e4e4e7', hover: '#ffffff', soft: 'rgba(228, 228, 231, 0.14)', border: 'rgba(228, 228, 231, 0.35)' }
];

const INITIAL_DEMO_DATA = {
  settings: {
    itemPrefix: 'ART-',
    boxPrefix: 'BOX-',
    accentId: 'blue',
    showBoxColorOnQr: true,
    showBoxContentsOnQr: true,
    qrLabelStyle: 'sticker',
    qrLabelSize: 's',
    mobileQuickMode: false,
    lastUsedBoxId: '',
    lastUsedCategory: '',
    githubToken: '',
    githubGistId: '',
    rawgKey: ''
  },
  categories: [
    { id: 'cat-1', name: 'Technik & Kabel', color: '#3b82f6' },
    { id: 'cat-2', name: 'Werkzeug', color: '#10b981' },
    { id: 'cat-3', name: 'Kleidung', color: '#f59e0b' },
    { id: 'cat-4', name: 'Büro & Dokumente', color: '#a855f7' },
    { id: 'cat-5', name: 'Vinyl', color: '#06b6d4' },
    { id: 'cat-6', name: 'CD', color: '#ec4899' },
    { id: 'cat-7', name: 'Haushalt', color: '#f43f5e' },
    { id: 'cat-8', name: 'Sonstiges', color: '#71717a' }
  ],
  boxes: [
    { id: 'BOX-01', name: 'Kabel, Adapter & Netzteile', location: 'Regal Arbeitszimmer', category: 'Technik & Kabel', color: '#3b82f6', description: 'USB-C, HDMI, Ethernet und Ladegeräte' },
    { id: 'BOX-02', name: 'Elektrowerkzeug & Zubehör', location: 'Kellerregal', category: 'Werkzeug', color: '#10b981', description: 'Akkuschrauber, Bits, Messgeräte' },
    { id: 'BOX-03', name: 'Winterkleidung & Outdoor', location: 'Kleiderschrank Oben', category: 'Kleidung', color: '#f59e0b', description: 'Mützen, Handschuhe, Funktionsjacken' }
  ],
  items: [
    { id: 'ART-0001', boxId: 'BOX-01', name: 'HDMI 2.1 Ultra-High-Speed Kabel (2m)', category: 'Technik & Kabel', releaseYear: '', qty: 4, status: 'Eingelagert', notes: 'Geflochten, schwarz', image: '' },
    { id: 'ART-0002', boxId: 'BOX-01', name: 'USB-C Hub 7-in-1', category: 'Technik & Kabel', releaseYear: '', qty: 1, status: 'In Benutzung', notes: 'Auf dem Schreibtisch', image: '' },
    { id: 'ART-0003', boxId: 'BOX-02', name: 'Bosch Akku-Bohrschrauber 18V', category: 'Werkzeug', releaseYear: '', qty: 1, status: 'Verliehen', notes: 'Verliehen an Lukas', image: '' },
    { id: 'ART-0004', boxId: 'BOX-02', name: 'Wera Bit-Set 32-teilig', category: 'Werkzeug', releaseYear: '', qty: 2, status: 'Eingelagert', notes: 'Vollständig geprüft', image: '' },
    { id: 'ART-0005', boxId: 'BOX-03', name: 'Merino Beanie & Handschuhe', category: 'Kleidung', releaseYear: '', qty: 2, status: 'Eingelagert', notes: 'Frisch gewaschen', image: '' },
    { id: 'ART-0006', boxId: 'BOX-01', name: 'Altes Micro-USB Kabelkonvolut', category: 'Technik & Kabel', releaseYear: '', qty: 9, status: 'Aussortieren', notes: 'Kann zum Wertstoffhof', image: '' }
  ]
};

const appState = {
  settings: JSON.parse(JSON.stringify(INITIAL_DEMO_DATA.settings)),
  categories: JSON.parse(JSON.stringify(INITIAL_DEMO_DATA.categories)),
  boxes: [],
  items: [],
  uiMode: 'auto',
  pcTab: 'inventory',
  mobileTab: 'inventory',
  newCatColor: '#3b82f6',
  filters: { search: '', boxId: '', category: '', status: '', quick: '' },
  sort: { key: '', dir: 'asc' },
  urlFilter: null
};

const cloudState = {
  isSyncing: false,
  lastSyncedAt: '',
  pushDebounceTimer: null,
  localFileHandle: null,
  localFileName: ''
};

const runtime = {
  cameraStream: null,
  cameraFacingMode: 'environment',
  pendingCapturedDataUrl: '',
  qrScannerStream: null,
  qrScanAnimId: null,
  zxingReader: null,
  scannerMode: 'global',
  currentQrTargetUrl: '',
  currentQrType: 'box',
  currentQrId: '',
  pendingConfirmCallback: null,
  syncCandidates: [],
  itemExtraPhotos: [],
  lightboxPhotos: [],
  lightboxIndex: 0
};

let brandSvgUidCounter = 0;

const SYNC_META_KEY = 'js_vault_sync_meta';
let storageLocked = false;
let changeSeq = 0;
let pushRunning = false;

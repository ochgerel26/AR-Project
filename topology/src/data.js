// ── DEVICE_INFO — object keyed by modelLoader property name ──
// main.js дотор root.userData.key = 'm_router' гэж тохируулсантай таарна
export const DEVICE_INFO = {
  m_router: {
    id: 'router',
    icon: '🌐',
    name: 'ROUTER',
    type: 'Core Network Device',
    color: '#00f5ff',
    mediaType: 'video',
    mediaSrc: 'https://www.youtube.com/embed/AkxqkoxErRk?rel=0',
    info: [
      'Ялгаатай сүлжээ хооронд пакет дамжуулдаг',
      'Routing Table ашиглан оновчтой зам сонгодог',
      'OSI загварын 3-р давхаргад ажилладаг',
      'NAT, DHCP үүрэг гүйцэтгэдэг',
      'WAN болон LAN-г холбодог гол цэг',
      'Статик болон динамик чиглүүлэлт дэмждэг',
    ],
  },

  m_switch: {
    id: 'switch',
    icon: '🔀',
    name: 'SWITCH',
    type: 'Layer 2 Switch',
    color: '#00ff88',
    mediaType: 'video',
    mediaSrc: 'https://www.youtube.com/embed/H7-NR3Q3BeI?rel=0',
    info: [
      'Дотоод сүлжээнд frame дамжуулдаг',
      'MAC address learning хийдэг',
      'VLAN segmentation боломжтой',
      'Full-duplex холболт дэмждэг',
      'OSI 2-р давхаргад ажилладаг',
      'CAM table ашиглан шуурхай дамжуулдаг',
    ],
  },

  m_server: {
    id: 'server',
    icon: '🖥',
    name: 'SERVER',
    type: 'Application Server',
    color: '#ff6b35',
    mediaType: 'audio',
    mediaSrc: null,
    info: [
      'DHCP/DNS/Web үйлчилгээ үзүүлдэг',
      'Client-Server моделийн дагуу ажилладаг',
      'HTTP, FTP, SMTP протоколуудыг дэмждэг',
      '24/7 тасралтгүй ажиллах чадвартай',
      'Өгөгдөл хадгалах, боловсруулах үүрэгтэй',
      'Rack-mounted эсвэл tower хэлбэртэй байдаг',
    ],
  },

  m_pc: {
    id: 'pc',
    icon: '💻',
    name: 'PC / CLIENT',
    type: 'End User Device',
    color: '#ffd700',
    mediaType: 'text',
    mediaSrc: null,
    info: [
      'Сүлжээний эцсийн хэрэглэгчийн төхөөрөмж',
      'IP хаяг авч сүлжээнд нэгддэг',
      'TCP/IP стекийг бүрэн ашигладаг',
      'DNS серверээс домэйн нэрийг олдог',
      'HTTP/HTTPS ашиглан вэб хандалт хийдэг',
      'OSI загварын бүх давхаргыг ашигладаг',
    ],
  },

  m_mouse: {
    id: 'mouse',
    icon: '🖱',
    name: 'MOUSE',
    type: 'Peripheral Device',
    color: '#a855f7',
    mediaType: 'text',
    mediaSrc: null,
    info: [
      'Хэрэглэгчийн оролтын төхөөрөмж',
      'USB эсвэл Bluetooth холболттой',
      'Курсорын хөдөлгөөнийг удирддаг',
      'Компьютерт дохио дамжуулдаг',
      'Optical эсвэл Laser мэдрэгч ашигладаг',
      'DPI тохиргоогоор мэдрэмжийг өөрчилдөг',
    ],
  },

  m_firewall: {
    id: 'firewall',
    icon: '�',
    name: 'FIREWALL',
    type: 'Security Device',
    color: '#ff4757',

    mediaType: 'video',
    mediaSrc: 'https://www.youtube.com/embed/9GZlVOafYTg?si=jUQE0j7zALW97ePd',
    info: [
      'Сүлжээний аюулгүй байдлыг хангадаг',
      'ACL дүрмийн дагуу урсгалыг шүүдэг',
      'Stateful packet inspection ажиллуулдаг',
      'OSI 3-4-р давхаргад хамгаалалт үзүүлдэг',
      'DoS/DDoS халдлагаас хамгаалдаг',
      'IDS/IPS системтэй хамтран ажилладаг',
    ],
  },

};

// ── Topology links ────────────────────────────────────────────
export const LINKS = [
  ['router',  'firewall'],
  ['router',  'switch'],
  ['router',  'server'],
  ['router',  'ap'],
  ['switch',  'server'],
  ['switch',  'pc'],
  ['ap',      'pc'],
];
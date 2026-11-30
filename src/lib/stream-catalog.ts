import type { Stream } from './data';
import { CHANNEL_SCHEDULES } from '@/data/channelSchedules';

export interface ChannelMasterData {
  id: string;
  aliases: string[];
  streamer: string;
  title: string;
  category: string;
  platform: Stream['platform'];
  platformChannelId?: string;
  liveVideoId: string;
  supportsChannelLiveEmbed?: boolean;
  streamUrl: string;
  thumbnailUrl: string;
  viewerCount: number;
  isLive: boolean;
  situation: 'live' | 'offline';
  description?: string;
  tags?: string[];
}

export const MASTER_CHANNELS: Record<string, ChannelMasterData> = {
  luzu: {
    id: 'luzu_live',
    aliases: ['luzu_live', 'luzu-tv', 'luzu'],
    streamer: 'LUZU TV',
    title: 'Nadie Dice Nada - En Vivo',
    category: 'Streaming',
    platform: 'YouTube',
    platformChannelId: 'UCTHaNTsP7hsVgBxARZTuajw',
    liveVideoId: '',
    supportsChannelLiveEmbed: true,
    streamUrl: 'https://www.youtube.com/@luzutv/live',
    thumbnailUrl: 'https://www.inforoldan.com/luzu.png',
    viewerCount: 94200,
    isLive: true,
    situation: 'live',
    tags: ['Luzu', 'NadieDiceNada', 'Humor', 'BuenosAires'],
  },
  olga: {
    id: 'olga_live',
    aliases: ['olga_live', 'olga-envivo', 'olga'],
    streamer: 'OLGA',
    title: 'Soñé Que Volaba - Migue Granados',
    category: 'Streaming',
    platform: 'YouTube',
    platformChannelId: 'UC7mJ2EDXFomeDIRFu5FtEbA',
    liveVideoId: '',
    supportsChannelLiveEmbed: true,
    streamUrl: 'https://www.youtube.com/@olgaenvivo_/live',
    thumbnailUrl: 'https://www.inforoldan.com/logo-olga.png',
    viewerCount: 88700,
    isLive: true,
    situation: 'live',
    tags: ['Olga', 'MigueGranados', 'Música', 'Humor'],
  },
  blender: {
    id: 'blender_live',
    aliases: ['blender_live', 'blender-oficial', 'blender', 'estoesblender'],
    streamer: 'BLENDER',
    title: 'Hay Algo Ahí - Tomás Rebord',
    category: 'Streaming',
    platform: 'YouTube',
    platformChannelId: 'UC6pJGaMdx5Ter_8zYbLoRgA',
    liveVideoId: '',
    streamUrl: 'https://www.youtube.com/@estoesblender/live',
    thumbnailUrl: 'https://www.inforoldan.com/blender.jpg',
    viewerCount: 41200,
    isLive: true,
    situation: 'live',
    tags: ['Blender', 'Actualidad', 'Debate'],
  },
  gelatina: {
    id: 'gelatina_live',
    aliases: ['gelatina_live', 'gelatina-canal', 'gelatina'],
    streamer: 'GELATINA',
    title: 'Tres Estrellas - Pedro Rosemblat',
    category: 'Streaming',
    platform: 'YouTube',
    platformChannelId: 'UCWSfXECGo1qK_H7SXRaUSMg',
    liveVideoId: '',
    streamUrl: 'https://www.youtube.com/@somosgelatina/live',
    thumbnailUrl: 'https://www.inforoldan.com/gelatina.png',
    viewerCount: 36500,
    isLive: true,
    situation: 'live',
    tags: ['Gelatina', 'Jingles', 'Política'],
  },
  bondi: {
    id: 'bondi_live',
    aliases: ['bondi_live', 'bondi-live', 'bondi'],
    streamer: 'BONDI LIVE',
    title: 'Bondi Live Streaming Oficial',
    category: 'Streaming',
    platform: 'YouTube',
    platformChannelId: 'UCnZidingmuqNkaT9Wm64Xxg',
    liveVideoId: '',
    supportsChannelLiveEmbed: true,
    streamUrl: 'https://www.youtube.com/channel/UCnZidingmuqNkaT9Wm64Xxg/live',
    thumbnailUrl: 'https://www.inforoldan.com/logo-bondi.jpg',
    viewerCount: 29800,
    isLive: true,
    situation: 'live',
    tags: ['Bondi', 'Espectáculos', 'Farándula'],
  },
  republicaz: {
    id: 'republicaz_live',
    aliases: ['republicaz_live', 'republicaz', 'republica z'],
    streamer: 'REPÚBLICA Z',
    title: 'República Z En Vivo',
    category: 'Streaming',
    platform: 'YouTube',
    platformChannelId: 'UCmk9kjghfkM3k8I6jioDr3g',
    liveVideoId: '',
    streamUrl: 'https://www.youtube.com/@republicaz/live',
    thumbnailUrl: 'https://www.inforoldan.com/z.jpg',
    viewerCount: 24500,
    isLive: true,
    situation: 'live',
    tags: ['RepublicaZ', 'Streaming', 'Entretenimiento'],
  },
  tn: {
    id: 'tn_live',
    aliases: ['tn_live', 'tn-noticias', 'tn', 'todonoticias'],
    streamer: 'TN',
    title: 'TN En Vivo 24 Horas - Todo Noticias',
    category: 'TV Noticias',
    platform: 'YouTube',
    platformChannelId: 'UCj6PcyLvpnIRT_2W_mwa9Aw',
    liveVideoId: '',
    supportsChannelLiveEmbed: true,
    streamUrl: 'https://www.youtube.com/@todonoticias/live',
    thumbnailUrl: 'https://www.inforoldan.com/logo-tn.png',
    viewerCount: 75400,
    isLive: true,
    situation: 'live',
    tags: ['TN', 'Noticias', 'Argentina', 'Urgente'],
  },
  c5n: {
    id: 'c5n_live',
    aliases: ['c5n_live', 'c5n-vivo', 'c5n'],
    streamer: 'C5N',
    title: 'C5N La Realidad en Vivo',
    category: 'TV Noticias',
    platform: 'YouTube',
    platformChannelId: 'UCFgk2Q2mVO1BklRQhSv6p0w',
    liveVideoId: '',
    supportsChannelLiveEmbed: true,
    streamUrl: 'https://www.youtube.com/@c5n/live',
    thumbnailUrl: 'https://www.inforoldan.com/logo-C5N.png',
    viewerCount: 68900,
    isLive: true,
    situation: 'live',
    tags: ['C5N', 'Noticias', 'Economía', 'Política'],
  },
  ln: {
    id: 'ln_live',
    aliases: ['ln_live', 'lanacion-mas', 'ln+'],
    streamer: 'LA NACIÓN +',
    title: 'LN+ La Nación Más en Vivo',
    category: 'TV Noticias',
    platform: 'YouTube',
    platformChannelId: 'UCba3hpU7EFBSk817y9qZkiA',
    liveVideoId: '',
    supportsChannelLiveEmbed: true,
    streamUrl: 'https://www.youtube.com/@lanacion/live',
    thumbnailUrl: 'https://www.inforoldan.com/logo-LN.jpg',
    viewerCount: 54100,
    isLive: true,
    situation: 'live',
    tags: ['LN+', 'Opinión', 'Debate', 'Información'],
  },
  cronica: {
    id: 'cronica_live',
    aliases: ['cronica_live', 'cronica-tv', 'cronica'],
    streamer: 'CRÓNICA TV',
    title: 'Crónica TV - Firme Junto al Pueblo',
    category: 'TV Noticias',
    platform: 'YouTube',
    platformChannelId: 'UCT7KFGv6s2a-rh2Jq8ZdM1g',
    liveVideoId: '',
    supportsChannelLiveEmbed: true,
    streamUrl: 'https://www.youtube.com/@cronicatv/live',
    thumbnailUrl: 'https://www.inforoldan.com/cronica.jpg',
    viewerCount: 44300,
    isLive: true,
    situation: 'live',
    tags: ['Cronica', 'PlacasRojas', 'Popular'],
  },
  a24: {
    id: 'a24_live',
    aliases: ['a24_live', 'a24'],
    streamer: 'A24',
    title: 'A24 En Vivo - Noticias y Actualidad',
    category: 'TV Noticias',
    platform: 'YouTube',
    platformChannelId: 'UCR9120YBAqMfntqgRTKmkjQ',
    liveVideoId: '',
    supportsChannelLiveEmbed: true,
    streamUrl: 'https://www.youtube.com/@A24com/live',
    thumbnailUrl: 'https://www.inforoldan.com/logo-a24.png',
    viewerCount: 33400,
    isLive: true,
    situation: 'live',
    tags: ['A24', 'Noticias', 'Argentina'],
  },
  c26: {
    id: 'c26_live',
    aliases: ['c26_live', 'canal-26', 'canal 26'],
    streamer: 'CANAL 26',
    title: 'Canal 26 En Vivo - Noticias Internacionales',
    category: 'TV Noticias',
    platform: 'YouTube',
    platformChannelId: 'UCrpMfcQNog595v5gAS-oUsQ',
    liveVideoId: '',
    streamUrl: 'https://www.youtube.com/@canal26/live',
    thumbnailUrl: 'https://www.inforoldan.com/26.png',
    viewerCount: 26800,
    isLive: true,
    situation: 'live',
    tags: ['Canal26', 'Internacional', 'Noticias'],
  },
  ip: {
    id: 'ip_live',
    aliases: ['ip_live', 'ip-noticias', 'ip noticias'],
    streamer: 'IP NOTICIAS',
    title: 'IP Noticias En Vivo - Información Periodística',
    category: 'TV Noticias',
    platform: 'YouTube',
    platformChannelId: 'UC1bBjOZieJWHbsFA0LwjjJA',
    liveVideoId: '',
    supportsChannelLiveEmbed: true,
    streamUrl: 'https://www.youtube.com/channel/UC1bBjOZieJWHbsFA0LwjjJA/live',
    thumbnailUrl: 'https://www.inforoldan.com/ipnoti.jpg',
    viewerCount: 19500,
    isLive: true,
    situation: 'live',
    tags: ['IP', 'Noticias', 'Actualidad'],
  },
  net: {
    id: 'net_live',
    aliases: ['net_live', 'net-tv', 'net tv'],
    streamer: 'NET TV',
    title: 'Net TV En Vivo',
    category: 'TV Noticias',
    platform: 'YouTube',
    platformChannelId: 'UC8aY1r3sNj1nujEisGkxtyA',
    liveVideoId: '',
    supportsChannelLiveEmbed: true,
    streamUrl: 'https://www.youtube.com/channel/UC8aY1r3sNj1nujEisGkxtyA/live',
    thumbnailUrl: 'https://www.inforoldan.com/logo-net.jpg',
    viewerCount: 18200,
    isLive: true,
    situation: 'live',
    tags: ['NetTV', 'Noticias', 'Entretenimiento'],
  },
  america: {
    id: 'america_live',
    aliases: ['america_live', 'america-tv', 'américa'],
    streamer: 'AMÉRICA TV',
    title: 'América TV En Vivo',
    category: 'TV Abierta',
    platform: 'YouTube',
    platformChannelId: 'UC6NVDkuzY2exMOVFw4i9oHw',
    liveVideoId: '',
    supportsChannelLiveEmbed: true,
    streamUrl: 'https://www.youtube.com/channel/UC6NVDkuzY2exMOVFw4i9oHw/live',
    thumbnailUrl: 'https://www.inforoldan.com/america.jpg',
    viewerCount: 39500,
    isLive: true,
    situation: 'live',
    tags: ['AmericaTV', 'Entretenimiento', 'Intrusos'],
  },
  elnueve: {
    id: 'elnueve_live',
    aliases: ['elnueve_live', 'el-nueve', 'canal 9', 'el nueve'],
    streamer: 'EL NUEVE',
    title: 'El Nueve En Vivo - Canal 9 HD',
    category: 'TV Abierta',
    platform: 'YouTube',
    platformChannelId: 'UCUT4NmGqjrVpKf2JyiS_bbA',
    liveVideoId: '',
    supportsChannelLiveEmbed: true,
    streamUrl: 'https://www.youtube.com/channel/UCUT4NmGqjrVpKf2JyiS_bbA/live',
    thumbnailUrl: 'https://www.inforoldan.com/92.jpg',
    viewerCount: 31000,
    isLive: true,
    situation: 'live',
    tags: ['ElNueve', 'Bendita', 'Televisión'],
  },
  telefe: {
    id: 'telefe_live',
    aliases: ['telefe_live', 'telefe-canal', 'telefe'],
    streamer: 'TELEFE',
    title: 'Telefe En Vivo Oficial',
    category: 'TV Abierta',
    platform: 'YouTube',
    platformChannelId: 'UChxGASjdNEYHhVKpl667Huw',
    liveVideoId: '',
    streamUrl: 'https://www.youtube.com/@telefenoticias/live',
    thumbnailUrl: 'https://www.inforoldan.com/logo-telefe.png',
    viewerCount: 82000,
    isLive: true,
    situation: 'live',
    tags: ['Telefe', 'GranHermano', 'Familiar'],
  },
  eltrece: {
    id: 'eltrece_live',
    aliases: ['eltrece_live', 'eltrece-canal', 'el trece', 'canal 13'],
    streamer: 'EL TRECE',
    title: 'El Trece En Vivo HD',
    category: 'TV Abierta',
    platform: 'YouTube',
    platformChannelId: 'UC0DM_mHV2u6dj8ig51GkQwg',
    liveVideoId: '',
    streamUrl: 'https://www.youtube.com/@eltrece/live',
    thumbnailUrl: 'https://www.inforoldan.com/logo-eltrece.jpg',
    viewerCount: 51200,
    isLive: true,
    situation: 'live',
    tags: ['ElTrece', 'Canal13', 'Entretenimiento'],
  },
  tvpublica: {
    id: 'tvpublica_live',
    aliases: ['tvpublica_live', 'tv-publica', 'tv publica', 'tv pública'],
    streamer: 'TV PÚBLICA',
    title: 'Televisión Pública Argentina',
    category: 'TV Abierta',
    platform: 'YouTube',
    platformChannelId: 'UCs231K71Bnu5295_x0MB5Pg',
    liveVideoId: '',
    supportsChannelLiveEmbed: true,
    streamUrl: 'https://www.youtube.com/channel/UCs231K71Bnu5295_x0MB5Pg/live',
    thumbnailUrl: 'https://www.inforoldan.com/tvp.jpg',
    viewerCount: 22400,
    isLive: true,
    situation: 'live',
    tags: ['TVPublica', 'Cultura', 'Federal'],
  },
  tycsports: {
    id: 'tycsports_live',
    aliases: ['tycsports_live', 'tyc-sports', 'tyc sports'],
    streamer: 'TYC SPORTS',
    title: 'TyC Sports En Vivo - Fútbol y Polideportivo',
    category: 'Deportes',
    platform: 'YouTube',
    platformChannelId: 'UC72ZaBKI-Bo5fjmWEYonhJw',
    liveVideoId: '',
    streamUrl: 'https://www.youtube.com/@tycsports/live',
    thumbnailUrl: 'https://www.inforoldan.com/tyc.png',
    viewerCount: 79500,
    isLive: true,
    situation: 'live',
    tags: ['TyCSports', 'Fútbol', 'AFA', 'Selección'],
  },
  espn: {
    id: 'espn_live',
    aliases: ['espn_live', 'espn-argentina', 'espn', 'espn argentina'],
    streamer: 'ESPN ARGENTINA',
    title: 'ESPN F90 y SportsCenter',
    category: 'Deportes',
    platform: 'YouTube',
    platformChannelId: 'UCFmMw7yTuLTCuMhpZD5dVsg',
    liveVideoId: '',
    streamUrl: 'https://www.youtube.com/@espnfans/live',
    thumbnailUrl: 'https://www.inforoldan.com/dsport.png',
    viewerCount: 71000,
    isLive: true,
    situation: 'live',
    tags: ['ESPN', 'F90', 'Champions', 'Libertadores'],
  },
  dsports: {
    id: 'dsports_live',
    aliases: ['dsports_live', 'dsports-radio', 'dsports'],
    streamer: 'DSPORTS',
    title: 'DSports Radio 103.1 FM - El Sonido del Deporte',
    category: 'Deportes',
    platform: 'YouTube',
    platformChannelId: 'UCsQkem-z6-0uHu5-9JBHmrQ',
    liveVideoId: '',
    streamUrl: 'https://www.youtube.com/@DSportsRadio/live',
    thumbnailUrl: 'https://www.inforoldan.com/dsport.png',
    viewerCount: 25400,
    isLive: true,
    situation: 'live',
    tags: ['DSports', 'Deportes', 'Fútbol'],
  },
  urbanaplay: {
    id: 'urbanaplay_live',
    aliases: ['urbanaplay_live', 'urbana-play', 'urbana play'],
    streamer: 'URBANA PLAY',
    title: 'Urbana Play 104.3 FM - Video Stream',
    category: 'Radio',
    platform: 'YouTube',
    platformChannelId: 'UCC1kfsMJko54AqxtcFECt-A',
    liveVideoId: '',
    supportsChannelLiveEmbed: true,
    streamUrl: 'https://www.youtube.com/@UrbanaPlayFM/live',
    thumbnailUrl: 'https://www.inforoldan.com/urbana.jpg',
    viewerCount: 46800,
    isLive: true,
    situation: 'live',
    tags: ['UrbanaPlay', 'AndyKusnetzoff', 'Musica'],
  },
  vorterix: {
    id: 'vorterix_live',
    aliases: ['vorterix_live', 'vorterix-oficial', 'vorterix'],
    streamer: 'VORTERIX',
    title: 'Vorterix Multimedia - Mario Pergolini',
    category: 'Radio',
    platform: 'YouTube',
    platformChannelId: 'UCvCTWHCbBC0b9UIeLeNs8ug',
    liveVideoId: '',
    streamUrl: 'https://www.youtube.com/@VorterixOficial/live',
    thumbnailUrl: 'https://www.inforoldan.com/logo-vorterix.png',
    viewerCount: 38200,
    isLive: true,
    situation: 'live',
    tags: ['Vorterix', 'Pergolini', 'Rock', 'Stream'],
  },
  neura: {
    id: 'neura_live',
    aliases: ['neura_live', 'neura-media', 'neura'],
    streamer: 'NEURA',
    title: 'Neura Media En Vivo - Alejandro Fantino',
    category: 'Streaming',
    platform: 'YouTube',
    platformChannelId: 'UC-40U87JsevMIMn7PMw4jPw',
    liveVideoId: '',
    streamUrl: 'https://www.youtube.com/@neuramedia/live',
    thumbnailUrl: 'https://www.inforoldan.com/neura.jpg',
    viewerCount: 35600,
    isLive: true,
    situation: 'live',
    tags: ['Neura', 'Fantino', 'Streaming'],
  },
  carajo: {
    id: 'carajo_live',
    aliases: ['carajo_live', 'carajo-stream', 'carajo'],
    streamer: 'CARAJO',
    title: 'Carajo Stream En Vivo',
    category: 'Streaming',
    platform: 'YouTube',
    platformChannelId: 'UC4mdhKZXjrKoq5aVG6juHEg',
    liveVideoId: '',
    streamUrl: 'https://www.youtube.com/@CarajoStream/live',
    thumbnailUrl: 'https://www.inforoldan.com/logo-carajo.jpg',
    viewerCount: 22100,
    isLive: true,
    situation: 'live',
    tags: ['Carajo', 'Stream', 'Debate'],
  },
  radioconvos: {
    id: 'radioconvos_live',
    aliases: ['radioconvos_live', 'radio-con-vos', 'radio con vos'],
    streamer: 'RADIO CON VOS',
    title: 'Radio Con Vos 89.9 FM En Vivo',
    category: 'Radio',
    platform: 'YouTube',
    platformChannelId: 'UCxDteokWBemJvLI_I0VUGdA',
    liveVideoId: '',
    streamUrl: 'https://www.youtube.com/@radioconvos89.9/live',
    thumbnailUrl: 'https://www.inforoldan.com/vos.jpg',
    viewerCount: 19800,
    isLive: true,
    situation: 'live',
    tags: ['RadioConVos', 'Periodismo'],
  },
  rockandpop: {
    id: 'rockandpop_live',
    aliases: ['rockandpop_live', 'rock & pop', 'rock and pop'],
    streamer: 'ROCK & POP',
    title: 'Rock & Pop 95.9 FM En Vivo',
    category: 'Radio',
    platform: 'YouTube',
    platformChannelId: 'UCAlQ5f7mhnkfM6jjXeJDw7g',
    liveVideoId: '',
    supportsChannelLiveEmbed: true,
    streamUrl: 'https://www.youtube.com/@fmrockandpop959/live',
    thumbnailUrl: 'https://www.inforoldan.com/pop.jpg',
    viewerCount: 22600,
    isLive: true,
    situation: 'live',
    tags: ['RockAndPop', 'Radio', 'Rock'],
  },
  la100: {
    id: 'la100_live',
    aliases: ['la100_live', 'la-100', 'la 100'],
    streamer: 'LA 100',
    title: 'La 100 En Vivo - Santiago del Moro y Guido Kaczka',
    category: 'Radio',
    platform: 'YouTube',
    platformChannelId: 'UC2zO2jZCDplwm8SVsXUcxCQ',
    liveVideoId: '',
    supportsChannelLiveEmbed: true,
    streamUrl: 'https://www.youtube.com/@la100/live',
    thumbnailUrl: 'https://www.inforoldan.com/100.jpg',
    viewerCount: 28400,
    isLive: true,
    situation: 'live',
    tags: ['La100', 'Música', 'Radio'],
  },
  mitre: {
    id: 'mitre_live',
    aliases: ['mitre_live', 'radio-mitre', 'mitre'],
    streamer: 'RADIO MITRE',
    title: 'Radio Mitre 790 AM En Vivo',
    category: 'Radio',
    platform: 'YouTube',
    platformChannelId: 'UCYvINPByAdCcpA0sWrF3I_w',
    liveVideoId: '',
    supportsChannelLiveEmbed: true,
    streamUrl: 'https://www.youtube.com/channel/UCYvINPByAdCcpA0sWrF3I_w/live',
    thumbnailUrl: 'https://www.inforoldan.com/mitre.png',
    viewerCount: 34100,
    isLive: true,
    situation: 'live',
    tags: ['RadioMitre', 'Noticias'],
  },
  aspen: {
    id: 'aspen_live',
    aliases: ['aspen_live', 'aspen-102', 'aspen'],
    streamer: 'ASPEN',
    title: 'Aspen 102.3 FM - Los Clásicos de Tu Vida',
    category: 'Radio',
    platform: 'YouTube',
    platformChannelId: 'UCZmaKuxK0meHza661IEiYgQ',
    liveVideoId: '',
    streamUrl: 'https://www.youtube.com/@fmaspen1023/live',
    thumbnailUrl: 'https://www.inforoldan.com/aspen.png',
    viewerCount: 21300,
    isLive: true,
    situation: 'live',
    tags: ['Aspen', 'Clásicos', 'Música'],
  },
  parenlamano: {
    id: 'parenlamano_live',
    aliases: ['parenlamano_live', 'luquitas-rodriguez', 'paren la mano', 'luquitas', 'luquitas rodriguez'],
    streamer: 'PAREN LA MANO',
    title: 'Paren La Mano - Luquitas Rodríguez',
    category: 'Streamers',
    platform: 'Twitch',
    platformChannelId: 'luquitasrodriguez',
    liveVideoId: '',
    streamUrl: 'https://www.twitch.tv/luquitasrodriguez',
    thumbnailUrl: 'https://www.inforoldan.com/lucas.jpg',
    viewerCount: 59300,
    isLive: true,
    situation: 'live',
    tags: ['ParenLaMano', 'Luquitas', 'Humor'],
  },
  spreen: {
    id: 'spreen_live',
    aliases: ['spreen_live', 'spreen-stream', 'spreen'],
    streamer: 'SPREEN',
    title: 'Spreen - Directos y Charla',
    category: 'Streamers',
    platform: 'Twitch',
    platformChannelId: 'elspreen',
    liveVideoId: '',
    streamUrl: 'https://www.twitch.tv/elspreen',
    thumbnailUrl: 'https://www.inforoldan.com/logo-spreen.jpg',
    viewerCount: 65400,
    isLive: true,
    situation: 'live',
    tags: ['Spreen', 'Twitch', 'Gaming'],
  },
  davoo: {
    id: 'davoo_live',
    aliases: ['davoo_live', 'davoo-xeneize', 'davoo', 'davoo xeneize'],
    streamer: 'DAVOO XENEIZE',
    title: 'Davoo Xeneize - Directo de Fútbol',
    category: 'Streamers',
    platform: 'Kick',
    platformChannelId: 'davooxeneize',
    liveVideoId: '',
    streamUrl: 'https://kick.com/davooxeneize',
    thumbnailUrl: 'https://www.inforoldan.com/davo.jpg',
    viewerCount: 42100,
    isLive: true,
    situation: 'live',
    tags: ['Davoo', 'Kick', 'Boca', 'Fútbol'],
  },
  lacobra: {
    id: 'lacobra_live',
    aliases: ['lacobra_live', 'la-cobra', 'la cobra'],
    streamer: 'LA COBRA',
    title: 'La Cobra - Fútbol y Debate',
    category: 'Streamers',
    platform: 'YouTube',
    platformChannelId: 'UCCfPkh8osJPC2pPq283kKXg',
    liveVideoId: '',
    streamUrl: 'https://www.youtube.com/@LaCobraaa/live',
    thumbnailUrl: 'https://www.inforoldan.com/lacobra.jpg',
    viewerCount: 38500,
    isLive: true,
    situation: 'live',
    tags: ['LaCobra', 'Fútbol', 'Stream'],
  },
  coscu: {
    id: 'coscu_live',
    aliases: ['coscu_live', 'coscu'],
    streamer: 'COSCU',
    title: 'Coscu - Directo Oficial',
    category: 'Streamers',
    platform: 'Twitch',
    platformChannelId: 'coscu',
    liveVideoId: '',
    streamUrl: 'https://www.twitch.tv/coscu',
    thumbnailUrl: 'https://www.inforoldan.com/coscu.jpg',
    viewerCount: 31200,
    isLive: true,
    situation: 'live',
    tags: ['Coscu', 'Twitch', 'IRL'],
  },
  momo: {
    id: 'momo_live',
    aliases: ['momo_live', 'momo'],
    streamer: 'MOMO',
    title: 'Momo - Directo IRL',
    category: 'Streamers',
    platform: 'Twitch',
    platformChannelId: 'momolagalindez',
    liveVideoId: '',
    streamUrl: 'https://www.twitch.tv/momolagalindez',
    thumbnailUrl: 'https://www.inforoldan.com/momo.jpg',
    viewerCount: 28900,
    isLive: true,
    situation: 'live',
    tags: ['Momo', 'Twitch', 'IRL'],
  },
  santutu: {
    id: 'santutu_live',
    aliases: ['santutu_live', 'santutu'],
    streamer: 'SANTUTU',
    title: 'Santutu - Stream en Vivo',
    category: 'Streamers',
    platform: 'Twitch',
    platformChannelId: 'santutu',
    liveVideoId: '',
    streamUrl: 'https://www.twitch.tv/santutu',
    thumbnailUrl: 'https://www.inforoldan.com/logo-santutu.jpg',
    viewerCount: 19400,
    isLive: true,
    situation: 'live',
    tags: ['Santutu', 'Twitch', 'Gaming'],
  },
  joaco: {
    id: 'joaco_live',
    aliases: ['joaco_live', 'joaco lopez', 'joacolopez'],
    streamer: 'JOACO LOPEZ',
    title: 'Joaco López - Directos',
    category: 'Streamers',
    platform: 'Twitch',
    platformChannelId: 'joacolopez',
    liveVideoId: '',
    streamUrl: 'https://www.twitch.tv/joacolopez',
    thumbnailUrl: 'https://www.inforoldan.com/logo-lopez.jpg',
    viewerCount: 18700,
    isLive: true,
    situation: 'live',
    tags: ['JoacoLopez', 'Twitch'],
  },
  pimpe: {
    id: 'pimpe_live',
    aliases: ['pimpe_live', 'pimpeano'],
    streamer: 'PIMPEANO',
    title: 'Pimpeano - Directos',
    category: 'Streamers',
    platform: 'Twitch',
    platformChannelId: 'pimpeano',
    liveVideoId: '',
    streamUrl: 'https://www.twitch.tv/pimpeano',
    thumbnailUrl: 'https://www.inforoldan.com/pimpeano.jpg',
    viewerCount: 17500,
    isLive: true,
    situation: 'live',
    tags: ['Pimpeano', 'Twitch'],
  },
  markito: {
    id: 'markito_live',
    aliases: ['markito_live', 'markito navaja', 'markitonavaja'],
    streamer: 'MARKITO NAVAJA',
    title: 'Markito Navaja - Directos',
    category: 'Streamers',
    platform: 'Twitch',
    platformChannelId: 'markitonavaja',
    liveVideoId: '',
    streamUrl: 'https://www.twitch.tv/markitonavaja',
    thumbnailUrl: 'https://www.inforoldan.com/navaja.jpg',
    viewerCount: 21800,
    isLive: true,
    situation: 'live',
    tags: ['MarkitoNavaja', 'Twitch', 'Gaming'],
  },
};

const STALE_BROKEN_CHANNEL_IDS = new Set([
  'UCe5j3mN_D7f0xWvUqE0aM6g',
  'UC_m4X7L8e9Wb6v7_J2LpA5w',
  'UCj6PcyLvpnIRT_2W_EGly9g',
  'UCpW5FzX9_jE6pZ2k8M1qQ9w',
  'UCtG1Jp_yH4_2x8k3d1l5p9A',
  'UCr8t0_p8q4y1k9s6w3m2b1A',
  'UC2bS9n4t0_2b7q1w8m9x4vA',
  'UCp2m4b8r6s9k0w1y3x4z5qA',
  'UC_mC-UasLg_L_oIe6S_DymA',
  'UCbfWreid8D5W9bghP6_7bZg',
  'UCuS0V88R_nSre3O644V6-hA',
  'UC2bS9n4t0_2b7q1wespn',
  'UC93fR_H_K_TOn74f4S7hXzw',
  'UCparenlamano_oficial',
  '40U87JsevMIMn7PMw4jPw',
  '6LFBP_Zw6870wkuG324Ww',
  '@LaCobra',
]);

export function findMasterChannel(streamOrId: string | Partial<Stream>): ChannelMasterData | null {
  if (typeof streamOrId === 'object') {
    if (
      streamOrId.isWebRTC ||
      streamOrId.broadcastType === 'studio_webrtc' ||
      streamOrId.accessMode === 'paid' ||
      streamOrId.accessMode === 'private_free' ||
      (streamOrId.id &&
        (String(streamOrId.id).startsWith('studio_') ||
          String(streamOrId.id).startsWith('evt_')))
    ) {
      return null;
    }
  }
  const idToSearch = (typeof streamOrId === 'string' ? streamOrId : streamOrId.id || '').toLowerCase().trim();
  if (idToSearch.startsWith('studio_') || idToSearch.startsWith('live-') || idToSearch.startsWith('evt_')) {
    return null;
  }
  const streamerToSearch = (
    typeof streamOrId === 'object' ? streamOrId.streamer || streamOrId.title || '' : ''
  )
    .toLowerCase()
    .trim();

  for (const master of Object.values(MASTER_CHANNELS)) {
    if (master.aliases.includes(idToSearch)) return master;
    if (master.id === idToSearch) return master;
    if (
      streamerToSearch.length > 2 &&
      (master.streamer.toLowerCase() === streamerToSearch ||
        master.streamer.toLowerCase().includes(streamerToSearch) ||
        streamerToSearch.includes(master.streamer.toLowerCase()))
    ) {
      return master;
    }
  }
  return null;
}

export const OBSOLETE_RECORDING_IDS = new Set([
  'tTNVRlZU8rg', // Expired Luzu VOD
  '-4TaL5A_Np0', // Expired Olga VOD
  'ajD6fUdU4wA', // Expired Gelatina VOD
  'otDdIZyd_5M', // Expired Luzu VOD
  'e31cRMBZprg', // Expired C26 clip
  'x6VVeWPy8C8', // Expired Carajo clip
  'C1DhpJ07ZuE', // Dead ID
  'Ucxe455nYm8', // Expired Neura clip
  'NP5jNOnGiMU', // Dead ID
  'h7JuK7VPU1M', // Expired Vorterix clip
  'v=Hc0Ocwn9nxM',
  'Hc0Ocwn9nxM', // Dead ID
  'Dr1obrM-Mac', // Expired TVP VOD
  'q_vFS6pMjdU', // Expired Telefe VOD
  'zcWXboTnous', // Expired America VOD
  'yGLVhAklLyM', // Expired El Nueve VOD
  'BIPsm__RURE', // Expired Canal 26 clip
  '21UP3XoRIBU', // Expired IP clip
  'rOIRZ09pHP4', // El Destape trending video scraped as recommendation
  'HRN2mAWwxs0', // Expired broadcast
  '34cc1txjhZg', // Unrelated recommended broadcast
  '6vfDSUHA0dM', // Geo-blocked Libertadores embed
  '-yYwU9-khRk', // Old America unplayable ID
  'j6oh4Kqz3UM',
  'anCV3pcKlCs',
  '8X-clTX-e2s',
  'yZC_gyLfTK0',
  'VGlJeNF6tQ8',
  'cqBbduSoXag',
  'W0ytWv8TW5I',
  'Y9O3_rmRbdE',
  'SG1RqRJep9E',
  'w5G_UBdXtoE',
  'dtOjTydOh4E',
  '9I6ux7nwN_c',
  'bvW74b_ejqY',
  'zLvLPcy4Q_A',
  'gLRijRdfkjU',
  'oRY-EK4L14o',
  'YZTJN6CZfG0',
  'neHF5sApTjE',
  'XXo8SQhFovg',
  'imSasEaxaco',
  'il6SGTzDwRI',
  'ADJxl7dby10',
  'xXP6pK1Kxzg',
  'sb1io4Ltnt0',
  'eXIlQO4oLfI',
  'Adtpc6DrXKU',
  'jClb_fih6mc',
  '7KfxO6KNORc',
  'lnkNXUtd9lk',
  'ywa0XFYRn9Q',
  '9emsJh9o-zE',
  '0A42JWLgHG0',
  '8t9NuuiPjvU',
  'ex6fYGF-ZaU',
  'U6olBqGqMjo',
  'YZzXFXO9A_M',
  'vlvDJm8hw-U',
  'C5N1xhwOWC8',
]);

export function sanitizeDiscoveredVideoId(videoId?: string | null): string {
  if (!videoId) return '';
  const clean = videoId.replace(/^v=/, '').trim();
  return /^[a-zA-Z0-9_-]{11}$/.test(clean) ? clean : '';
}

export function cleanLiveVideoId(videoId?: string | null): string {
  if (!videoId) return '';
  const clean = videoId.replace(/^v=/, '').trim();
  if (OBSOLETE_RECORDING_IDS.has(clean) || clean.length !== 11) {
    return '';
  }
  return clean;
}

export function extractTwitchChannel(rawId?: string | null, fallbackStreamer?: string): string {
  const input = (rawId || '').trim();
  if (input) {
    const cleaned = input
      .replace(/^https?:\/\/(www\.)?twitch\.tv\//i, '')
      .replace(/^@/, '')
      .split(/[/?#]/)[0]
      .trim()
      .toLowerCase();
    if (cleaned) return cleaned;
  }
  return (fallbackStreamer || '').toLowerCase().replace(/[^a-z0-9_]/g, '');
}

export function extractKickChannel(rawId?: string | null, fallbackStreamer?: string): string {
  const input = (rawId || '').trim();
  if (input) {
    const cleaned = input
      .replace(/^https?:\/\/(www\.)?kick\.com\//i, '')
      .replace(/^@/, '')
      .split(/[/?#]/)[0]
      .trim()
      .toLowerCase();
    if (cleaned) return cleaned;
  }
  return (fallbackStreamer || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
}

export function normalizeImageUrl(url?: string | null): string {
  if (!url || typeof url !== 'string') return '';
  return url.replace(/^https?:\/\/(?:www\.)?inforosario\.com/i, 'https://www.inforoldan.com');
}

export function enrichStream(raw: Stream): Stream {
  if (!raw) return raw;

  const rawThumb =
    raw.thumbnailUrl ||
    (raw as any).thumbnail ||
    (raw as any).coverUrl ||
    (raw as any).imageUrl ||
    (raw as any).image ||
    (raw as any).posterUrl;
  const normalizedRawThumb = normalizeImageUrl(rawThumb);

  const rawId = raw.id ? String(raw.id) : '';
  const isEventRecord = rawId.startsWith('evt_') || rawId.startsWith('studio_priv_') || raw.accessMode === 'paid' || raw.accessMode === 'private_free';

  if (isEventRecord) {
    return {
      ...raw,
      isLive: raw.isLive ?? false,
      situation: raw.situation || (raw.isLive ? 'live' : 'offline'),
      isWebRTC: true,
      broadcastType: 'studio_webrtc',
      platform: 'WebRTC',
      status: raw.status || 'published',
      title: raw.title || 'Evento Exclusivo',
      streamer: raw.streamer || 'StreamFLIX Eventos',
      category: raw.category || 'Streaming',
      thumbnailUrl:
        normalizedRawThumb && !normalizedRawThumb.includes('unsplash.com')
          ? normalizedRawThumb
          : '/studio-streamflix-hero.jpg',
    };
  }

  if (
    raw.isWebRTC ||
    raw.broadcastType === 'studio_webrtc' ||
    (rawId && (rawId.startsWith('studio_') || rawId.startsWith('live-')))
  ) {
    return {
      ...raw,
      isLive: true,
      situation: 'live',
      isWebRTC: true,
      broadcastType: 'studio_webrtc',
      platform: 'WebRTC',
      status: 'published',
      featured: raw.featured ?? true,
      order: raw.order ?? 0,
      title: raw.title || 'Transmisión en Vivo desde el Estudio',
      streamer: raw.streamer || 'Conductor StreamFLIX',
      category: raw.category || 'Streaming',
      thumbnailUrl:
        normalizedRawThumb && !normalizedRawThumb.includes('unsplash.com')
          ? normalizedRawThumb
          : '/studio-streamflix-hero.jpg',
    };
  }

  const master = findMasterChannel(raw);
  if (!master) {
    return {
      ...raw,
      thumbnailUrl: normalizedRawThumb || raw.thumbnailUrl,
      liveVideoId: cleanLiveVideoId(raw.liveVideoId),
    };
  }

  const rawCid = (raw.platformChannelId || '').trim();
  const validPlatformChannelId =
    master.platformChannelId ||
    (rawCid && !STALE_BROKEN_CHANNEL_IDS.has(rawCid) ? rawCid : '');

  return {
    ...raw,
    streamer: raw.streamer || master.streamer,
    title: raw.title || master.title,
    category: raw.category || master.category,
    platform: master.platform || raw.platform,
    platformChannelId: validPlatformChannelId,
    liveVideoId: master.platform === 'YouTube' ? '' : (cleanLiveVideoId(raw.liveVideoId) || ''),
    streamUrl:
      master.streamUrl ||
      (raw.streamUrl && raw.streamUrl.trim().length > 0 ? raw.streamUrl : ''),
    thumbnailUrl:
      normalizedRawThumb &&
      (normalizedRawThumb.startsWith('http') ||
        normalizedRawThumb.startsWith('data:image/') ||
        normalizedRawThumb.startsWith('/')) &&
      !normalizedRawThumb.includes('unsplash.com')
        ? normalizedRawThumb
        : normalizeImageUrl(master.thumbnailUrl || raw.thumbnailUrl),
    viewerCount: raw.viewerCount && raw.viewerCount > 0 ? raw.viewerCount : master.viewerCount,
    isLive: raw.isLive !== undefined ? raw.isLive : master.isLive,
    situation: raw.situation || master.situation,
    schedule:
      raw.schedule && raw.schedule.length > 0
        ? raw.schedule
        : CHANNEL_SCHEDULES[raw.id] || CHANNEL_SCHEDULES[master.id] || [],
  };
}

export interface ResolvedLiveResult {
  isLive: boolean;
  videoId: string | null;
  latestVideoId?: string | null;
  latestTitle?: string | null;
  channelId?: string | null;
  title?: string | null;
  embedBlocked?: boolean;
  apiUnavailable?: boolean;
  supportsChannelLiveEmbed?: boolean;
  checkedAt: number;
}

const clientLiveCache = new Map<string, { data: ResolvedLiveResult; expiry: number }>();
const inFlightLiveRequests = new Map<string, Promise<ResolvedLiveResult>>();

function buildFallbackResult(stream: Stream): ResolvedLiveResult {
  const master = findMasterChannel(stream);
  const channelId = stream.platformChannelId || master?.platformChannelId || null;
  const supportsChannelLiveEmbed = Boolean(master?.supportsChannelLiveEmbed);

  return {
    isLive: supportsChannelLiveEmbed,
    videoId: null,
    latestVideoId: null,
    latestTitle: null,
    channelId,
    embedBlocked: false,
    apiUnavailable: true,
    supportsChannelLiveEmbed,
    checkedAt: Date.now(),
  };
}

/**
 * Resuelve la señal de YouTube en tiempo real usando el backend Express (/api/live-stream)
 * con respaldo automático de embed por channelId (UC) cuando el canal lo soporta.
 */
export async function resolveYoutubeLiveStream(
  stream: Stream,
  options?: { force?: boolean }
): Promise<ResolvedLiveResult | null> {
  if (!stream?.id) return null;
  const master = findMasterChannel(stream);
  const cacheKey = `${stream.id}:${stream.platformChannelId || ''}`;

  if (!options?.force) {
    const cached = clientLiveCache.get(cacheKey);
    if (cached && cached.expiry > Date.now()) {
      return cached.data;
    }
    const existing = inFlightLiveRequests.get(cacheKey);
    if (existing) {
      return existing;
    }
  }

  const params = new URLSearchParams();
  params.set('channel', stream.id);
  if (stream.platformChannelId) params.set('channelId', stream.platformChannelId);
  if (stream.streamUrl) params.set('streamUrl', stream.streamUrl);
  if (options?.force) params.set('fresh', '1');

  const requestPromise = (async (): Promise<ResolvedLiveResult> => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      const res = await fetch(`/api/live-stream?${params.toString()}`, {
        signal: controller.signal,
        credentials: 'same-origin',
        cache: 'no-store',
      });
      clearTimeout(timeoutId);

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        const fallbackRes = buildFallbackResult(stream);
        clientLiveCache.set(cacheKey, { data: fallbackRes, expiry: Date.now() + 15000 });
        return fallbackRes;
      }

      const data = await res.json();
      if (data.uncertain && !data.isLive) {
        const fallbackRes = buildFallbackResult(stream);
        clientLiveCache.set(cacheKey, { data: fallbackRes, expiry: Date.now() + 12000 });
        return fallbackRes;
      }

      const rawVid = typeof data.videoId === 'string' ? data.videoId.trim() : '';
      const validServerId = /^[a-zA-Z0-9_-]{11}$/.test(rawVid) ? rawVid : '';
      const rawLatest = typeof data.latestVideoId === 'string' ? data.latestVideoId.trim() : '';
      const validLatestId = /^[a-zA-Z0-9_-]{11}$/.test(rawLatest) ? rawLatest : '';
      const supportsChannelLiveEmbed = Boolean(
        data.supportsChannelLiveEmbed ?? master?.supportsChannelLiveEmbed
      );
      const embedBlocked = Boolean(data.embedBlocked);
      const isLiveNow = Boolean(data.isLive && (validServerId || supportsChannelLiveEmbed));

      const result: ResolvedLiveResult = {
        isLive: isLiveNow,
        videoId: validServerId || null,
        latestVideoId: validLatestId || null,
        latestTitle: data.latestTitle || null,
        channelId: data.channelId || stream.platformChannelId || master?.platformChannelId || null,
        title: data.title || null,
        embedBlocked,
        supportsChannelLiveEmbed,
        checkedAt: data.checkedAt || Date.now(),
      };
      clientLiveCache.set(cacheKey, {
        data: result,
        expiry: Date.now() + (result.isLive ? 25000 : 12000),
      });
      return result;
    } catch {
      const fallbackRes = buildFallbackResult(stream);
      clientLiveCache.set(cacheKey, { data: fallbackRes, expiry: Date.now() + 12000 });
      return fallbackRes;
    } finally {
      inFlightLiveRequests.delete(cacheKey);
    }
  })();

  inFlightLiveRequests.set(cacheKey, requestPromise);
  return requestPromise;
}

export function isChannelCurrentlyLive(stream: Stream): boolean {
  if (!stream) return false;
  if (stream.situation === 'offline') return false;
  if (
    stream.isWebRTC ||
    stream.broadcastType === 'studio_webrtc' ||
    (stream.id && String(stream.id).startsWith('studio_'))
  ) {
    return true;
  }
  if (stream.isLive === false) return false;

  const CONTINUOUS_CHANNELS = [
    'tn-noticias', 'c5n-vivo', 'lanacion-mas', 'cronica-tv', 'tv-publica',
    'tyc-sports', 'espn-argentina', 'telefe-canal', 'eltrece-canal',
    'tn_live', 'c5n_live', 'ln_live', 'cronica_live', 'telefe_live',
    'eltrece_live', 'tvpublica_live', 'tycsports_live', 'espn_live',
    'a24_live', 'c26_live', 'ip_live', 'net_live', 'america_live', 'elnueve_live',
  ];

  if (CONTINUOUS_CHANNELS.includes(stream.id)) {
    return true;
  }

  const now = new Date();
  const days: ('Domingo' | 'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes' | 'Sábado')[] = [
    'Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado',
  ];
  const currentDay = days[now.getDay()];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const schedules = stream.schedule || CHANNEL_SCHEDULES[stream.id] || [];
  const dayPrograms = schedules.filter((p) => p.dayOfWeek === currentDay);

  if (dayPrograms.length > 0) {
    const activeProgram = dayPrograms.find((p) => {
      const [startH, startM] = p.startTime.split(':').map(Number);
      const startMin = startH * 60 + startM;
      const [endH, endM] = (p.endTime || '23:59').split(':').map(Number);
      const endMin = endH * 60 + endM;
      return currentMinutes >= startMin && currentMinutes < endMin;
    });

    if (activeProgram) {
      const titleLower = activeProgram.title.toLowerCase();
      if (
        titleLower.includes('trasnoche') ||
        titleLower.includes('cierre') ||
        titleLower.includes('madrugada') ||
        titleLower.includes('lo mejor de') ||
        titleLower.includes('transmisión continuada')
      ) {
        return false;
      }
      return true;
    }
    return false;
  }

  if (stream.category === 'TV Noticias' || stream.category === 'Deportes' || stream.category === 'TV Abierta') {
    return true;
  }

  return stream.isLive ?? false;
}

export function isStreamLive(stream: Stream): boolean {
  return isChannelCurrentlyLive(stream);
}

export function getRealtimeViewerCount(stream: Stream): number {
  if (!isChannelCurrentlyLive(stream)) {
    return 0;
  }

  const base = stream.viewerCount || 24500;
  const now = new Date();
  const seed = (now.getMinutes() * 7 + Math.floor(now.getSeconds() / 15)) % 100;
  const variation = 0.98 + (seed / 100) * 0.04;
  return Math.round(base * variation);
}

export function formatViewerCount(count: number): string {
  if (count <= 0) return '0';
  if (count >= 1000000) return (count / 1000000).toFixed(1) + 'M';
  if (count >= 1000) return (count / 1000).toFixed(1) + 'K';
  return count.toLocaleString('es-AR');
}

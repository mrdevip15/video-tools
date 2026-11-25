export type BgMotion =
  | 'zoom-slow'
  | 'slam'
  | 'marquee-stack'
  | 'drift-apart'
  | 'diagonal-sweep'
  | 'pulse-giant';

export type FgLayout =
  | 'upper-left'
  | 'lower-right'
  | 'center-split'
  | 'upper-center'
  | 'diagonal-cascade'
  | 'lower-left'
  | 'climax-cutaway';

export interface WordCue {
  text: string;
  start: number;
  end: number;
  emphasis?: 'pop' | 'crimson' | 'ice' | 'stretch' | 'vanish' | 'tremor' | 'strike';
}

export interface LyricCue {
  id: number;
  start: number;
  end: number;
  hangul: string;
  romanization: string;
  indo: string;
  bgWord: string;
  bgSub?: string;
  bgMotion: BgMotion;
  fgLayout: FgLayout;
  cutaway?: boolean;
  words: WordCue[];
}

export const LYRIC_CUES: LyricCue[] = [
  {
    id: 1,
    start: 0.16,
    end: 2.46,
    hangul: '처음 본 널 기억해',
    romanization: 'Cheoeum bon neol gieokhae',
    indo: 'Aku ingat saat pertama melihatmu',
    bgWord: 'TO. X',
    bgSub: '처음',
    bgMotion: 'zoom-slow',
    fgLayout: 'upper-left',
    words: [
      { text: '처음', start: 0.16, end: 1.2, emphasis: 'pop' },
      { text: '본', start: 1.2, end: 1.45 },
      { text: '널', start: 1.45, end: 1.7, emphasis: 'ice' },
      { text: '기억해', start: 1.7, end: 2.46, emphasis: 'pop' },
    ],
  },
  {
    id: 2,
    start: 2.46,
    end: 3.38,
    hangul: 'We skipped the small talk',
    romanization: 'We skipped the small talk',
    indo: 'Kita langsung lewati basa-basi',
    bgWord: 'SKIPPED',
    bgMotion: 'slam',
    fgLayout: 'lower-right',
    words: [
      { text: 'We', start: 2.46, end: 2.62 },
      { text: 'skipped', start: 2.62, end: 2.8, emphasis: 'crimson' },
      { text: 'the', start: 2.8, end: 2.96 },
      { text: 'small', start: 2.96, end: 3.12 },
      { text: 'talk', start: 3.12, end: 3.38, emphasis: 'pop' },
    ],
  },
  {
    id: 3,
    start: 3.38,
    end: 5.3,
    hangul: '바로 다음 단계였지 뭐',
    romanization: 'Baro daeum dangyeyeotji mwo',
    indo: 'Langsung lompat ke tahap berikutnya',
    bgWord: '다음 단계',
    bgMotion: 'diagonal-sweep',
    fgLayout: 'lower-left',
    words: [
      { text: '바로', start: 3.38, end: 3.7 },
      { text: '다음', start: 3.7, end: 4.1, emphasis: 'ice' },
      { text: '단계였지', start: 4.1, end: 4.94, emphasis: 'pop' },
      { text: '뭐', start: 4.94, end: 5.3 },
    ],
  },
  {
    id: 4,
    start: 5.3,
    end: 8.42,
    hangul: '단점이라곤 없는 게 단점이라던',
    romanization: 'Danjeomiragon eomneun ge danjeomiradeon',
    indo: 'Katanya kekuranganmu cuma gak punya kekurangan',
    bgWord: '단점',
    bgMotion: 'drift-apart',
    fgLayout: 'center-split',
    words: [
      { text: '단점이라곤', start: 5.3, end: 6.86, emphasis: 'ice' },
      { text: '없는 게', start: 6.86, end: 7.44 },
      { text: '단점이라던', start: 7.44, end: 8.42, emphasis: 'pop' },
    ],
  },
  {
    id: 5,
    start: 8.42,
    end: 10.32,
    hangul: '그 허세도 마냥 좋았어',
    romanization: 'Geu heosedo manyang joasseo',
    indo: 'Kesombongan itu pun dulu kusuka saja',
    bgWord: '허세',
    bgMotion: 'zoom-slow',
    fgLayout: 'upper-center',
    words: [
      { text: '그', start: 8.42, end: 8.65 },
      { text: '허세도', start: 8.65, end: 9.0, emphasis: 'crimson' },
      { text: '마냥', start: 9.0, end: 9.3 },
      { text: '좋았어', start: 9.3, end: 10.32, emphasis: 'pop' },
    ],
  },
  {
    id: 6,
    start: 10.32,
    end: 14.1,
    hangul: '하지만 내 일기가 재미없어진 이유',
    romanization: 'Hajiman nae ilgiga jaemieopseojin iyu',
    indo: 'Tapi alasan buku harianku tak lagi seru',
    bgWord: '일기',
    bgMotion: 'zoom-slow',
    fgLayout: 'upper-left',
    words: [
      { text: '하지만', start: 10.32, end: 10.82 },
      { text: '내 일기가', start: 10.82, end: 12.62, emphasis: 'ice' },
      { text: '재미없어진', start: 12.62, end: 13.58, emphasis: 'vanish' },
      { text: '이유', start: 13.58, end: 14.1 },
    ],
  },
  {
    id: 7,
    start: 14.1,
    end: 19.32,
    hangul: '내가 없어진 나의 매일들은 허전해',
    romanization: 'Naega eopseojin naui maeildeureun heojeonhae',
    indo: 'Hari-hariku tanpaku terasa hampa',
    bgWord: '허전해',
    bgMotion: 'drift-apart',
    fgLayout: 'lower-right',
    words: [
      { text: '내가', start: 14.1, end: 15.0 },
      { text: '없어진', start: 15.0, end: 16.98, emphasis: 'vanish' },
      { text: '나의', start: 16.98, end: 17.5 },
      { text: '매일들은', start: 17.5, end: 18.4 },
      { text: '허전해', start: 18.4, end: 19.32, emphasis: 'stretch' },
    ],
  },
  {
    id: 8,
    start: 19.95,
    end: 22.5,
    hangul: '좀 이상해 왜 둘 사이에',
    romanization: 'Jom isanghae wae dul saie',
    indo: 'Agak aneh, kenapa di antara kita berdua',
    bgWord: '이상해',
    bgMotion: 'slam',
    fgLayout: 'upper-center',
    words: [
      { text: '좀', start: 19.95, end: 20.48 },
      { text: '이상해', start: 20.48, end: 21.0, emphasis: 'crimson' },
      { text: '왜', start: 21.0, end: 21.44 },
      { text: '둘', start: 21.44, end: 21.86 },
      { text: '사이에', start: 21.86, end: 22.5, emphasis: 'pop' },
    ],
  },
  {
    id: 9,
    start: 22.5,
    end: 25.16,
    hangul: '너만 너만 보이는 걸까',
    romanization: 'Neoman neoman boineun geolkka',
    indo: 'Cuma kamu, cuma kamu yang terlihat?',
    bgWord: '너만',
    bgMotion: 'marquee-stack',
    fgLayout: 'lower-left',
    words: [
      { text: '너만', start: 22.5, end: 23.2, emphasis: 'pop' },
      { text: '너만', start: 23.2, end: 23.66, emphasis: 'crimson' },
      { text: '보이는', start: 23.66, end: 24.22 },
      { text: '걸까', start: 24.22, end: 25.16 },
    ],
  },
  {
    id: 10,
    start: 25.16,
    end: 27.46,
    hangul: '난 까다롭고 힘든 아이라',
    romanization: 'Nan kkadaropgo himdeun aira',
    indo: 'Katanya aku anak yang rewel dan merepotkan',
    bgWord: '힘든',
    bgMotion: 'pulse-giant',
    fgLayout: 'upper-left',
    words: [
      { text: '난', start: 25.16, end: 25.55 },
      { text: '까다롭고', start: 25.55, end: 26.46, emphasis: 'ice' },
      { text: '힘든', start: 26.46, end: 26.96, emphasis: 'pop' },
      { text: '아이라', start: 26.96, end: 27.46 },
    ],
  },
  {
    id: 11,
    start: 27.46,
    end: 30.04,
    hangul: '그런 피곤한 생각만 한대',
    romanization: 'Geureon pigonhan saenggangman handae',
    indo: 'Cuma mikir hal-hal yang melelahkan saja',
    bgWord: '피곤한',
    bgMotion: 'diagonal-sweep',
    fgLayout: 'lower-right',
    words: [
      { text: '그런', start: 27.46, end: 28.46 },
      { text: '피곤한', start: 28.46, end: 28.98, emphasis: 'tremor' },
      { text: '생각만', start: 28.98, end: 29.42 },
      { text: '한대', start: 29.42, end: 30.04 },
    ],
  },
  {
    id: 12,
    start: 30.04,
    end: 32.58,
    hangul: '오늘 나눈 문자 속에',
    romanization: 'Oneul nanun munja soge',
    indo: 'Dalam pesan kita hari ini',
    bgWord: '문자',
    bgMotion: 'diagonal-sweep',
    fgLayout: 'diagonal-cascade',
    words: [
      { text: '오늘', start: 30.04, end: 30.6 },
      { text: '나눈', start: 30.6, end: 31.34 },
      { text: '문자', start: 31.34, end: 31.88, emphasis: 'ice' },
      { text: '속에', start: 31.88, end: 32.58 },
    ],
  },
  {
    id: 13,
    start: 32.58,
    end: 35.02,
    hangul: '새로 산 티셔츠 그 얘기뿐이야',
    romanization: 'Saero san tisyeocheu geu yaegippuniya',
    indo: 'Isinya cuma bahas kaus barumu',
    bgWord: '티셔츠',
    bgMotion: 'pulse-giant',
    fgLayout: 'upper-right' as unknown as FgLayout,
    words: [
      { text: '새로 산', start: 32.58, end: 33.12 },
      { text: '티셔츠', start: 33.12, end: 33.78, emphasis: 'crimson' },
      { text: '그', start: 33.78, end: 34.08 },
      { text: '얘기뿐이야', start: 34.08, end: 35.02, emphasis: 'pop' },
    ],
  },
  {
    id: 14,
    start: 35.02,
    end: 37.36,
    hangul: '이제야 난 알 것 같아',
    romanization: 'Ijeya nan al geot gata',
    indo: 'Baru sekarang aku rasanya mengerti',
    bgWord: '알 것 같아',
    bgMotion: 'zoom-slow',
    fgLayout: 'upper-center',
    words: [
      { text: '이제야', start: 35.02, end: 35.88 },
      { text: '난', start: 35.88, end: 36.3 },
      { text: '알 것', start: 36.3, end: 36.86, emphasis: 'ice' },
      { text: '같아', start: 36.86, end: 37.36, emphasis: 'pop' },
    ],
  },
  {
    id: 15,
    start: 37.36,
    end: 39.98,
    hangul: 'Gonna block you 불을 꺼 To. X',
    romanization: 'Gonna block you bureul kkeo To. X',
    indo: 'Kan kublokir kamu, matikan lampu, To. X',
    bgWord: 'BLOCK',
    bgMotion: 'slam',
    fgLayout: 'climax-cutaway',
    cutaway: true,
    words: [
      { text: 'Gonna', start: 37.36, end: 37.7 },
      { text: 'block', start: 37.7, end: 38.2, emphasis: 'strike' },
      { text: 'you', start: 38.2, end: 38.72 },
      { text: '불을 꺼', start: 38.72, end: 39.48, emphasis: 'pop' },
      { text: 'To. X', start: 39.48, end: 39.98, emphasis: 'crimson' },
    ],
  },
];

export interface PostChorusHit {
  id: number;
  start: number;
  end: number;
  mode: 'depth' | 'flash-dark' | 'flash-light';
}

export const POST_CHORUS_HITS: PostChorusHit[] = [
  { id: 1, start: 39.98, end: 41.12, mode: 'depth' },
  { id: 2, start: 41.12, end: 42.26, mode: 'flash-dark' },
  { id: 3, start: 42.26, end: 43.4, mode: 'depth' },
  { id: 4, start: 43.4, end: 44.54, mode: 'flash-light' },
  { id: 5, start: 44.54, end: 45.68, mode: 'depth' },
  { id: 6, start: 45.68, end: 46.85, mode: 'flash-dark' },
];

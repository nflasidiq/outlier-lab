export const THRESHOLDS = {
  viral: 3,
  decent: 1.5,
  normal: 1,
  minSample: 5,
}

export const SHORTS_MAX_SECONDS = 180
export const FULL_SEASON_MIN_SECONDS = 3600
export const MAX_LINKS = 200
export const CHUNK_SIZE = 50

export const KEYWORDS = {
  film: ['film', 'alur cerita film'],
  fullSeason: ['full', 'marathon', '1 jam', '90 menit'],
  episodeRegex: /\b(ep|eps|episode|part)\s*\.?\s*\d+\b/i,
}

export const RECOMMENDATION_TEXT = {
  FULL_SEASON:
    'Pola FULL SEASON 1 jam+ menang! Bikin lagi recap full season, jangan per-episode dulu.',
  PER_EPISODE:
    'Pola PER-EPISODE menang! Gas terus recap per-episode selagi animenya lagi hype.',
  FILM: 'Pola FILM menang! Coba cari film yang lagi ramai di bioskop.',
  UNKNOWN:
    'Ada video yang meledak, tapi polanya belum dikenali aturan. Lihat judulnya dan cari kesamaannya.',
  NONE: 'Belum ada yang meledak. Coba ganti hook judul, jangan langsung intro. Cek video yang skornya sekitar 1.5x, itu yang paling dekat viral.',
}
